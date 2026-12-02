<?php

declare(strict_types=1);

namespace LaravelSpa\Core;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Event;
use LaravelSpa\Core\Events\FragmentRendered;
use LaravelSpa\Core\Support\FragmentExtractor;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

/**
 * The navigation engine. It knows how to turn a regular Laravel HTML response
 * into a JSON fragment and how to inject the tiny runtime into a full page.
 */
final class Spa
{
    /** @var array<string, mixed> */
    private array $config;

    private bool $preserveScroll = false;

    /**
     * @param  array<string, mixed>  $config
     */
    public function __construct(array $config = [])
    {
        $this->config = $config;
    }

    /**
     * @return array<string, mixed>
     */
    public function config(): array
    {
        return $this->config;
    }

    public function option(string $key, mixed $default = null): mixed
    {
        return Arr::get($this->config, $key, $default);
    }

    public function isEnabled(): bool
    {
        return (bool) $this->option('enabled', true);
    }

    /**
     * Determine whether the middleware should handle this request at all.
     */
    public function enabled(Request $request): bool
    {
        if (! $this->isEnabled()) {
            return false;
        }

        if (! $request->isMethodCacheable() && ! $request->isMethod('GET')) {
            return false;
        }

        foreach ((array) $this->option('exclude', []) as $pattern) {
            if ($request->is((string) $pattern)) {
                return false;
            }
        }

        return true;
    }

    public function wantsFragment(Request $request): bool
    {
        $header = (string) $this->option('headers.request', 'X-Laravel-SPA');

        return $request->headers->get($header) === 'true'
            || $request->boolean('spa')
            || $request->boolean('_spa');
    }

    public function isPrefetch(Request $request): bool
    {
        $header = (string) $this->option('headers.prefetch', 'X-Laravel-SPA-Prefetch');

        return $request->headers->get($header) === 'true'
            || $request->boolean('spa_prefetch')
            || $request->boolean('_spa_prefetch');
    }

    public function rootSelector(): ?string
    {
        $selector = $this->option('root_selector');

        return is_string($selector) && $selector !== '' ? $selector : null;
    }

    public function preserveScroll(bool $preserve = true): self
    {
        $this->preserveScroll = $preserve;

        return $this;
    }

    public function shouldPreserveScroll(): bool
    {
        $configured = (string) $this->option('scroll', 'top');

        return $this->preserveScroll || $configured === 'preserve';
    }

    public function reset(): void
    {
        $this->preserveScroll = false;
    }

    /**
     * Absolute URL of the versioned runtime script.
     */
    public function runtimeUrl(): string
    {
        $prefix = trim((string) $this->option('routes.prefix', '_spa'), '/');
        $file = (string) $this->option('routes.runtime', 'runtime.js');

        return url('/'.$prefix.'/'.$file).'?v='.$this->version();
    }

    public function version(): string
    {
        $path = $this->runtimePath();
        $mtime = is_file($path) ? (string) filemtime($path) : '0';

        return substr(md5($mtime.'|'.($this->option('version') ?? '1.0.0')), 0, 12);
    }

    public function runtimePath(): string
    {
        return dirname(__DIR__).'/resources/js/spa.js';
    }

    /**
     * Configuration handed to the browser runtime.
     *
     * @return array<string, mixed>
     */
    public function javascriptConfig(): array
    {
        return [
            'version' => $this->version(),
            'root' => $this->rootSelector(),
            'debug' => (bool) $this->option('debug', false),
            'headers' => [
                'request' => (string) $this->option('headers.request', 'X-Laravel-SPA'),
                'prefetch' => (string) $this->option('headers.prefetch', 'X-Laravel-SPA-Prefetch'),
            ],
            'prefetch' => [
                'enabled' => (bool) $this->option('prefetch.enabled', true),
                'delay' => (int) $this->option('prefetch.delay', 40),
                'max' => (int) $this->option('prefetch.max', 30),
                'ttl' => (int) $this->option('prefetch.ttl', 30),
            ],
            'viewTransitions' => (bool) $this->option('view_transitions', true),
            'progress' => [
                'enabled' => (bool) $this->option('progress.enabled', true),
                'color' => (string) $this->option('progress.color', '#ff2d20'),
            ],
            'scroll' => $this->shouldPreserveScroll() ? 'preserve' : 'top',
        ];
    }

