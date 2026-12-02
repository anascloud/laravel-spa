# Changelog

All notable changes to Laravel SPA are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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
