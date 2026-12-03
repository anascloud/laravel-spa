<?php

namespace Anascloud\LaravelSpa\Http\Middleware;

use Anascloud\LaravelSpa\Spa;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class InjectSpa
{
    public function handle(Request $request, Closure $next)
    {
        $response = $next($request);

        // SPA fetches and full loads must not share one browser cache entry.
        $response->headers->set('Vary', 'X-SPA', false);

        if (
            ! $response instanceof Response            // skips redirects, JSON, downloads, streams
            || $request->hasHeader('X-SPA')            // already inside the SPA
            || app()->runningUnitTests()
            || ! str_contains((string) $response->headers->get('Content-Type'), 'text/html')
        ) {
            return $response;
        }

        $html = $response->getContent();
        if (! is_string($html) || str_contains($html, '__spa-script')) {
            return $response;
        }

        $tag = Spa::tag();

        // First script in <head> so it can observe every page script that follows.
        // (callback form: the tag may contain $ or \\, which a plain replacement string would mangle)
        $count = 0;
        $insert = fn (array $m) => $m[0] . $tag;
        $out = preg_replace_callback('/<head(\s[^>]*)?>/i', $insert, $html, 1, $count);
        if ($count === 0) {
            $out = preg_replace_callback('/<body(\s[^>]*)?>/i', $insert, $html, 1, $count);
        }

        return $count ? $response->setContent($out) : $response;
    }
}