    /**
     * The two script tags that boot the runtime.
     *
     * Delivery order: package route → published public asset → inlined source.
     * The fallbacks matter when routes are cached, because a cached route
     * collection can replace the package routes.
     */
    public function runtimeSnippet(): string
    {
        $nonce = $this->nonceAttribute();
        $config = (string) json_encode(
            $this->javascriptConfig(),
            JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT
        );

        $script = '<script'.$nonce.'>window.LaravelSpaConfig='.$config.';</script>';

        if ($this->hasRuntimeRoute()) {
            return $script.'<script'.$nonce.' src="'.e($this->runtimeUrl()).'" defer></script>';
        }

        $published = $this->publishedRuntimeUrl();

        if ($published !== null) {
            return $script.'<script'.$nonce.' src="'.e($published).'" defer></script>';
        }

        $source = $this->runtimeSource();

        if ($source === '') {
            return $script;
        }

        // Never let the inlined source terminate its own script element.
        $source = str_replace(['</script', '<!--'], ['<\/script', '<\\!--'], $source);

        return $script.'<script'.$nonce.'>'.$source.'</script>';
    }

    public function hasRuntimeRoute(): bool
    {
        try {
            return app()->bound('router') && app('router')->has('spa.runtime');
        } catch (Throwable) {
            return false;
        }
    }

    /**
     * URL of the runtime when it has been published to public/.
     */
    public function publishedRuntimeUrl(): ?string
    {
        try {
            $path = public_path('vendor/laravel-spa/spa.js');

            return is_file($path) ? asset('vendor/laravel-spa/spa.js').'?v='.$this->version() : null;
        } catch (Throwable) {
            return null;
        }
    }

    public function runtimeSource(): string
    {
        $path = $this->runtimePath();

        return is_file($path) ? (string) file_get_contents($path) : '';
    }

    /**
     * Turn a normal response into a JSON fragment response.
     */
    public function fragment(Request $request, SymfonyResponse $response): JsonResponse
    {
        $startedAt = microtime(true);
        $cacheKey = $this->cacheEnabled() ? $this->cacheKey($request) : null;

        if ($cacheKey !== null) {
            $cached = $this->cacheGet($cacheKey);

            if ($cached !== null) {
                return new JsonResponse($cached, 200, $this->responseHeaders($request));
            }
        }

        if ($response->isRedirection()) {
            return new JsonResponse([
                'redirect' => $response->headers->get('Location'),
                'status' => $response->getStatusCode(),
            ], 200, $this->responseHeaders($request));
        }

        if (! $this->isHtml($response)) {
            return new JsonResponse([
                'reload' => $request->fullUrl(),
                'status' => $response->getStatusCode(),
            ], 200, $this->responseHeaders($request));
        }

        $attributes = $request->attributes->all();
        $rootOverride = isset($attributes['spa_root']) && is_string($attributes['spa_root'])
            ? $attributes['spa_root']
            : null;

        $fragment = (new FragmentExtractor($rootOverride ?? $this->rootSelector()))
            ->extract($this->content($response));

        $payload = $fragment->toArray($request->fullUrl()) + [
            'preserveScroll' => $request->headers->has('X-SPA-Preserve-Scroll')
                ? $request->headers->get('X-SPA-Preserve-Scroll') === 'true'
                : $this->shouldPreserveScroll(),
            'status' => $response->getStatusCode(),
        ];

        if ($cacheKey !== null && $this->isPrefetch($request)) {
            $this->cachePut($cacheKey, $payload);
        }

        $this->dispatchEvent($request, $response, $payload, $startedAt);
        $this->reset();

        return new JsonResponse($payload, 200, $this->responseHeaders($request));
    }

