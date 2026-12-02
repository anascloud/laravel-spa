# Changelog

All notable changes to Laravel SPA are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Fixed

- **Middleware registration on Laravel 11/12.** The middleware was appended to the HTTP
  kernel, which no longer exposes `pushMiddlewareToGroup()`. It is now pushed onto the
  router's `web` group (authoritative for route middleware) and re-applied after the
  application has booted. Without this fix nothing was injected and every click was a full
  page load.
- **Responses other than `Illuminate\Http\Response`.** `fragment()`, `inject()` and
  `content()` now accept any Symfony response, so `JsonResponse`, `RedirectResponse`,
  streamed and file responses no longer raise a `TypeError` (HTTP 500).
- `data-spa-ignore` and `data-spa-scroll` are detected through the attribute as well as the
  dataset.

### Added

- `spa:debug` command: configuration, middleware, route and runtime checks plus a live
  request probe through the HTTP kernel, with `--json` output.
- Runtime self-diagnosis: `window.LaravelSpa.diagnose()` / `.explain()` report every link
  with its rejection reason, and a console warning names the exact fallback reason.
- `SPA_DEBUG` / `spa.debug` and `localStorage.spa_debug` for verbose runtime logging.
- Runtime delivery fallbacks: package route → published asset → inlined source, so the
  engine keeps working when routes are cached.
- The runtime no longer sends `Accept: application/json` or `X-Requested-With`, which made
  Laravel treat page navigations as API calls.
- Regression tests for middleware auto-registration and non-HTML responses.

- `scripts/bootstrap.php`: dependency-free setup script that renames the package and
  namespace, promotes it to the repository root for Packagist, lints and verifies every
  file, runs the toolchain and handles git init/commit/tag/push.
- `scripts/smoke.php`: end-to-end verification inside a throwaway `laravel/laravel`
  application installed through a Composer path repository.
- `Makefile` with `setup`, `promote`, `verify`, `checks`, `smoke` and `release` targets.
- `ext-dom`, `ext-json` and `ext-libxml` requirements and a `support` block in
  `composer.json`.

## [1.0.0] - 2026-01-15

### Added

- Zero-configuration SPA navigation for Laravel 10, 11 and 12.
- `SpaMiddleware` with automatic registration on the `web` group and a `spa` alias.
- DOMDocument based fragment extraction (`html`, `title`, `meta`, stylesheets, scripts).
- Automatic runtime injection before `</body>` with content-hash cache busting.
- Prefetching on hover, focus and touch with an in-memory fragment cache.
- Native View Transitions API support.
- Scroll control per link, per response and globally.
- Progress bar with configurable colour.
- `spa:install` and `spa:doctor` artisan commands.
- `@spaRuntime` and `@spaPreserveScroll` Blade directives.
- `FragmentRendered` server-side event and `spa:navigating` / `spa:navigated` DOM events.
- CSP nonce support, excluded path patterns and redirect/download fallbacks.
- PHPUnit test suite on Orchestra Testbench, PHPStan and Pint configuration.
