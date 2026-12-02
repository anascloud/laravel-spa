---
title: Install from your GitHub repo
section: Getting started
summary: Before (or instead of) Packagist — install the package straight from your own repository, then finish setup in one command.
order: 4
badge: no Packagist
---

# Install from your GitHub repo

Downloading this repository as a ZIP and extracting it does **not** produce an installable
package on its own, because the repository is a monorepo:

```
laravel-spa/            ← the package (composer.json, src/, config/, tests/)
src/, content/          ← the documentation site you are reading
composer.json           ← manifest at the repository root, so VCS installs work
scripts/                ← setup and publishing automation
```

Composer VCS repositories only read `composer.json` from the **root** of a branch. Two
things in this repository solve that:

1. A root `composer.json` that maps the `LaravelSpa\Core\` namespace to
   `laravel-spa/src/` — the repository is installable exactly as it is.
2. `scripts/publish-package.sh` and the GitHub Actions `split` job, which publish a clean
   `package` branch containing only the package (and tags of it).

## Option A — install from the GitHub repo (recommended now)

In your Laravel application:

```bash
composer config repositories.laravel-spa vcs https://github.com/anascloud/laravel-spa.git
composer require laravel-spa/core:dev-main
```

Then complete the setup — this is the only step that touches your application:

```bash
php artisan spa:install     # optional config + setup checklist
php artisan spa:doctor      # verifies runtime, routes and root selector
```

`composer require` runs package discovery automatically. If your application caches
packages, run `php artisan package:discover` once.

## Option B — install from a local checkout (path repository)

Fastest while you are editing the package. Changes are symlinked, so no `composer update`
is needed after a PHP edit:

```bash
composer config repositories.laravel-spa path /absolute/path/to/laravel-spa
composer require laravel-spa/core:@dev
php artisan spa:install
```

## Option C — install from the clean `package` branch

The split branch contains no documentation site, only the package tree. Create it once:

```bash
./scripts/publish-package.sh
```

It validates `composer.json`, runs `git subtree split --prefix=laravel-spa`, force-pushes
the result to a `package` branch and prints the matching `composer require` command:

```bash
composer config repositories.laravel-spa vcs https://github.com/anascloud/laravel-spa.git
composer require laravel-spa/core:dev-package
```

The `split` job in `.github/workflows/package.yml` does the same automatically on every
push to `main` and re-tags the branch whenever you push a `v*` tag.

## Version it with tags

Without a tag, Composer installs the `dev-main` branch. For stable constraints you need a
semver tag:

```bash
git tag -a v1.0.0 -m "laravel-spa 1.0.0"
git push origin main --tags
```

```bash
composer require laravel-spa/core:^1.0
```

After the first tag, bump `version` in the site configuration (`src/lib/site.ts`) and add a
`content/changelog/<version>.md` entry so the docs site and the changelog stay in sync.

## Option D — Packagist (for everyone else)

1. Push the tag above to GitHub.
2. Submit `https://github.com/anascloud/laravel-spa` at
   [packagist.org/packages/submit](https://packagist.org/packages/submit).
3. Add the GitHub webhook Packagist offers, so future tags are indexed automatically.

Consumers then run the one-liner from the README:

```bash
composer require laravel-spa/core
```

## Completing the package setup dynamically

Nothing in the package needs manual wiring. These commands are idempotent and safe to run
in CI:

| Command | Effect |
| --- | --- |
| `php artisan vendor:publish --tag=spa-config` | writes `config/spa.php` |
| `php artisan vendor:publish --tag=spa-assets` | copies the runtime to `public/vendor/laravel-spa/` |
| `php artisan package:discover` | re-registers the service provider after a cached package manifest |
| `php artisan spa:doctor` | verifies runtime asset, routes, middleware and options |

The two automatic behaviours you may want to configure are the root element and the
excluded paths:

```php
// config/spa.php
'root_selector' => env('SPA_ROOT_SELECTOR'), // null => <body>, '#app' => persistent shell
'exclude' => ['horizon/*', 'telescope/*', 'livewire/*', 'storage/*', '*.pdf'],
```

Or skip the config file entirely and mark the shell in Blade, which always wins:

```blade
<div data-spa-root>
    @include('layouts.navigation')
    <main>{{ $slot }}</main>
</div>
```

## Keeping your own vendor name

The package is named `laravel-spa/core`. To ship it under your own namespace instead, change
`name` in **both** manifests and the single site constant:

```text
composer.json            "name": "anascloud/laravel-spa"
laravel-spa/composer.json "name": "anascloud/laravel-spa"
src/lib/site.ts          command: "composer require anascloud/laravel-spa"
```

The namespace (`LaravelSpa\Core\`) and the service provider stay unchanged, so no PHP file
needs to be edited.

## Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| `Could not find a matching version of package laravel-spa/core` | The repository is not registered. Run the `composer config repositories...` line first. |
| `Could not find a composer.json file` | You required the repository, but the branch you selected predates the root `composer.json`. Push it and `composer clear-cache`. |
| `requires laravel-spa/core dev-main but ... minimum-stability` | Require an explicit dev constraint (`:dev-main`, `:@dev`) or tag a `v*` release. |
| Provider not registered in production | `php artisan package:discover && php artisan config:clear`, then redeploy. |
| Runtime 404 | Cached routes from before install: `php artisan route:clear && php artisan optimize`. |
| `spa:doctor` fails on “Runtime route registered” | Route cache. Run `php artisan route:clear`, then `php artisan spa:doctor` again. |
| Navigation does not become a fragment | `SPA_ENABLED=false` is set, the path is excluded, or the response is not `text/html`. Check the `X-Laravel-SPA-Handled` response header. |

## Updating

```bash
# VCS or Packagist install
composer update laravel-spa/core

# path repository checkout
git pull    # the application follows the symlink automatically
```

The runtime URL carries a content hash, so a new runtime is picked up immediately without
clearing application caches.