    private function cacheEnabled(): bool
    {
        return (bool) $this->option('cache.enabled', false)
            && function_exists('cache')
            && app()->bound('cache');
    }

    private function cacheKey(Request $request): string
    {
        $user = $request->user();
        $identity = is_object($user) && method_exists($user, 'getAuthIdentifier')
            ? (string) $user->getAuthIdentifier()
            : 'guest';

        return (string) $this->option('cache.prefix', 'laravel-spa:')
            .'fragment:'.sha1($request->fullUrl().'|'.$identity);
    }

    /**
     * @return array<string, mixed>|null
     */
    private function cacheGet(string $key): ?array
    {
        try {
            $value = cache()->get($key);

            return is_array($value) ? $value : null;
        } catch (Throwable) {
            return null;
        }
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    private function cachePut(string $key, array $payload): void
    {
        try {
            cache()->put($key, $payload, (int) $this->option('cache.ttl', 10));
        } catch (Throwable) {
            // Caching is a bonus; never let it break navigation.
        }
    }

    /**
     * Inject the runtime into a full HTML page.
     */
    public function inject(Request $request, SymfonyResponse $response): SymfonyResponse
    {
        if (! $this->isHtml($response) || $response->isRedirection()) {
            return $response;
        }

        $content = $this->content($response);

        if (str_contains($content, 'window.LaravelSpaConfig')) {
            return $response;
        }

        $snippet = $this->runtimeSnippet();

        $updated = preg_match('/<\/body>/i', $content) === 1
            ? (string) preg_replace('/<\/body>/i', $snippet.'</body>', $content, 1)
            : $content.$snippet;

        $response->setContent($updated);
        $response->headers->set('Vary', $this->mergeVary($response->headers->get('Vary')));
        $response->headers->set(
            (string) $this->option('headers.response', 'X-Laravel-SPA-Handled'),
            'injected'
        );

        return $response;
    }

    public function content(SymfonyResponse $response): string
    {
        $content = $response->getContent();

        return is_string($content) ? $content : '';
    }

    /**
     * @return array<string, string>
     */
    private function responseHeaders(Request $request): array
    {
        return [
            'Content-Type' => 'application/json',
            'Vary' => $this->mergeVary($request->headers->get('Vary')),
            'Cache-Control' => $this->isPrefetch($request) ? 'private, max-age=5' : 'no-store',
            (string) $this->option('headers.response', 'X-Laravel-SPA-Handled') => 'fragment',
        ];
    }

    private function mergeVary(?string $existing): string
    {
        $header = (string) $this->option('headers.request', 'X-Laravel-SPA');
        $values = array_filter(array_map('trim', explode(',', (string) $existing)));

        if (! in_array($header, $values, true)) {
            $values[] = $header;
        }

        return implode(', ', $values);
    }

    private function isHtml(SymfonyResponse $response): bool
    {
        if ($response instanceof StreamedResponse || $response instanceof BinaryFileResponse) {
            return false;
        }

        $contentType = (string) $response->headers->get('Content-Type', '');

        return str_contains(strtolower($contentType), 'text/html') && $response->getStatusCode() < 400;
    }

    private function nonceAttribute(): string
    {
        $nonce = $this->option('csp_nonce');

        if (is_callable($nonce)) {
            $nonce = $nonce();
        }

        return is_string($nonce) && $nonce !== ''
            ? ' nonce="'.e($nonce).'"'
            : '';
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    private function dispatchEvent(Request $request, SymfonyResponse $response, array $payload, float $startedAt): void
    {
        try {
            Event::dispatch(new FragmentRendered(
                url: $request->fullUrl(),
                isPrefetch: $this->isPrefetch($request),
                status: $response->getStatusCode(),
                durationMs: round((microtime(true) - $startedAt) * 1000, 2),
                payload: $payload,
            ));
        } catch (Throwable) {
            // A broken listener should never break navigation.
        }
    }
}
