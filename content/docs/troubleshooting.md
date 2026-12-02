---
title: Troubleshooting
section: Getting started
summary: Clicking a link does a full page load? Run these commands and follow the checklist - in order.
order: 4
badge: Fix guide
---

# Troubleshooting: clicks do a full page load

Work through this in order. Each step tells you exactly what to run and what the output
means. Steps 1–4 are terminal commands in your Laravel project; steps 5–7 are in the
browser.

## Step 1 — Run the built-in diagnosis

```bash
php artisan spa:debug /your-page
```

Add `--json` for machine-readable output. It checks configuration, middleware registration,
routes, the runtime asset, then dispatches a **real request through your HTTP kernel** with
the exact headers the browser sends, and prints every problem it finds.

Read the rows in this order:

| Row | If it fails |
| --- | --- |
| `SpaMiddleware in the "web" group` | **This is the most common cause.** See step 2. |
| `runtime injected into the page` | The middleware never ran for that route. Fix step 2. |
| `fragment request returns JSON` | The server is not transforming the response. Fix step 2. |
| `fragment is not a reload fallback` | The server asked for a full load: excluded path, non-HTML response, or root element not found. |
| `runtime route (spa.runtime)` | Usually `php artisan route:cache`. Run `php artisan optimize:clear`. |

## Step 2 — Verify the middleware is actually registered

```bash
php artisan tinker --execute="dump(in_array(
    LaravelSpa\Core\Http\Middleware\SpaMiddleware::class,
    app('router')->getMiddlewareGroups()['web'] ?? [], true));"
```

`true` means the engine is wired. `false` means **nothing is injected and every click is a
plain browser navigation** — exactly the "manual page load" symptom.

Fix it explicitly in `bootstrap/app.php` (Laravel 11/12):

```php
use LaravelSpa\Core\Http\Middleware\SpaMiddleware;

->withMiddleware(function (Middleware $middleware) {
    $middleware->web(append: [SpaMiddleware::class]);
})
```

Laravel 10 (`app/Http/Kernel.php`):

```php
protected $middlewareGroups = [
    'web' => [
        // …
        \LaravelSpa\Core\Http\Middleware\SpaMiddleware::class,
    ],
];
```

> **Why this happens:** the package appends itself to the router's `web` group on boot. If
> your application replaces the middleware groups afterwards — a custom kernel, a package
> that calls `flushMiddlewareGroups()`, or a cached route file that re-syncs groups — the
> registration is lost. Declaring it in `bootstrap/app.php` makes it deterministic.

## Step 3 — Confirm the server answers fragment requests

```bash
curl -s -H "X-Laravel-SPA: true" -H "Accept: text/html" \
     http://127.0.0.1:8000/your-page | head -c 400
```

Expected — JSON:

```json
{"url":"http://127.0.0.1:8000/your-page","html":"<div …>","title":"…","meta":[],"assets":{…}}
```

If you get HTML instead, the middleware did not run (step 2). If you get a 500, read the
message: `Spa::fragment(): Argument #2 ($response) must be of type …` means an old package
version — update to the current release, which accepts every Symfony response.

Also check the runtime and health endpoints:

```bash
curl -s -o /dev/null -w "%{http_code} %{content_type}\n" http://127.0.0.1:8000/_spa/runtime.js
curl -s http://127.0.0.1:8000/_spa/health
```

## Step 4 — Clear every cache

```bash
php artisan optimize:clear      # route, config, view, event caches
php artisan view:clear
```

Then reload with a hard refresh (Cmd/Ctrl + Shift + R). A stale compiled Blade layout can
keep an old page without the injected script.

## Step 5 — Check the runtime is loaded in the browser

Open DevTools → Console and run:

```js
window.LaravelSpa
```

- `undefined` → the script never loaded. Check the Network tab for `/_spa/runtime.js`
  (must be 200, `application/javascript`). If it 404s, run `php artisan optimize:clear`.
- an object → the runtime is alive. Continue.

## Step 6 — Ask the runtime why it ignored your link

```js
window.LaravelSpa.explain()
```

It prints every `<a>` on the page with the exact reason it is or is not eligible:

| Reason | Meaning |
| --- | --- |
| `hash-link` | `href="#"` or `#section` — **not a navigation**, ignored by design. |
| `same-url` | The link points at the current URL. |
| `non-http-scheme` | `mailto:`, `tel:`, `javascript:`. |
| `file-asset` | PDF, ZIP, image, font… handled by the browser. |
| `target-_blank` | Opens in a new tab. |
| `download-attribute` | Has `download`. |
| `data-spa-ignore` | You opted this link out. |
| `cross-origin` | Another host. |
| `eligible` | Will be intercepted. |

### `href="#"` is not a page navigation

```blade
{{-- ignored: there is nothing to navigate to --}}
<a href="#">Reports</a>

{{-- works --}}
<a href="{{ route('reports.index') }}">Reports</a>
```

A hash link only moves the scroll position; the browser never loads a page for it, and the
package deliberately leaves it alone. Use a real URL, or `route()`.

## Step 7 — Force a navigation from the console

```js
window.LaravelSpa.navigate('/your-page')
```

- **It works** → the server and runtime are fine; the problem is the link itself (step 6).
- **It does a full page load** → look at the console warning. The runtime prints the exact
  fallback reason:

```
[laravel-spa] full page load - non-json-response (http://127.0.0.1:8000/your-page)
[laravel-spa] full page load - http-419
[laravel-spa] full page load - network-error
```

Enable verbose logging for every decision:

```bash
# .env
SPA_DEBUG=true
```

or without touching config:

```js
localStorage.setItem('spa_debug', '1'); location.reload();
```

## Quick reference

| Symptom | Most likely cause | Fix |
| --- | --- | --- |
| No JS at all, every click reloads | Middleware not in the `web` group | Step 2 |
| `/_spa/runtime.js` returns 404 | Cached routes | `php artisan optimize:clear` |
| Click reloads, console warns `non-json-response` | Middleware not running, or route excluded | Steps 2–3 |
| Click reloads, console warns `http-419` | Session/CSRF expired | Reload the page once |
| `href="#"` does nothing | Hash links are not navigations | Use a real URL |
| Works on one page only | That route is outside the `web` group | Move it, or add the middleware |
| Works locally, not in production | `APP_URL` wrong, or cached config/routes | Fix `APP_URL`, `optimize:clear` |
| Redirects return 500 | Old package version (type error) | Update the package |

## Still stuck?

Collect this and open an issue:

```bash
php artisan spa:debug /your-page --json > spa-debug.json
php artisan --version
php -v
```

plus the browser console output of `window.LaravelSpa.explain()`.
