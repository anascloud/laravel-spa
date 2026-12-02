.PHONY: help setup promote verify install test analyse format checks smoke release clean

PACKAGE ?= anascloud/laravel-spa
VENDOR  ?= $(word 1,$(subst /, ,$(PACKAGE)))
NAME    ?= $(word 2,$(subst /, ,$(PACKAGE)))
TAG     ?= $(shell grep -oE '## \[[0-9]+\.[0-9]+\.[0-9]+\]' CHANGELOG.md | head -1 | grep -oE '[0-9]+\.[0-9]+\.[0-9]+')

help: ## Show every target
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-12s\033[0m %s\n", $$1, $$2}'

setup: ## Rename + verify + install + test + git (one shot)
	php scripts/bootstrap.php --vendor=$(VENDOR) --package=$(NAME) --verify --install --test --git --yes

promote: ## Move the package to the repository root for Packagist
	php scripts/bootstrap.php --promote --verify --yes

verify: ## Lint and validate every file (no composer install needed)
	php scripts/bootstrap.php --verify --yes

install: ## composer install
	composer install --prefer-dist

test: ## PHPUnit
	composer test

analyse: ## PHPStan
	composer analyse

format: ## Pint (fix)
	composer format

checks: ## Pint --test + PHPStan + PHPUnit
	composer checks

smoke: ## Install into a real Laravel app and assert the contract
	php scripts/smoke.php

release: checks ## Tag and push the version from CHANGELOG.md
	php scripts/bootstrap.php --tag=$(TAG) --git --push --yes
	@echo "Now submit https://github.com/$(PACKAGE) on packagist.org/packages/submit"

clean: ## Remove tool caches
	rm -rf vendor .phpunit.cache .phpstan.cache composer.lock
