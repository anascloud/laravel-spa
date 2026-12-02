#!/usr/bin/env bash
#
# Install laravel-spa/core into an existing Laravel application.
#
#   ./scripts/setup.sh /path/to/my-laravel-app          # local path repository (default)
#   ./scripts/setup.sh /path/to/my-laravel-app vcs      # install from this GitHub repo
#
# The path mode symlinks this checkout, so edits to the package are live in the
# application. The vcs mode installs a copy from the repository, like a real
# dependency would.
set -euo pipefail

APP_DIR="${1:-}"
MODE="${2:-path}"

PKG_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
REPO_URL="${SPA_REPO_URL:-https://github.com/anascloud/laravel-spa.git}"
PACKAGE="${SPA_PACKAGE:-laravel-spa/core}"

bold() { printf '\033[1m%s\033[0m\n' "$1"; }
ok() { printf '\033[32m✓\033[0m %s\n' "$1"; }
fail() { printf '\033[31m✗\033[0m %s\n' "$1" >&2; exit 1; }

if [[ -z "$APP_DIR" ]]; then
    cat <<'USAGE'
Usage: ./scripts/setup.sh <laravel-app-path> [path|vcs]

  path  (default) register this checkout as a local Composer path repository
  vcs             register the GitHub repository and install from it

Environment:
  SPA_REPO_URL  override the repository URL (default: anascloud/laravel-spa)
  SPA_PACKAGE   override the Composer package name (default: laravel-spa/core)
USAGE
    exit 1
fi

APP_DIR="${APP_DIR%/}"
[[ -f "$APP_DIR/artisan" ]] || fail "$APP_DIR is not a Laravel application (no artisan file)"
command -v composer >/dev/null 2>&1 || fail "composer is not on PATH"
command -v php >/dev/null 2>&1 || fail "php is not on PATH"

cd "$APP_DIR"

bold "Installing $PACKAGE into $APP_DIR ($MODE mode)"

if [[ "$MODE" == "vcs" ]]; then
    composer config repositories.laravel-spa vcs "$REPO_URL"
    composer require "${PACKAGE}:dev-main" --no-interaction --no-progress
else
    composer config repositories.laravel-spa path "$PKG_DIR"
    composer require "${PACKAGE}:@dev" --no-interaction --no-progress
fi
ok "Composer dependency installed"

# Package discovery usually runs on require; make it explicit and idempotent.
php artisan package:discover --ansi >/dev/null
ok "Laravel package discovery completed"

php artisan spa:install --ansi
ok "Configuration published"

bold "Health check"
if php artisan spa:doctor; then
    ok "The navigation engine is ready"
else
    printf '\033[33m!\033[0m spa:doctor reported an issue. Review the checklist above.\n'
fi

cat <<'NEXT'

Next steps
  1. Optionally mark your shell in resources/views/layouts/app.blade.php:

         <body>
             <div data-spa-root>
                 @include('layouts.navigation')
                 <main>{{ $slot }}</main>
             </div>
         </body>

  2. Serve the app and click an internal link.
  3. Confirm the Network tab shows one JSON request with X-Laravel-SPA: true.

Toggle without uninstalling: SPA_ENABLED=false in .env
NEXT
