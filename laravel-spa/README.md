# Laravel SPA

**The SPA experience for Laravel.**

A lightweight, zero-configuration SPA navigation engine that turns any traditional
server-rendered Laravel application into a fast, app-like experience. Keep your Blade
views, routes, controllers, middleware and deployment pipeline exactly as they are.

No React. No Vue. No Angular. No Node build step. No JavaScript to write.
You write PHP — the package handles the rest.

```bash
composer require laravel-spa/core
```

That is the entire installation. Package discovery registers the service provider and
the runtime is injected before `</body>` on every HTML response.

### Installing before Packagist (or from a fork)

Until the package is published, install it from the repository. The monorepo root contains
a `composer.json` that maps this directory, so a VCS install works as-is:

```bash
# 1. in your Laravel application
composer config repositories.laravel-spa vcs https://github.com/anascloud/laravel-spa.git
composer require laravel-spa/core:dev-main

# 2. finish the setup
php artisan spa:install
php artisan spa:doctor
```

Local development with a symlinked checkout:

```bash
composer config repositories.laravel-spa path /absolute/path/to/laravel-spa
composer require laravel-spa/core:@dev
```

A clean package-only branch (no docs site) can be produced with
`./scripts/publish-package.sh`; the GitHub Actions `split` job does it automatically on
every push to `main`. Tag `v1.0.0` and Composer resolves `^1.0` instead of `dev-main`.

For a one-command setup into an existing application:

```bash
./scripts/setup.sh /path/to/my-laravel-app          # path repository
./scripts/setup.sh /path/to/my-laravel-app vcs      # from GitHub
```

---

## Why

Traditional Laravel apps re-download the document, CSS and JS on every click. Modern
browsers are fast, but the full page lifecycle still costs you: flashes of unstyled
content, lost scroll position, reloaded fonts, restarted animations and a full
round-trip before anything appears.

Laravel SPA keeps the browser alive. A link click fetches only the part of the page
that changed — as JSON, rendered by your existing controllers — and swaps it into the
DOM in a few milliseconds. Your server keeps doing what it is good at. Your users get
an app-like feel.

| | Classic Blade | Laravel SPA |
| --- | --- | --- |
| Full document per click | Yes | No, fragment only |
| CSS / JS re-parsed | On every visit | Once |
| Scroll & focus preserved | No | Configurable |
| View transitions | Manual | Native API, one toggle |
| Lines of JS you write | — | **0** |
| Build tooling | — | **None** |

## Requirements

- PHP 8.1+
- Laravel 10, 11 or 12
- A Blade application (Livewire and Inertia routes can be excluded)

## Installation

```bash
composer require laravel-spa/core
php artisan spa:install
```

`spa:install` optionally publishes `config/spa.php` and prints the setup checklist.
Nothing else is required — no layout edits, no provider registration, no route changes.

To confirm the wiring:

```bash
php artisan spa:doctor
```

Then open your application and click a link. The browser should not reload; the
network tab should show a single JSON request instead of a document.

## How it works

```
click  ──▶  fetch(page, X-Laravel-SPA: true)
                 │
                 ▼
        SpaMiddleware  ──▶  your route + controller + Blade (unchanged)
                 │
                 ▼
        FragmentExtractor (DOMDocument)
                 │
                 ▼
   { html, title, meta, assets, url }  ──▶  innerHTML swap + history.pushState
```

1. A delegated click listener intercepts same-origin link clicks.
2. The request is sent with `X-Laravel-SPA: true`.
3. `SpaMiddleware` lets your application handle the request normally, then extracts
   the swappable element from the rendered HTML with `DOMDocument`.
4. The browser replaces the root element, syncs `<title>`, meta tags and newly added
   stylesheets/scripts, and pushes the URL into history.
5. Back/forward, redirects, non-HTML responses and errors fall back to a real page
   load. There is no broken state to recover from.

Because the payload is produced from real HTML, your `@csrf`, `@error`, session
flashes, policies, middleware and authorization all behave exactly as before.

## Zero-config root

By default the whole `<body>` is swapped. If you want your navigation and footer to
stay mounted between visits, mark your application shell:

```blade
{{-- resources/views/layouts/app.blade.php --}}
<body>
    <div data-spa-root>
        @include('layouts.navigation')
        <main>{{ $slot }}</main>
    </div>
</body>
```

Or point the config at an existing id:

```php
// config/spa.php
'root_selector' => '#app',
```

