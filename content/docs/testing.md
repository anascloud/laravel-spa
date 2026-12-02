---
title: Testing the package
section: Reference
summary: The test suite runs on Orchestra Testbench — no Laravel app required.
order: 23
---

# Testing the package

The repository ships a PHPUnit suite on top of Orchestra Testbench, so the package can be
verified without installing it into a Laravel application.

```bash
composer install
composer test        # PHPUnit
composer analyse     # PHPStan level 6
composer format:test # Pint, dry run
```

## What is covered

| Test | Assertion |
| --- | --- |
| Fragment navigation | the root element, `<title>`, meta and stylesheet URLs are extracted |
| Query switch | `?spa=1` behaves like the header |
| Redirects | returned as JSON instead of being followed |
| Non-HTML responses | result in a `reload` payload |
| Excluded paths | keep the original response body |
| Scroll | `preserveScroll` is reported from the facade |
| Prefetch | marked with `Cache-Control: private, max-age=5` |
| Injection | the runtime and config are injected exactly once |
| Disabled state | nothing is injected or transformed |
| Health endpoint | reports the runtime version and root |
| Extractor unit tests | default body root, explicit root, empty markup fallback |

## Writing your own test

Testbench registers your routes and a fixture view:

```php
protected function defineRoutes($router): void
{
    $router->middleware(SpaMiddleware::class)->group(function ($router) {
        $router->get('/', fn () => view('page', ['title' => 'Home']));
    });
}
```

Then assert the JSON contract:

```php
$response = $this->withHeader('X-Laravel-SPA', 'true')->get('/');

$response->assertOk();
$response->assertJsonPath('title', 'Home | Laravel SPA');
$this->assertStringContainsString('<h1>Home</h1>', $response->json('html'));
```

## Testing an application that uses the package

Fragment requests are ordinary requests, so your existing feature tests keep working
unchanged. To assert the SPA path, add the header:

```php
$this->withHeader('X-Laravel-SPA', 'true')
    ->get(route('dashboard'))
    ->assertOk()
    ->assertJsonStructure(['html', 'title', 'meta', 'assets' => ['styles', 'scripts'], 'url']);
```

## Continuous integration

`.github/workflows/tests.yml` runs the suite on PHP 8.1–8.4 against Laravel 10, 11 and 12,
then checks Pint and PHPStan on a single job.
