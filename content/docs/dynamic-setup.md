---
title: Dynamic package setup
section: Reference
summary: Two dependency-free PHP scripts that rename, verify, install, smoke-test and publish the package.
order: 25
badge: Maintainers
---

# Dynamic package setup

You downloaded the archive and pushed it to your own repository. Two scripts finish the
setup for you. Both run on a bare `php` binary — no `composer install` required, no Node,
no Docker.

| Script | Purpose |
| --- | --- |
| `scripts/bootstrap.php` | Rename, promote, verify, install, test, commit, tag, push |
| `scripts/smoke.php` | Install into a real Laravel app and assert the full contract |

## One command to a publishable repository

From the repository root, while the package still lives in `laravel-spa/`:

```bash
php laravel-spa/scripts/bootstrap.php \
    --vendor=anascloud --package=laravel-spa \
    --promote --verify --install --test --git --yes
```

What happens, in order:

1. **Identity** — every occurrence of the old package name, repository URL and PHP
   namespace is rewritten across `src/`, `config/`, `tests/`, `resources/`, the workflows
   and the documentation. `composer.json` then receives the correct `name`, `homepage`,
   `support`, `autoload`, `autoload-dev` and `extra.laravel` blocks.
2. **Promote** — the documentation site is moved into `site/` and each package entry is
   moved to the repository root (using `git mv` when a repository exists). Packagist only
   reads `composer.json` at the root of the tag, so this step is what makes the package
   installable.
3. **Verify** — `php -l` on every PHP file, JSON validation, PSR-4 → file mapping for the
   provider and the facade alias, runtime asset assertions, config key presence, test
   suite presence and a size report.
4. **Toolchain** — `composer install`, `composer test`, `composer analyse`,
   `composer format:test`.
5. **Publish** — `git init`, `git add -A`, commit, remote configuration, tag.

## Options

```
--vendor=SLUG       Composer vendor slug            (default: keep composer.json)
--package=SLUG      Composer package slug           (default: keep composer.json)
--namespace=NS      PHP namespace prefix            (default: LaravelSpa\Core)
--remote=URL        Git remote URL                  (default: derived from vendor/package)
--tag=VERSION       Tag to create and push          (default: latest CHANGELOG entry)
--branch=NAME       Branch name                     (default: main)
--promote           Move package files to the repository root
--site-dir=DIR      Where the documentation site goes (default: site)
--verify            Lint + verify every file
--install --test --analyse --format
--git --push        Commit/tag, then publish
--dry-run           Print every action, write nothing
--yes               Non-interactive
```

Always preview a destructive run first:

```bash
php laravel-spa/scripts/bootstrap.php --vendor=anascloud --package=laravel-spa --promote --dry-run
```

## Verify without touching anything

```bash
php scripts/bootstrap.php --verify --yes
```

This is the fastest way to confirm an extracted archive is intact: it lints every file,
validates `composer.json`, resolves the PSR-4 mapping to real files and checks the runtime
asset. CI runs it as the `integrity` job.

## Smoke-test inside a real Laravel app

```bash
php scripts/smoke.php                  # Laravel 12.*
php scripts/smoke.php --laravel=11.*   # pin a version
php scripts/smoke.php --keep           # keep the app, then: php artisan serve
```

The script creates a throwaway `laravel/laravel` application in a temp directory, adds a
Composer **path** repository pointing at the package, requires it, writes two routes and a
Blade layout with `data-spa-root`, then boots `Illuminate\Contracts\Http\Kernel` and
asserts:

- a full page load returns 200 with the runtime config and script injected,
- `X-Laravel-SPA: true` returns JSON whose `html` contains only the root element,
- the fragment carries `title`, `meta` and `assets.styles`,
- a redirect is returned as JSON instead of being followed,
- `/_spa/runtime.js` is served as JavaScript and exposes `window.LaravelSpa`,
- `/_spa/health` reports `ok`,
- `php artisan spa:doctor` and `php artisan spa:install` exit 0.

The application is deleted afterwards unless `--keep` is passed.

## Makefile

```bash
make setup     # rename + verify + install + test + git
make promote   # move to the repository root
make verify    # lint and validate
make checks    # pint --test + phpstan + phpunit
make smoke     # end-to-end in a real Laravel app
make release   # checks, then tag and push
make help      # list every target
```

Override the identity without editing files:

```bash
make setup PACKAGE=your-vendor/your-package
```

## Push and submit to Packagist

```bash
git push origin main --tags
```

1. <https://packagist.org/packages/submit> → paste your repository URL.
2. Enable the GitHub webhook on the package page.
3. Confirm the tag appears, then install it anywhere:

```bash
composer require anascloud/laravel-spa
```

## Renaming the PHP namespace

The default namespace stays `LaravelSpa\Core` — it is vendor independent and does not need
to match the Composer name. To white-label it anyway:

```bash
php scripts/bootstrap.php --namespace='Acme\LaravelSpa' --verify --yes
```

Every `use` statement, the provider entry, the facade alias, the middleware class in
`config/spa.php` and the test namespace are rewritten together.
