<?php

declare(strict_types=1);

namespace LaravelSpa\Core\Console;

use Illuminate\Console\Command;
use Illuminate\Contracts\Http\Kernel as HttpKernel;
use Illuminate\Http\Request;
use Illuminate\Routing\Router;
use Illuminate\Support\Facades\Route;
use LaravelSpa\Core\Http\Middleware\SpaMiddleware;
use LaravelSpa\Core\Spa;
use ReflectionProperty;
use Throwable;

/**
 * Answers one question: "why is clicking a link doing a full page load?"
 *
 * It inspects the live application - configuration, middleware registration,
 * routes and runtime delivery - then dispatches a real request through the HTTP
 * kernel with the exact headers the browser runtime sends.
 */
final class DebugCommand extends Command
{
    protected $signature = 'spa:debug
                            {url=/ : An application URL to probe}
                            {--json : Print machine readable JSON}';

    protected $description = 'Diagnose why SPA navigation is not working in this application.';

    /** @var array<int, array{check: string, status: string, detail: string}> */
    private array $report = [];

    private int $failures = 0;

    public function handle(Spa $spa, Router $router): int
    {
        $url = '/'.ltrim((string) $this->argument('url'), '/');

        $this->inspectConfiguration($spa);
        $this->inspectMiddleware($router);
        $this->inspectRoutes($spa);
        $this->inspectRuntime($spa);
        $this->probe($url);

        if ($this->option('json')) {
            $this->line((string) json_encode([
                'url' => $url,
                'ok' => $this->failures === 0,
                'failures' => $this->failures,
                'checks' => $this->report,
            ], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));

            return $this->failures === 0 ? self::SUCCESS : self::FAILURE;
        }

        $this->newLine();

        if ($this->failures === 0) {
            $this->components->info('Server side is healthy. If clicks still reload the page, the cause is in the browser - see the checklist below.');
        } else {
            $this->components->error($this->failures.' problem(s) found. Fix the red rows, then re-run: php artisan spa:debug');
        }

        $this->browserChecklist();

        return $this->failures === 0 ? self::SUCCESS : self::FAILURE;
    }

    private function section(string $title): void
    {
        if (! $this->option('json')) {
            $this->components->info($title);
        }
    }

    private function record(string $check, string $status, string $detail = ''): void
    {
        $this->report[] = ['check' => $check, 'status' => $status, 'detail' => $detail];

        if ($status === 'fail') {
            $this->failures++;
        }

        $label = match ($status) {
            'ok' => '<fg=green>OK</>',
            'warn' => '<fg=yellow>WARN</>',
            default => '<fg=red>FAIL</>',
        };

        if ($this->option('json')) {
            return;
        }

        $this->components->twoColumnDetail($check, $label);

        if ($detail !== '') {
            $this->line('      <fg=gray>'.$detail.'</>');
        }
    }

    private function inspectConfiguration(Spa $spa): void
    {
        $this->section('Configuration');

        $this->record(
            'spa.enabled',
            $spa->isEnabled() ? 'ok' : 'fail',
            $spa->isEnabled() ? '' : 'Set SPA_ENABLED=true, or remove a published config/spa.php that disables it.'
        );

        $this->record(
            'root selector',
            'ok',
            'Active root: '.($spa->rootSelector() ?? '<body> (zero-config default)')
        );

        $this->record(
            'debug mode',
            $spa->option('debug', false) ? 'ok' : 'warn',
            'Optional. SPA_DEBUG=true logs every navigation decision in the browser console.'
        );

        $excluded = (array) $spa->option('exclude', []);

        $this->record(
            'excluded patterns',
            'ok',
            $excluded === [] ? 'none' : implode(', ', array_map('strval', $excluded))
        );
    }

    private function inspectMiddleware(Router $router): void
    {
        $this->section('Middleware');

        $class = (string) config('spa.middleware.class', SpaMiddleware::class);
        $groups = method_exists($router, 'getMiddlewareGroups') ? $router->getMiddlewareGroups() : [];
        $inRouter = in_array($class, (array) ($groups['web'] ?? []), true);

        $this->record(
            'SpaMiddleware in the "web" group',
            $inRouter ? 'ok' : 'fail',
            $inRouter
                ? ''
                : 'Not registered - this alone makes every click a full page load. Add to bootstrap/app.php: $middleware->web(append: [\''.$class.'::class\']);'
        );

        $this->record(
            '"spa" middleware alias',
            $this->hasAlias($router, 'spa') ? 'ok' : 'warn',
            'Only needed when middleware.auto_register is false.'
        );
    }

    private function hasAlias(Router $router, string $alias): bool
    {
        try {
            // Laravel 11/12 store aliases in the router's middleware map.
            $middleware = method_exists($router, 'getMiddleware') ? (array) $router->getMiddleware() : [];

            if (array_key_exists($alias, $middleware)) {
                return true;
            }

            $property = new ReflectionProperty($router, 'middlewareAliases');
            $property->setAccessible(true);

            return array_key_exists($alias, (array) $property->getValue($router));
        } catch (Throwable) {
            return false;
        }
    }

