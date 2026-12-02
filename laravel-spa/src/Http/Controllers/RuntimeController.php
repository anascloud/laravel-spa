<?php

declare(strict_types=1);

namespace LaravelSpa\Core\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Http\Response;
use LaravelSpa\Core\Spa;

final class RuntimeController
{
    public function __invoke(Request $request, Spa $spa): Response
    {
        $path = $spa->runtimePath();
        $script = is_file($path) ? (string) file_get_contents($path) : '';

        $etag = '"'.$spa->version().'"';

        if (trim((string) $request->headers->get('If-None-Match')) === $etag) {
            return new Response('', 304, ['ETag' => $etag]);
        }

        return new Response($script, 200, [
            'Content-Type' => 'application/javascript; charset=utf-8',
            'Cache-Control' => 'public, max-age=31536000, immutable',
            'ETag' => $etag,
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
