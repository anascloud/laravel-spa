<?php

declare(strict_types=1);

use LaravelSpa\Core\Http\Middleware\SpaMiddleware;

return [

    /*
    |--------------------------------------------------------------------------
    | Enable SPA navigation
    |--------------------------------------------------------------------------
    |
    | The package ships disabled in tests and enabled everywhere else. Flip the
    | environment variable to false to fall back to classic full page loads
    | without removing the package.
    |
    */

    'enabled' => env('SPA_ENABLED', true),

    /*
    |--------------------------------------------------------------------------
    | Debug mode
    |--------------------------------------------------------------------------
    |
    | When enabled the browser runtime logs every navigation decision to the
    | console and explains why a link was ignored or why a full page load was
    | used. Also switchable at runtime with localStorage "spa_debug" = "1".
    |
    */

    'debug' => env('SPA_DEBUG', false),

    /*
    |--------------------------------------------------------------------------
    | Root element
    |--------------------------------------------------------------------------
    |
    | The element that gets swapped on every navigation. Leave it as null to
    | swap the entire <body> (truly zero configuration). For layout persistence
    | give your application shell an id and point this at it:
    |
    |     'root_selector' => '#app',
    |
    | Supported selectors: #id, .class, [data-spa-root], or a tag name.
    |
    */

    'root_selector' => env('SPA_ROOT_SELECTOR'),

    /*
    |--------------------------------------------------------------------------
    | Excluded paths
    |--------------------------------------------------------------------------
    |
    | Requests matching these patterns are always handled by the browser with a
    | normal page load. Horizon, Telescope, file downloads and 3rd party
    | packages that render their own JavaScript bundles belong here.
    |
    */

    'exclude' => [
        'horizon/*',
        'telescope/*',
        '_ignition/*',
        'livewire/*',
        'storage/*',
        'vendor/*',
        '*.pdf',
        '*.zip',
        '*.csv',
        '*.xml',
    ],

    /*
    |--------------------------------------------------------------------------
    | Runtime endpoints
    |--------------------------------------------------------------------------
    |
    | The navigation engine is served from /_spa/runtime.js by default. Browsers
    | cache it aggressively because the URL contains a content hash.
    |
    */

    'routes' => [
        'prefix' => '_spa',
        'middleware' => ['web'],
        'runtime' => 'runtime.js',
        'health' => 'health',
    ],

    /*
    |--------------------------------------------------------------------------
    | Middleware
    |--------------------------------------------------------------------------
    |
    | When "auto_register" is true the middleware is appended to the web group
    | automatically. Set it to false if you prefer to attach the "spa" alias to
    | specific route groups yourself.
    |
    */

    'middleware' => [
        'auto_register' => true,
        'class' => SpaMiddleware::class,
    ],

    /*
    |--------------------------------------------------------------------------
    | Request headers
    |--------------------------------------------------------------------------
    |
    | The runtime identifies itself with these headers. They are also accepted
    | as query parameters (?spa=1 / ?spa_prefetch=1) for debugging and for
    | environments that strip custom headers.
    |
    */

    'headers' => [
        'request' => 'X-Laravel-SPA',
        'prefetch' => 'X-Laravel-SPA-Prefetch',
        'response' => 'X-Laravel-SPA-Handled',
    ],

    /*
    |--------------------------------------------------------------------------
    | Prefetching
    |--------------------------------------------------------------------------
    |
    | Fragments are warmed on hover, focus or touch start. Cached fragments are
    | kept in memory only, bounded by "max" entries and "ttl" seconds.
    |
    */

    'prefetch' => [
        'enabled' => true,
        'delay' => 40,
        'max' => 30,
        'ttl' => 30,
    ],

    /*
    |--------------------------------------------------------------------------
    | View transitions
    |--------------------------------------------------------------------------
    |
    | Honour the native View Transitions API when the browser supports it.
    | Zero JavaScript polyfills, zero build step.
    |
    */

    'view_transitions' => env('SPA_VIEW_TRANSITIONS', true),

    /*
    |--------------------------------------------------------------------------
    | Scroll behaviour
    |--------------------------------------------------------------------------
    |
    | "top" scrolls to the top of the page, "preserve" keeps the current offset
    | and "anchor" restores the first #hash. A single link can opt out with
    | data-spa-scroll="preserve".
    |
    */

    'scroll' => 'top',

    /*
    |--------------------------------------------------------------------------
    | Progress bar
    |--------------------------------------------------------------------------
    |
    | A 2px bar is drawn while a fragment is in flight. Purely CSS, styled with
    | the variable below. Set to false to hide it.
    |
    */

    'progress' => [
        'enabled' => true,
        'color' => '#ff2d20',
    ],

    /*
    |--------------------------------------------------------------------------
    | Content Security Policy
    |--------------------------------------------------------------------------
    |
    | If your application uses a CSP nonce, return it from this closure and the
    | injected script tags will carry the nonce attribute.
    |
    */

    'csp_nonce' => null,

    /*
    |--------------------------------------------------------------------------
    | Fragment cache
    |--------------------------------------------------------------------------
    |
    | Optional server-side caching for prefetched fragments. Disabled by default
    | because most Laravel pages are user specific.
    |
    */

    'cache' => [
        'enabled' => env('SPA_CACHE', false),
        'ttl' => 10,
        'prefix' => 'laravel-spa:',
    ],
];
