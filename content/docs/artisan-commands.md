---
title: Artisan commands
section: Reference
summary: Install, verify and inspect the navigation engine from the console.
order: 21
---

# Artisan commands

## `spa:install`

```bash
php artisan spa:install
```

Publishes `config/spa.php`, verifies the runtime asset and inspects common layout files
for a wrapper you could persist (`#app`, `data-spa-root`). It never edits application
files.

| Flag | Effect |
| --- | --- |
| `--force` | Overwrite an existing `config/spa.php` |
| `--no-config` | Skip publishing and only print the checklist |

## `spa:doctor`

```bash
php artisan spa:doctor
```

Checks the runtime asset, the registered runtime and health routes, the enabled flag, the
root selector and the optional features (view transitions, prefetching, fragment cache).
Essential failures exit with code `1`, so it can run in CI:

```yaml
- name: Laravel SPA health
  run: php artisan spa:doctor
```

Example output:

```
 Laravel SPA health check
 ─────────────────────────────────────────────
 Package enabled ........................... OK
 Runtime asset readable .................... OK
 Runtime route registered .................. OK
 Health route registered ................... OK
 Root selector ............................. OK
 View transitions .......................... OK
 Prefetching ............................... OK
 Fragment cache ............................ OFF

 Runtime URL: https://app.test/_spa/runtime.js?v=8c1d2e4f7a90
 Root element: #app
```

## Vendor publish tags

```bash
php artisan vendor:publish --tag=spa-config   # config/spa.php
php artisan vendor:publish --tag=spa-assets   # public/vendor/laravel-spa/spa.js
```

The runtime is normally served by the package route; publishing the asset is only useful
when you want to serve it from a CDN or a static host.

## Route cache

The runtime routes are registered by the package and survive `route:cache`. After changing
the `routes.prefix` configuration in production, rebuild the cache:

```bash
php artisan optimize:clear
php artisan optimize
```
