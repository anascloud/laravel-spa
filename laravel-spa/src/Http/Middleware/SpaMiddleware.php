<?php

declare(strict_types=1);

namespace LaravelSpa\Core\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use LaravelSpa\Core\Spa;
use Symfony\Component\HttpFoundation\Response;

/**
 * One middleware, two jobs:
 *
 * 1. Full page loads get the small runtime injected before </body>.
 * 2. Fragment requests get a JSON payload instead of a full document.
 */
final class SpaMiddleware
{
    public function __construct(private readonly Spa $spa)
    {
    }

    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        if (! $this->spa->enabled($request)) {
            return $response;
        }

        if ($request->isMethod('HEAD')) {
            return $response;
        }

        if ($this->spa->wantsFragment($request)) {
            return $this->spa->fragment($request, $response);
        }

        return $this->spa->inject($request, $response);
    }
}