Supported selectors: `#id`, `.class`, `[data-spa-root]`, or a tag name.

## Configuration

Every option is optional. Publish the file only when you need to change a default.

```php
return [
    'enabled' => env('SPA_ENABLED', true),
    'root_selector' => env('SPA_ROOT_SELECTOR'),

    'exclude' => [
        'horizon/*', 'telescope/*', 'livewire/*', 'storage/*', '*.pdf',
    ],

    'prefetch' => [
        'enabled' => true,
        'delay' => 40,
        'max' => 30,
        'ttl' => 30,
    ],

    'view_transitions' => env('SPA_VIEW_TRANSITIONS', true),
    'scroll' => 'top', // top | preserve

    'progress' => [
        'enabled' => true,
        'color' => '#ff2d20',
    ],
];
```

Full reference: [`config/spa.php`](config/spa.php).

## Opting out per link

```blade
<a href="/billing/export" data-spa-ignore>Download CSV</a>
<a href="{{ route('search') }}" data-spa-scroll="preserve">Filter results</a>
<a href="/docs" target="_blank">Open documentation</a>
```

Links are also skipped automatically when they point off-site, use a hash only, carry
`download`, declare `rel="external"` or point at a file extension.

## Prefetching

Hovering, focusing or touching a link warms its fragment in the background. When the
click arrives the page usually swaps instantly. Prefetched requests are marked with
`X-Laravel-SPA-Prefetch: true` so you can skip expensive analytics or decrementing
view counters:

```php
use Illuminate\Http\Request;
use LaravelSpa\Core\Facades\Spa;

Route::get('/posts/{post}', function (Request $request, Post $post) {
    if (! $request->boolean('spa_prefetch')) {
        $post->increment('views');
    }

    return view('posts.show', compact('post'));
});
```

## Scroll behaviour

```php
use LaravelSpa\Core\Facades\Spa;

public function index()
{
    Spa::preserveScroll();       // keep the offset for this response

    return view('posts.index');
}
```

Or in Blade:

```blade
@spaPreserveScroll
```

## View transitions

Native cross-document style transitions are used when the browser supports
`document.startViewTransition`. Style them with regular CSS:

```css
::view-transition-old(root) { animation: fade-out 120ms ease; }
::view-transition-new(root) { animation: fade-in 120ms ease; }
```

Set `view_transitions` to `false` to skip the API entirely.

## Runtime events

The runtime dispatches DOM events you can listen to from any existing script:

```js
document.addEventListener('spa:navigating', (event) => {
    console.log('loading', event.detail.url);
});

document.addEventListener('spa:navigated', (event) => {
    console.log('loaded', event.detail.title);
});
```

Server-side, `LaravelSpa\Core\Events\FragmentRendered` is dispatched for every
fragment with its URL, status, prefetch flag and duration.

## Programmatic access

```php
use LaravelSpa\Core\Facades\Spa;

Spa::runtimeUrl();      // versioned URL of the runtime script
Spa::version();         // content hash used for cache busting
Spa::preserveScroll();
```

## Manual wiring (optional)

Automatic registration is enabled by default. To scope the engine to a subset of
routes, disable `middleware.auto_register` and use the `spa` alias:

```php
Route::middleware(['web', 'spa'])->group(function () {
    Route::get('/dashboard', DashboardController::class);
});
```

If you disable automatic script injection, render the runtime yourself:

```blade
    @spaRuntime
</body>
```

## Compatibility notes

- **Livewire**: exclude `livewire/*` (already in the default list) and links containing
  `wire:navigate` are ignored by the runtime.
- **Inertia**: both engines can coexist, but exclude Inertia routes to avoid double
  navigation.
- **Streamed responses, file downloads and redirects** always fall back to a full page
  load.
- **CSP**: publish the config and return a nonce from the `csp_nonce` closure; injected
  tags will carry it.
- **Octane**: the engine is stateless between requests except for `Spa::preserveScroll()`,
  which is reset after each fragment.

## Testing

```bash
composer test        # PHPUnit, Orchestra Testbench
composer analyse     # PHPStan level 6
composer format      # Laravel Pint
```

## Publishing & support

- Changelog: [CHANGELOG.md](CHANGELOG.md)
- Contributing: [CONTRIBUTING.md](CONTRIBUTING.md)
- Security: see [SECURITY.md](SECURITY.md)

## License

Laravel SPA is open-source software licensed under the [MIT license](LICENSE.md).
