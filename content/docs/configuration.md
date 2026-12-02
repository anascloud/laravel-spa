---
title: Configuration reference
section: Reference
summary: Every option, its default and what happens when you change it.
order: 20
---

# Configuration reference

Publish the file only when you need to change a default:

```bash
php artisan vendor:publish --tag=spa-config
```

## Top level

| Key | Default | Description |
| --- | --- | --- |
| `enabled` | `env('SPA_ENABLED', true)` | Turns fragment navigation and injection on or off. |
| `root_selector` | `env('SPA_ROOT_SELECTOR')` | Element to swap. `null` means `<body>`. |
| `exclude` | list below | Request patterns that must keep a full page load. |
| `view_transitions` | `env('SPA_VIEW_TRANSITIONS', true)` | Use the native View Transitions API. |
| `scroll` | `top` | `top` or `preserve`. |
| `csp_nonce` | `null` | Closure returning a nonce for the injected tags. |

## Excluded patterns

```php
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
```

Patterns use Laravel's `$request->is()` syntax.

## Routes

```php
'routes' => [
    'prefix' => '_spa',
    'middleware' => ['web'],
    'runtime' => 'runtime.js',
    'health' => 'health',
],
```

| Endpoint | Purpose |
| --- | --- |
| `GET /_spa/runtime.js` | The navigation engine, immutable and content-hashed. |
| `GET /_spa/health` | JSON status used by `spa:doctor` and monitoring. |

Changing the prefix invalidates cached runtime URLs on the next deploy.

## Middleware

```php
'middleware' => [
    'auto_register' => true,
    'class' => \LaravelSpa\Core\Http\Middleware\SpaMiddleware::class,
],
```

`auto_register` appends the middleware to the `web` group. Set it to `false` to attach the
`spa` alias manually:

```php
Route::middleware(['web', 'spa'])->group(function () {
    // …
});
```

## Headers

```php
'headers' => [
    'request' => 'X-Laravel-SPA',
    'prefetch' => 'X-Laravel-SPA-Prefetch',
    'response' => 'X-Laravel-SPA-Handled',
],
```

The runtime also accepts `?spa=1` and `?spa_prefetch=1` query parameters for debugging and
for proxies that strip custom headers.

## Prefetch

```php
'prefetch' => [
    'enabled' => true,
    'delay' => 40,
    'max' => 30,
    'ttl' => 30,
],
```

## Progress bar

```php
'progress' => [
    'enabled' => true,
    'color' => '#ff2d20',
],
```

## Fragment cache

```php
'cache' => [
    'enabled' => env('SPA_CACHE', false),
    'ttl' => 10,
    'prefix' => 'laravel-spa:',
],
```

Disabled by default: fragments are usually user specific. When enabled, only prefetched
fragments are eligible and the cache key includes the URL and the authenticated user id.

## Environment variables

```dotenv
SPA_ENABLED=true
SPA_ROOT_SELECTOR="#app"
SPA_VIEW_TRANSITIONS=true
SPA_CACHE=false
```

## Blade directives

| Directive | Output |
| --- | --- |
| `@spaRuntime` | The config script plus the runtime script tag. Use it if you disable automatic injection. |
| `@spaPreserveScroll` | Marks the current response as `preserve` for scroll handling. |

## Full default file

The canonical reference is
[`config/spa.php`](https://github.com/anascloud/laravel-spa/blob/main/config/spa.php) in the
repository. Every option is documented inline.
