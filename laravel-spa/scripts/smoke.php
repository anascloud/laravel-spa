<?php

declare(strict_types=1);

/**
 * Laravel SPA — end-to-end smoke test in a real Laravel application.
 *
 * Creates a throwaway Laravel app, installs this package through a Composer path
 * repository, registers two routes, then boots the HTTP kernel and asserts that
 * full pages get the runtime injected and fragment requests return JSON.
 *
 *   php scripts/smoke.php                    # Laravel 12.*
 *   php scripts/smoke.php --laravel=11.*     # pin a framework version
 *   php scripts/smoke.php --keep             # do not delete the app afterwards
 *   php scripts/smoke.php --dir=/tmp/lspa    # reuse a specific directory
 *
 * Requires: composer, git, php 8.1+, network access.
 */

/* -------------------------------------------------------------------------- */
/* Console */
/* -------------------------------------------------------------------------- */

function out(string $message = ''): void
{
    fwrite(STDOUT, $message.PHP_EOL);
}

function ok(string $message): void
{
    out('  '."\033[32m✓\033[0m".' '.$message);
}

function fail(string $message): void
{
    out('  '."\033[31m✗\033[0m".' '.$message);
}

function note(string $message): void
{
    out('  '."\033[90m·\033[0m".' '.$message);
}

function head(string $message): void
{
    out('');
    out("\033[1m".$message."\033[0m");
}

/* -------------------------------------------------------------------------- */
/* Helpers */
/* -------------------------------------------------------------------------- */

/**
 * @return array{0: int, 1: string}
 */
function sh(string $command, ?string $cwd = null, bool $quiet = true): array
{
    $suffix = $quiet ? ' 2>&1' : '';
    $output = [];
    $status = 1;
    $previous = $cwd !== null ? getcwd() : false;

    if ($cwd !== null) {
        chdir($cwd);
    }

    exec($command.$suffix, $output, $status);

    if ($previous !== false) {
        chdir($previous);
    }

    return [$status, implode(PHP_EOL, $output)];
}

function binary(string $name): ?string
{
    $probe = strncasecmp(PHP_OS, 'WIN', 3) === 0 ? 'where '.$name : 'command -v '.$name;
    [$status] = sh($probe);

    return $status === 0 ? $name : null;
}

function rrmdir(string $directory): void
{
    if (! is_dir($directory)) {
        return;
    }

    foreach (scandir($directory) ?: [] as $entry) {
        if ($entry === '.' || $entry === '..') {
            continue;
        }

        $path = $directory.'/'.$entry;

        is_dir($path) && ! is_link($path) ? rrmdir($path) : @unlink($path);
    }

    @rmdir($directory);
}

/* -------------------------------------------------------------------------- */
/* Assertions */
/* -------------------------------------------------------------------------- */

$failures = 0;
$checks = 0;

function check(bool $condition, string $label, string $detail = ''): void
{
    global $failures, $checks;

    $checks++;

    if ($condition) {
        ok($label);

        return;
    }

    $failures++;
    fail($label);

    if ($detail !== '') {
        note('    '.substr(preg_replace('/\s+/', ' ', $detail) ?? $detail, 0, 400));
    }
}

/* -------------------------------------------------------------------------- */
/* Options */
/* -------------------------------------------------------------------------- */

$options = ['laravel' => '12.*', 'keep' => false, 'dir' => null, 'skip-install' => false];

foreach (array_slice($argv, 1) as $argument) {
    if (! str_starts_with($argument, '--')) {
        continue;
    }

    $argument = substr($argument, 2);
    $equals = strpos($argument, '=');
    $key = $equals === false ? $argument : substr($argument, 0, $equals);
    $value = $equals === false ? true : substr($argument, $equals + 1);

    if (array_key_exists($key, $options)) {
        $options[$key] = $value;
    }
}

$packageRoot = str_replace('\\', '/', dirname(__DIR__));
$laravelVersion = (string) $options['laravel'];
$appDir = is_string($options['dir']) && $options['dir'] !== ''
    ? rtrim($options['dir'], '/')
    : sys_get_temp_dir().'/laravel-spa-smoke-'.getmypid();

/** @var array<string, mixed>|null $composer */
$composer = json_decode((string) @file_get_contents($packageRoot.'/composer.json'), true);
$packageName = (string) ($composer['name'] ?? 'vendor/package');

head('Laravel SPA — smoke test');
note('package   '.$packageName.' ('.$packageRoot.')');
note('laravel   '.$laravelVersion);
note('app dir   '.$appDir);

foreach (['composer', 'git', 'php'] as $required) {
    if (binary($required) === null) {
        fail($required.' is required but was not found on PATH.');

        exit(1);
    }
}

