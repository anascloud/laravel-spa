#!/usr/bin/env bash
#
# Publish the package from this monorepo.
#
#   ./scripts/publish-package.sh            # update the "package" branch only
#   ./scripts/publish-package.sh v1.0.0     # also tag the release
#
# Laravel SPA lives in laravel-spa/ while the documentation site lives at the
# repository root. Composer VCS repositories read composer.json from the branch
# root, so we split the package directory into its own branch with
# `git subtree`. The root composer.json also makes the repository installable
# without splitting - the branch simply gives consumers a clean package tree.
set -euo pipefail

TAG="${1:-}"
PREFIX="laravel-spa"
BRANCH="${SPA_PACKAGE_BRANCH:-package}"
REMOTE="${SPA_REMOTE:-origin}"

bold() { printf '\033[1m%s\033[0m\n' "$1"; }
ok() { printf '\033[32m✓\033[0m %s\n' "$1"; }
fail() { printf '\033[31m✗\033[0m %s\n' "$1" >&2; exit 1; }

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

git rev-parse --git-dir >/dev/null 2>&1 || fail "Not a git repository. Clone your GitHub repo, then re-run."
[[ -d "$PREFIX" ]] || fail "Missing $PREFIX/ directory."
[[ -n "$(git status --porcelain)" ]] && printf '\033[33m!\033[0m Working tree has uncommitted changes.\n'

if command -v composer >/dev/null 2>&1; then
    bold "Validating package manifest"
    (cd "$PREFIX" && composer validate --strict --no-check-publish) || fail "composer.json is invalid"
    ok "composer.json is valid"
fi

bold "Splitting $PREFIX/ into the $BRANCH branch"
git subtree split --prefix="$PREFIX" -b "$BRANCH" >/dev/null
ok "Branch $BRANCH created"

git push "$REMOTE" "$BRANCH" --force
ok "Pushed $BRANCH to $REMOTE"

if [[ -n "$TAG" ]]; then
    [[ "$TAG" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || fail "Tags must look like v1.0.0"
    git tag -a "$TAG" -m "laravel-spa $TAG" "$BRANCH"
    git push "$REMOTE" "$TAG"
    ok "Tagged $TAG"
fi

cat <<NEXT

Consumers can now install the package:

  composer config repositories.laravel-spa vcs https://github.com/anascloud/laravel-spa.git
  composer require laravel-spa/core:${TAG:+^${TAG#v}}${TAG:-dev-$BRANCH}

Then finish the application setup:

  php artisan spa:install
  php artisan spa:doctor

Publish on Packagist (one time): https://packagist.org/packages/submit
  - submit https://github.com/anascloud/laravel-spa
  - add the GitHub webhook Packagist offers so every tag is indexed
NEXT
