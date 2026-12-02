---
title: Installation
section: Getting started
summary: One composer command. No provider registration, no layout edits, no build step.
order: 1
badge: 2 min
---

# Installation

Laravel SPA is a Composer package with zero configuration. It is discovered automatically
and injects its runtime into every HTML response through a single middleware.

## Requirements

- PHP 8.1 or newer
- Laravel 10, 11 or 12
- A Blade based application

## Install the package

```bash
composer require anascloud/laravel-spa
```

That is the whole installation. Package discovery registers
`LaravelSpa\Core\SpaServiceProvider`, which:

1. merges the default configuration,
2. registers `/_spa/runtime.js` and `/_spa/health`,
3. appends `SpaMiddleware` to the `web` middleware group,
4. aliases the middleware as `spa` for manual wiring.

Nothing is written to your application until you ask for it.

## Optional: publish the config

```bash
php artisan spa:install
```

The installer publishes `config/spa.php`, checks that the runtime is readable and looks
for a layout wrapper it can recommend as the navigation root. It never edits your views.

```bash
php artisan spa:doctor
```

`spa:doctor` prints a checklist of the runtime asset, the registered routes, the root
selector and the optional features. It exits with a non-zero code when something essential
is misconfigured, which makes it safe to run from CI.

## Verify in the browser

Open the application and click any internal link. In the network tab you should see:

- **first load** — the full document, plus `/_spa/runtime.js`,
- **every click after that** — one request with `X-Laravel-SPA: true` and a JSON response.

The document counter in DevTools should stay at `1` while you navigate.

## Updating

```bash
composer update anascloud/laravel-spa
```

The runtime URL contains a content hash, so browsers pick up a new runtime immediately
while still caching the file aggressively in between releases.

## Uninstalling

```bash
composer remove anascloud/laravel-spa
```

Laravel falls back to regular page loads the moment the service provider is gone. Delete
`config/spa.php` if you published it.

## Maintaining a fork

Cloned or extracted the repository instead of installing it from Packagist? The bundled
setup script renames the package and namespace, promotes it to the repository root, lints
and verifies every file, runs the toolchain and handles git tagging:

```bash
php laravel-spa/scripts/bootstrap.php \
    --vendor=anascloud --package=laravel-spa \
    --promote --verify --install --test --git --yes
```

It needs nothing but a PHP 8.1+ binary. See
[dynamic package setup](/docs/dynamic-setup) for every option, and `php scripts/smoke.php`
to verify the result inside a real Laravel application.