if (is_array($composer) && ($options['skip-install'] === false)) {
    head('1/5 · Create a throwaway Laravel application');

    if (is_dir($appDir)) {
        rrmdir($appDir);
    }

    [$status, $output] = sh(
        'composer create-project laravel/laravel '.escapeshellarg($appDir).' '.escapeshellarg($laravelVersion)
            .' --no-interaction --prefer-dist --quiet'
    );

    check($status === 0 && is_file($appDir.'/artisan'), 'laravel/laravel '.$laravelVersion.' created', $output);

    if ($status !== 0) {
        out('');
        out('  Re-run with --laravel=11.* or --laravel=10.* if this version is unavailable.');

        exit(1);
    }

    // Guarantee a usable environment even when create-project scripts were skipped.
    if (! is_file($appDir.'/.env') && is_file($appDir.'/.env.example')) {
        copy($appDir.'/.env.example', $appDir.'/.env');
    }

    sh('php artisan key:generate --no-interaction --ansi', $appDir);
    sh('php artisan config:clear --no-interaction', $appDir);
    note('APP_KEY generated');

    head('2/5 · Install the package from the local path');

    foreach ([
        'composer config repositories.laravel-spa path '.escapeshellarg($packageRoot),
        'composer config minimum-stability dev',
        'composer config prefer-stable true',
        'composer require '.escapeshellarg($packageName.':*').' --no-interaction --quiet',
    ] as $command) {
        [$status, $output] = sh($command, $appDir);
        check($status === 0, $command, $output);

        if ($status !== 0) {
            exit(1);
        }
    }
} else {
    head('1/5 · Reusing existing application');
    check(is_file($appDir.'/artisan'), 'artisan exists in '.$appDir);
}

/* -------------------------------------------------------------------------- */
/* Routes + views */
/* -------------------------------------------------------------------------- */

head('3/5 · Add routes and a Blade layout');

file_put_contents($appDir.'/resources/views/spa-layout.blade.php', <<<'BLADE'
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>{{ $title }} | Smoke</title>
    <meta name="description" content="{{ $title }} page">
    <link rel="stylesheet" href="/css/app.css">
</head>
<body>
    <div data-spa-root id="app">
        <h1>{{ $title }}</h1>
        <a href="/about">About</a>
    </div>
</body>
</html>
BLADE);

// routes/web.php is loaded inside the "web" middleware group on Laravel 10-12,
// so appending a require works on every supported skeleton without touching
// bootstrap/app.php.
file_put_contents($appDir.'/routes/spa-smoke.php', <<<'PHP'
<?php

use Illuminate\Support\Facades\Route;

Route::get('/spa-smoke', fn () => view('spa-layout', ['title' => 'Home']))->name('spa.home');
Route::get('/spa-smoke/about', fn () => view('spa-layout', ['title' => 'About']))->name('spa.about');
Route::get('/spa-smoke/go', fn () => redirect('/spa-smoke/about'))->name('spa.go');
PHP);

$webRoutes = (string) file_get_contents($appDir.'/routes/web.php');

if (! str_contains($webRoutes, 'routes/spa-smoke.php')) {
    file_put_contents(
        $appDir.'/routes/web.php',
        PHP_EOL."require base_path('routes/spa-smoke.php');".PHP_EOL,
        FILE_APPEND
    );
}

check(is_file($appDir.'/routes/spa-smoke.php'), 'smoke routes registered');

/* -------------------------------------------------------------------------- */
/* Boot the kernel */
/* -------------------------------------------------------------------------- */

head('4/5 · Boot the HTTP kernel');

$runner = <<<'PHP'
<?php

use Illuminate\Contracts\Http\Kernel;
use Illuminate\Http\Request;

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Kernel::class);

function probe(Kernel $kernel, string $uri, array $headers = []): array
{
    $request = Request::create($uri, 'GET');

    foreach ($headers as $key => $value) {
        $request->headers->set($key, $value);
    }

    $response = $kernel->handle($request);
    $kernel->terminate($request, $response);

    return [
        'status' => $response->getStatusCode(),
        'type' => (string) $response->headers->get('Content-Type'),
        'handled' => (string) $response->headers->get('X-Laravel-SPA-Handled'),
        'body' => (string) $response->getContent(),
    ];
}

$results = [
    'page' => probe($kernel, '/spa-smoke'),
    'fragment' => probe($kernel, '/spa-smoke/about', ['X-Laravel-SPA' => 'true', 'Accept' => 'text/html']),
    'prefetch' => probe($kernel, '/spa-smoke/about', ['X-Laravel-SPA' => 'true', 'X-Laravel-SPA-Prefetch' => 'true']),
    'redirect' => probe($kernel, '/spa-smoke/go', ['X-Laravel-SPA' => 'true']),
    'redirect_plain' => probe($kernel, '/spa-smoke/go'),
    'runtime' => probe($kernel, '/_spa/runtime.js'),
    'health' => probe($kernel, '/_spa/health'),
];

