# Contributing

Thanks for considering a contribution to Laravel SPA.

## Ground rules

- The public promise is **PHP only, no build step**. Any change to the browser runtime
  must stay dependency-free, readable ES2017 and be served as-is.
- Full page navigation and fragment navigation must always produce the same result.
  Progressive enhancement is not optional.
- New configuration options need a default that keeps the package zero-config.
- No breaking changes without a major version.

## Local setup

```bash
git clone https://github.com/anascloud/laravel-spa.git
cd core
composer install
```

The package is tested against Orchestra Testbench, so no Laravel application is needed:

```bash
composer test        # PHPUnit
composer analyse     # PHPStan
composer format      # Pint
```

## Pull requests

1. Fork and branch from `main` (`feat/…`, `fix/…`, `docs/…`).
2. Add or update tests for behavioural changes.
3. Run `composer test && composer analyse && composer format:test`.
4. Update `CHANGELOG.md` under `## [Unreleased]`.
5. Describe the user-visible change in the PR title.

## Reporting bugs

Include the Laravel and PHP versions, the relevant config, the request/response
headers (`X-Laravel-SPA`), and whether the affected route uses a persistent
`data-spa-root` shell.