    private function inspectRoutes(Spa $spa): void
    {
        $this->section('Routes');

        $hasRuntime = $this->routeExists('spa.runtime');
        $hasHealth = $this->routeExists('spa.health');
        $published = $spa->publishedRuntimeUrl();

        $this->record(
            'runtime route (spa.runtime)',
            $hasRuntime ? 'ok' : 'warn',
            $hasRuntime ? '' : 'Missing - usually php artisan route:cache. The runtime is inlined or served from public/ instead.'
        );

        $this->record('health route (spa.health)', $hasHealth ? 'ok' : 'warn', '');

        $this->record(
            'runtime delivery',
            'ok',
            $hasRuntime
                ? 'Served by the package route: '.$spa->runtimeUrl()
                : ($published !== null
                    ? 'Served from public/vendor/laravel-spa/spa.js'
                    : 'Inlined into every page (no route and no published asset)')
        );
    }

    private function inspectRuntime(Spa $spa): void
    {
        $this->section('Runtime asset');

        $this->record(
            'spa.js readable',
            $spa->runtimeSource() !== '' ? 'ok' : 'fail',
            $spa->runtimeSource() !== '' ? $spa->runtimePath() : 'Expected at '.$spa->runtimePath()
        );

        $this->record('runtime version', 'ok', $spa->version());
    }

    private function probe(string $url): void
    {
        $this->section('Live request probe: '.$url);

        $full = $this->dispatch($url, []);
        $fragment = $this->dispatch($url, ['X-Laravel-SPA' => 'true', 'Accept' => 'text/html']);

        $this->record(
            'full page load returns HTML',
            $full['status'] < 400 && str_contains($full['type'], 'text/html') ? 'ok' : 'fail',
            'status '.$full['status'].' · '.$full['type'].($full['error'] !== '' ? ' · '.$full['error'] : '')
        );

        $injected = str_contains($full['body'], 'window.LaravelSpaConfig=');

        $this->record(
            'runtime injected into the page',
            $injected ? 'ok' : 'fail',
            $injected
                ? ''
                : 'The middleware did not run for this route, so no JavaScript is loaded. Check the middleware section above.'
        );

        $json = json_decode($fragment['body'], true);
        $isJson = is_array($json);

        $this->record(
            'fragment request returns JSON',
            $isJson ? 'ok' : 'fail',
            $isJson
                ? ''
                : 'Got '.$fragment['status'].' '.$fragment['type'].' instead.'
                    .($fragment['error'] !== '' ? ' · '.$fragment['error'] : '')
        );

        if (! $isJson) {
            return;
        }

        $html = $json['html'] ?? null;

        $this->record(
            'fragment contains root HTML',
            is_string($html) && $html !== '' ? 'ok' : 'fail',
            is_string($html)
                ? 'html length: '.strlen($html)
                : 'payload keys: '.implode(', ', array_keys($json))
        );

        $this->record(
            'fragment carries the title',
            is_string($json['title'] ?? null) ? 'ok' : 'warn',
            'title: '.var_export($json['title'] ?? null, true)
        );

        $fallback = ($json['fallback'] ?? false) === true || isset($json['reload']);

        $this->record(
            'fragment is not a reload fallback',
            $fallback ? 'fail' : 'ok',
            $fallback
                ? 'The server asked for a full page load. Excluded path, non-HTML response, or the root element was not found.'
                : ''
        );
    }

    /**
     * @param  array<string, string>  $headers
     * @return array{status: int, type: string, body: string, error: string}
     */
    private function dispatch(string $url, array $headers): array
    {
        try {
            $request = Request::create($url, 'GET');

            foreach ($headers as $key => $value) {
                $request->headers->set($key, $value);
            }

            /** @var HttpKernel $kernel */
            $kernel = $this->laravel->make(HttpKernel::class);
            $response = $kernel->handle($request);

            return [
                'status' => $response->getStatusCode(),
                'type' => (string) $response->headers->get('Content-Type'),
                'body' => (string) $response->getContent(),
                'error' => '',
            ];
        } catch (Throwable $e) {
            return [
                'status' => 500,
                'type' => 'exception',
                'body' => '',
                'error' => get_class($e).': '.mb_substr($e->getMessage(), 0, 300),
            ];
        }
    }

    private function routeExists(string $name): bool
    {
        try {
            return Route::has($name);
        } catch (Throwable) {
            return false;
        }
    }

    private function browserChecklist(): void
    {
        $this->newLine();
        $this->components->info('Browser checklist');

        $this->components->bulletList([
            'DevTools console: window.LaravelSpa must exist. If undefined, the runtime never loaded.',
            'Console: window.LaravelSpa.explain() prints every <a> with the exact reason it is or is not eligible.',
            'href="#" is a hash link, not a navigation - it is ignored by design. Use a real URL such as /about.',
            'Network: a click must produce a fetch carrying the X-Laravel-SPA header.',
            'Enable logging: SPA_DEBUG=true in .env, or localStorage.setItem("spa_debug","1") then reload.',
            'Force a navigation: window.LaravelSpa.navigate("/your-page"). If that works, the problem is the link, not the server.',
            'A console warning "[laravel-spa] full page load - <reason>" names the exact fallback reason.',
        ]);
    }
}
