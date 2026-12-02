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
composer require laravel-spa/core
```

Installing from your own repository before Packagist (VCS or path repository, tags and the
clean `package` branch) is covered in
[Install from your GitHub repo](/docs/install-from-github).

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
composer update laravel-spa/core
```

The runtime URL contains a content hash, so browsers pick up a new runtime immediately
while still caching the file aggressively in between releases.

## Uninstalling

```bash
composer remove laravel-spa/core
```

Laravel falls back to regular page loads the moment the service provider is gone. Delete
`config/spa.php` if you published it.
