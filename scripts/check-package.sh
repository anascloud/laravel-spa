#!/usr/bin/env bash
#
# Verify the package using the repository root as the Composer project.
#
#   ./scripts/check-package.sh          # syntax + composer validate
#   ./scripts/check-package.sh --full   # also install dev deps, run PHPUnit and Pint
set -euo pipefail

FULL=0
[[ "${1:-}" == "--full" ]] && FULL=1

bold() { printf '\033[1m%s\033[0m\n' "$1"; }
ok() { printf '\033[32m✓\033[0m %s\n' "$1"; }
warn() { printf '\033[33m!\033[0m %s\n' "$1"; }

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

bold "JSON manifests"

composer_json_files=(composer.json laravel-spa/composer.json laravel-spa/pint.json laravel-spa/phpunit.xml.dist)
for file in composer.json laravel-spa/composer.json; do
    if command -v php >/dev/null 2>&1; then
        php -r 'json_decode(file_get_contents($argv[1]), true, 512, JSON_THROW_ON_ERROR); echo "ok\n";' "$file" >/dev/null
    elif command -v node >/dev/null 2>&1; then
        node -e "JSON.parse(require('fs').readFileSync('$file','utf8'))"
    fi
    ok "$file parses"
done
unset composer_json_files

bold "Autoload targets"
for dir in laravel-spa/src laravel-spa/config laravel-spa/resources/js laravel-spa/tests; do
    [[ -d "$dir" ]] && ok "$dir exists" || { warn "$dir is missing"; exit 1; }
done

if ! command -v php >/dev/null 2>&1; then
    warn "php is not installed here - skipping syntax, composer and test checks."
    exit 0
fi

bold "PHP syntax"
find laravel-spa/src laravel-spa/tests -name '*.php' -print0 | xargs -0 -n1 php -l >/dev/null
ok "All PHP files pass php -l"

if command -v composer >/dev/null 2>&1; then
    bold "Composer validation"
    composer validate --strict --no-check-publish
    ok "Root manifest (installed via VCS) is valid"
    (cd laravel-spa && composer validate --strict --no-check-publish)
    ok "Package manifest is valid"
fi

if [[ "$FULL" == "1" ]]; then
    bold "Installing development dependencies"
    composer install --no-interaction --prefer-dist
    bold "Running the test suite"
    vendor/bin/phpunit --configuration laravel-spa/phpunit.xml.dist
    bold "Code style"
    vendor/bin/pint --test laravel-spa
    ok "Package checks passed"
else
    printf '\nRun ./scripts/check-package.sh --full to install dependencies and run PHPUnit.\n'
fi
