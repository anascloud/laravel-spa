---
title: Shipping on GitHub & Packagist
section: Reference
summary: The repository is publish-ready: tags, release checklist and the exact files Packagist needs.
order: 24
---

# Shipping on GitHub & Packagist

The package directory in this repository is a complete, publishable package:

```
laravel-spa/
├── .github/workflows/tests.yml    tests + integrity + style jobs
├── config/spa.php
├── resources/js/spa.js
├── scripts/bootstrap.php          rename · promote · verify · publish
├── scripts/smoke.php              end-to-end test in a real Laravel app
├── Makefile
├── src/
│   ├── Console/{InstallCommand,DoctorCommand}.php
│   ├── Events/FragmentRendered.php
│   ├── Facades/Spa.php
│   ├── Http/Controllers/{RuntimeController,HealthController}.php
│   ├── Http/Middleware/SpaMiddleware.php
│   ├── Support/{Fragment,FragmentExtractor}.php
│   ├── Spa.php
│   └── SpaServiceProvider.php
├── tests/
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE.md
├── README.md
├── SECURITY.md
├── composer.json
├── phpstan.neon.dist
├── phpunit.xml.dist
└── pint.json
```

## Publish to GitHub

The fastest path is the bundled setup script — it renames, promotes the package to the
repository root (Packagist only reads `composer.json` at the tag root), verifies every
file, runs the toolchain and commits:

```bash
php laravel-spa/scripts/bootstrap.php \
    --vendor=anascloud --package=laravel-spa \
    --promote --verify --install --test --git --yes

git push origin main --tags
```

Prefer to do it by hand? Move the package contents to the root first, then:

```bash
git init -b main
git add .
git commit -m "feat: Laravel SPA 1.0.0"
git remote add origin git@github.com:anascloud/laravel-spa.git
git push -u origin main
git tag 1.0.0 && git push --tags
```

Every option of the script is documented on the
[dynamic setup](/docs/dynamic-setup) page. Before publishing, prove the package works in a
real application:

```bash
php scripts/smoke.php
```

## Publish to Packagist

1. Sign in at [packagist.org](https://packagist.org) with GitHub.
2. **Submit** → repository URL `https://github.com/anascloud/laravel-spa`.
3. Enable the GitHub webhook (Packagist offers it on the package page) so every tag is
   indexed automatically.

Composer resolves the package from `composer.json`; no zip uploads, no registry metadata
file, no build artefacts are required.

## Release checklist

- [ ] `composer test` is green on all PHP / Laravel combinations.
- [ ] `composer analyse` and `composer format:test` pass.
- [ ] `CHANGELOG.md` has an entry for the version under `Unreleased`.
- [ ] `README.md` still matches `config/spa.php`.
- [ ] Version bump follows SemVer: breaking changes are major.
- [ ] Tag the commit and push: `git tag v1.0.0 && git push --tags`.
- [ ] Confirm Packagist picked up the tag within a minute.

## Package metadata

`composer.json` declares PSR-4 autoloading for `LaravelSpa\Core\`, supports Laravel 10–12,
and relies on package discovery:

```json
"extra": {
    "laravel": {
        "providers": ["LaravelSpa\\Core\\SpaServiceProvider"],
        "aliases": { "Spa": "LaravelSpa\\Core\\Facades\\Spa" }
    }
}
```

## Versioning the runtime

`Spa::version()` hashes the runtime file mtime with the package version. The injected URL
therefore changes only when the JavaScript changes, which keeps long-lived immutable cache
headers safe across releases.

## A note on scope

Laravel SPA is intentionally small. The whole browser runtime is a single readable file
with no dependencies and no transpilation step. Contributions that add a build pipeline
will be declined — the zero-build promise is the product.