// Providers boot during the first handled request, so the middleware group can
// only be inspected afterwards.
$router = $app->make('router');
$webGroup = method_exists($router, 'getMiddlewareGroups') ? ($router->getMiddlewareGroups()['web'] ?? []) : [];
$results['middleware'] = in_array(LaravelSpa\Core\Http\Middleware\SpaMiddleware::class, $webGroup, true);

echo json_encode($results);
PHP;

file_put_contents($appDir.'/spa-smoke-runner.php', $runner);
[$status, $output] = sh('php spa-smoke-runner.php', $appDir);

if ($status !== 0) {
    fail('The application could not boot:');
    out(preg_replace('/^/      /m', substr($output, 0, 2000)) ?? $output);

    exit(1);
}

/** @var array<string, array{status: int, type: string, handled: string, body: string}>|null $results */
$results = json_decode($output, true);

if (! is_array($results)) {
    fail('Unexpected runner output: '.substr($output, 0, 400));

    exit(1);
}

head('5/5 · Assert the contract');

$page = $results['page'] ?? ['status' => 0, 'body' => '', 'handled' => ''];
check($page['status'] === 200, 'full page load → 200');
check(str_contains($page['body'], 'window.LaravelSpaConfig='), 'runtime config injected into the page');
check(str_contains($page['body'], '/_spa/runtime.js'), 'runtime script tag injected');
check($results['middleware'] === true, 'SpaMiddleware registered in the web group');
check(($page['handled'] ?? '') === 'injected', 'X-Laravel-SPA-Handled: injected');

$fragment = $results['fragment'] ?? ['status' => 0, 'body' => ''];
$payload = json_decode($fragment['body'], true);
check($fragment['status'] === 200 && is_array($payload), 'fragment request → JSON payload');
check(is_array($payload) && str_contains((string) ($payload['html'] ?? ''), '<h1>About</h1>'), 'fragment contains only the root element');
check(is_array($payload) && ! str_contains((string) ($payload['html'] ?? ''), '<body'), 'fragment excludes the document shell');
check(is_array($payload) && ($payload['title'] ?? null) === 'About | Smoke', 'fragment carries the <title>');
check(is_array($payload) && ($payload['meta'][0]['content'] ?? null) === 'About page', 'fragment carries meta tags');
check(is_array($payload) && ($payload['assets']['styles'][0] ?? null) === '/css/app.css', 'fragment carries stylesheet assets');

$prefetch = $results['prefetch'] ?? ['status' => 0, 'body' => ''];
check($prefetch['status'] === 200, 'prefetch request → 200');

$redirect = $results['redirect'] ?? ['status' => 0, 'body' => ''];
$redirectPayload = json_decode($redirect['body'], true);
check(is_array($redirectPayload) && str_contains((string) ($redirectPayload['redirect'] ?? ''), '/spa-smoke/about'), 'redirect returned as JSON');

$plainRedirect = $results['redirect_plain'] ?? ['status' => 0];
check($plainRedirect['status'] === 302, 'plain redirect still returns 302 (no crash)', 'got '.$plainRedirect['status']);

$runtime = $results['runtime'] ?? ['status' => 0, 'type' => '', 'body' => ''];
check($runtime['status'] === 200 && str_contains($runtime['type'], 'javascript'), '/_spa/runtime.js served as JavaScript');
check(str_contains($runtime['body'], 'window.LaravelSpa'), 'runtime exposes window.LaravelSpa');

$health = $results['health'] ?? ['status' => 0, 'body' => ''];
$healthPayload = json_decode($health['body'], true);
check($health['status'] === 200 && ($healthPayload['ok'] ?? false) === true, '/_spa/health reports ok');

[$doctorStatus, $doctorOutput] = sh('php artisan spa:doctor', $appDir);
check($doctorStatus === 0, 'php artisan spa:doctor exits 0', $doctorOutput);

[$installStatus] = sh('php artisan spa:install --no-config --no-interaction', $appDir);
check($installStatus === 0, 'php artisan spa:install runs', '');

/* -------------------------------------------------------------------------- */
/* Cleanup */
/* -------------------------------------------------------------------------- */

out('');

if ($options['keep']) {
    note('Kept the application at '.$appDir.' — run: cd '.escapeshellarg($appDir).' && php artisan serve');
} else {
    rrmdir($appDir);
    note('Removed '.$appDir);
}

if ($failures > 0) {
    out('');
    fail($failures.' of '.$checks.' assertions failed.');

    exit(1);
}

out('');
ok('All '.$checks.' assertions passed — the package works in a real Laravel '.$laravelVersion.' app.');
out('');

exit(0);
