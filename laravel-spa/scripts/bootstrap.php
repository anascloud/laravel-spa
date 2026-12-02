<?php

declare(strict_types=1);

/**
 * Laravel SPA — dynamic package setup.
 *
 * Zero dependencies (runs on a bare `php` binary, no `composer install` needed).
 * It renames the package, promotes it to the repository root for Packagist,
 * lints and verifies every file, then optionally installs, tests and publishes.
 *
 *   php scripts/bootstrap.php --help
 *
 * Typical first run for github.com/anascloud/laravel-spa:
 *
 *   php laravel-spa/scripts/bootstrap.php \
 *       --vendor=anascloud --package=laravel-spa \
 *       --promote --verify --install --test --git --yes
 */
const BOOTSTRAP_VERSION = '1.0.0';

/* -------------------------------------------------------------------------- */
/* Console helpers */
/* -------------------------------------------------------------------------- */

function out(string $message = ''): void
{
    fwrite(STDOUT, $message.PHP_EOL);
}

function head(string $message): void
{
    out('');
    out("\033[1m".$message."\033[0m");
    out(str_repeat('─', min(64, max(12, mb_strlen($message)))));
}

function ok(string $message): void
{
    out('  '."\033[32m✓\033[0m".' '.$message);
}

function warn(string $message): void
{
    out('  '."\033[33m!\033[0m".' '.$message);
}

function fail(string $message): void
{
    out('  '."\033[31m✗\033[0m".' '.$message);
}

function note(string $message): void
{
    out('  '."\033[90m·\033[0m".' '.$message);
}

/* -------------------------------------------------------------------------- */
/* Arguments */
/* -------------------------------------------------------------------------- */

/**
 * @param  array<int, string>  $argv
 * @return array<string, string|bool>
 */
function parseArgs(array $argv): array
{
    $options = [
        'vendor' => null,
        'package' => null,
        'namespace' => null,
        'remote' => null,
        'tag' => null,
        'site-dir' => 'site',
        'branch' => 'main',
        'promote' => false,
        'verify' => false,
        'install' => false,
        'test' => false,
        'analyse' => false,
        'format' => false,
        'git' => false,
        'push' => false,
        'dry-run' => false,
        'yes' => false,
        'help' => false,
    ];

    foreach (array_slice($argv, 1) as $argument) {
        if (! str_starts_with($argument, '--')) {
            continue;
        }

        $argument = substr($argument, 2);
        $equals = strpos($argument, '=');

        if ($equals === false) {
            $key = $argument;
            $value = true;
        } else {
            $key = substr($argument, 0, $equals);
            $value = substr($argument, $equals + 1);
        }

        if (! array_key_exists($key, $options)) {
            fail('Unknown option: --'.$key);
            out('');
            usage();

            exit(1);
        }

        $options[$key] = $value;
    }

    return $options;
}

function usage(): void
{
    out(<<<'TEXT'
    Laravel SPA — dynamic package setup

    Usage
      php scripts/bootstrap.php [options]

    Identity
      --vendor=SLUG       Composer vendor slug            (default: keep composer.json)
      --package=SLUG      Composer package slug           (default: keep composer.json)
      --namespace=NS      PHP namespace prefix            (default: LaravelSpa\Core)
      --remote=URL        Git remote URL                  (default: derived from vendor/package)
      --tag=VERSION       Tag to create and push          (default: latest CHANGELOG entry)
      --branch=NAME       Branch name                     (default: main)

    Layout
      --promote           Move package files to the repository root (required by Packagist)
      --site-dir=DIR      Where the documentation site goes when promoting (default: site)

    Actions (run in this order)
      --verify            Lint + verify every file of the package   (recommended)
      --install           composer install
      --test              composer test          (PHPUnit)
      --analyse           composer analyse       (PHPStan)
      --format            composer format:test   (Pint)
      --git               git init / add / commit / tag
      --push              git push --tags (implies --git)
      --dry-run           Print every action without touching anything
      --yes               Never ask for confirmation

    Examples
      php scripts/bootstrap.php --verify
      php scripts/bootstrap.php --vendor=anascloud --package=laravel-spa --promote --verify --git --yes
      php scripts/bootstrap.php --install --test --analyse --format
    TEXT);
}

/* -------------------------------------------------------------------------- */
/* Process + filesystem helpers */
/* -------------------------------------------------------------------------- */

/**
 * @return array{0: int, 1: string}
 */
function run(string $command, bool $dryRun, ?string $cwd = null): array
{
    if ($dryRun) {
        note('[dry-run] '.$command);

        return [0, ''];
    }

    $descriptors = [1 => ['pipe', 'w'], 2 => ['pipe', 'w']];
    $process = proc_open($command, $descriptors, $pipes, $cwd);

    if (! is_resource($process)) {
        return [1, 'Unable to start: '.$command];
    }

    $stdout = (string) stream_get_contents($pipes[1]);
    $stderr = (string) stream_get_contents($pipes[2]);
    fclose($pipes[1]);
    fclose($pipes[2]);
    $status = proc_close($process);

    return [$status, $stdout.$stderr];
}

function binary(string $name): ?string
{
    $probe = strncasecmp(PHP_OS, 'WIN', 3) === 0 ? 'where '.$name : 'command -v '.$name;
    $output = [];
    $status = 1;
    @exec($probe.' 2>/dev/null', $output, $status);

    return $status === 0 && isset($output[0]) && $output[0] !== '' ? $output[0] : null;
}

function isIgnorable(string $path): bool
{
    foreach (['/.git', '/vendor', '/node_modules', '/.next', '/.phpunit.cache', '/.phpstan.cache'] as $needle) {
        if (str_contains($path, $needle)) {
            return true;
        }
    }

    return false;
}

/**
 * @return array<int, string>
 */
function files(string $directory, array $extensions = []): array
{
    if (! is_dir($directory)) {
        return [];
    }

    $found = [];
    $iterator = new RecursiveIteratorIterator(
        new RecursiveDirectoryIterator($directory, FilesystemIterator::SKIP_DOTS)
    );

    foreach ($iterator as $file) {
        /** @var SplFileInfo $file */
        $path = str_replace('\\', '/', $file->getPathname());

        if (isIgnorable($path) || ! $file->isFile()) {
            continue;
        }

        if ($extensions !== [] && ! in_array(strtolower($file->getExtension()), $extensions, true)) {
            continue;
        }

        $found[] = $path;
    }

    sort($found);

    return $found;
}

function movePath(string $from, string $to): bool
{
    $target = dirname($to);

    if (! is_dir($target) && ! mkdir($target, 0o755, true) && ! is_dir($target)) {
        return false;
    }

    if (@rename($from, $to)) {
        return true;
    }

    // rename() fails across devices or when the target directory exists.
    if (is_dir($from)) {
        foreach (files($from) as $file) {
            $relative = substr($file, strlen($from));
            $destination = $to.$relative;
            $directory = dirname($destination);

            if (! is_dir($directory) && ! mkdir($directory, 0o755, true) && ! is_dir($directory)) {
                return false;
            }

            if (! copy($file, $destination)) {
                return false;
            }
        }

        return true;
    }

    return copy($from, $to);
}

function formatBytes(int $bytes): string
{
    return $bytes >= 1024 ? round($bytes / 1024, 1).' kB' : $bytes.' B';
}

/* -------------------------------------------------------------------------- */
/* Paths */
/* -------------------------------------------------------------------------- */

function packageRoot(): string
{
    return str_replace('\\', '/', dirname(__DIR__));
}

function repositoryRoot(string $packageRoot): string
{
    $current = $packageRoot;

    while ($current !== '' && $current !== '/' && $current !== dirname($current)) {
        if (is_dir($current.'/.git')) {
            return $current;
        }

        $parent = str_replace('\\', '/', dirname($current));

        if ($parent === $current) {
            break;
        }

        $current = $parent;
    }

    // No .git yet: the repository root is the directory that also holds the site.
    $parent = str_replace('\\', '/', dirname($packageRoot));

    return is_file($parent.'/package.json') || is_dir($parent.'/content') ? $parent : $packageRoot;
}

/* -------------------------------------------------------------------------- */
/* Step 1 — identity */
/* -------------------------------------------------------------------------- */

/**
 * @param  array<string, string|bool>  $options
 * @return array{0: string, 1: int}
 */
function applyIdentity(string $root, array $options, bool $dryRun): array
{
    /** @var array<string, mixed>|null $composer */
    $composer = json_decode((string) @file_get_contents($root.'/composer.json'), true);

    if (! is_array($composer)) {
        fail('composer.json is missing or invalid — cannot continue.');

        return ['error', 1];
    }

    $currentName = (string) ($composer['name'] ?? 'vendor/package');
    [$currentVendor, $currentPackage] = array_pad(explode('/', $currentName, 2), 2, 'package');

    $vendor = is_string($options['vendor']) && $options['vendor'] !== '' ? $options['vendor'] : $currentVendor;
    $package = is_string($options['package']) && $options['package'] !== '' ? $options['package'] : $currentPackage;
    $name = $vendor.'/'.$package;

    $currentNamespace = 'LaravelSpa\\Core';
    $autoload = (array) ($composer['autoload']['psr-4'] ?? []);
    if ($autoload !== []) {
        $currentNamespace = rtrim((string) array_key_first($autoload), '\\');
    }

    $namespace = is_string($options['namespace']) && $options['namespace'] !== ''
        ? rtrim($options['namespace'], '\\')
        : $currentNamespace;

    $replacements = [
        $currentName => $name,
        // Legacy placeholder shipped in the original archive.
        'laravel-spa/core' => $name,
        'github.com/anascloud/laravel-spa' => 'github.com/'.$name,
        $currentNamespace => $namespace,
        str_replace('\\', '\\\\', $currentNamespace) => str_replace('\\', '\\\\', $namespace),
    ];

    // ARRAY_FILTER_USE_BOTH passes ($value, $key) — drop no-op replacements.
    $replacements = array_filter(
        $replacements,
        static fn (string $value, string $key): bool => $key !== $value && $key !== '',
        ARRAY_FILTER_USE_BOTH
    );

    if ($replacements === []) {
        note('Identity already matches '.$name.' — nothing to rewrite.');
    }

    $touched = 0;

    foreach (files($root, ['php', 'json', 'md', 'yml', 'yaml', 'xml', 'dist', 'neon', 'js', 'blade']) as $file) {
        // Never rewrite the setup tooling itself: it contains placeholder strings
        // (usage text, fallbacks) that must survive every run.
        if (str_contains($file, '/scripts/')) {
            continue;
        }

        $contents = (string) file_get_contents($file);
        $updated = str_replace(array_keys($replacements), array_values($replacements), $contents);

        if ($updated !== $contents) {
            $touched++;

            if (! $dryRun) {
                file_put_contents($file, $updated);
            }

            note(($dryRun ? '[dry-run] ' : '').'rewrote '.basename($file));
        }
    }

    // composer.json structural fields.
    $composer['name'] = $name;
    $composer['homepage'] = 'https://github.com/'.$name;
    // Merge so hand-written keys (docs, chat, rss…) survive.
    $composer['support'] = array_merge((array) ($composer['support'] ?? []), [
        'issues' => 'https://github.com/'.$name.'/issues',
        'source' => 'https://github.com/'.$name,
    ]);
    $composer['autoload']['psr-4'] = [$namespace.'\\' => 'src/'];
    $composer['autoload-dev']['psr-4'] = [$namespace.'\\Tests\\' => 'tests/'];
    $composer['extra']['laravel']['providers'] = [$namespace.'\\SpaServiceProvider'];
    $composer['extra']['laravel']['aliases'] = ['Spa' => $namespace.'\\Facades\\Spa'];

    if (! $dryRun) {
        file_put_contents(
            $root.'/composer.json',
            json_encode($composer, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE).PHP_EOL
        );
    }

    ok('Package identity → '.$name.' (namespace '.$namespace.'\\)');
    note($touched.' file(s) rewritten'.($dryRun ? ' [dry-run]' : ''));

    return [$name, 0];
}

/* -------------------------------------------------------------------------- */
/* Step 2 — promote to repository root */
/* -------------------------------------------------------------------------- */

const SITE_ENTRIES = [
    'src', 'content', 'public', 'app', 'pages', 'components',
    'package.json', 'package-lock.json', 'tsconfig.json', 'next.config.ts', 'next.config.js',
    'drizzle.config.json', 'postcss.config.mjs', 'eslint.config.mjs', 'next-env.d.ts', '.env', '.env.local',
];

/**
 * @param  array<string, string|bool>  $options
 */
function promote(string $packageRoot, string $repoRoot, array $options, bool $dryRun): int
{
    if ($packageRoot === $repoRoot) {
        ok('Package already sits at the repository root.');

        return 0;
    }

    $siteDir = is_string($options['site-dir']) && $options['site-dir'] !== '' ? $options['site-dir'] : 'site';
    $git = binary('git') !== null && is_dir($repoRoot.'/.git');

    // 2a. Move the documentation site out of the way first.
    foreach (SITE_ENTRIES as $entry) {
        $source = $repoRoot.'/'.$entry;

        if (! file_exists($source)) {
            continue;
        }

        $destination = $repoRoot.'/'.$siteDir.'/'.$entry;

        if ($dryRun) {
            note('[dry-run] move '.$entry.' → '.$siteDir.'/');

            continue;
        }

        if (! is_dir($repoRoot.'/'.$siteDir)) {
            mkdir($repoRoot.'/'.$siteDir, 0o755, true);
        }

        movePath($source, $destination);
        note('moved '.$entry.' → '.$siteDir.'/');
    }

    // 2b. Move every package entry to the repository root.
    $moved = 0;

    foreach (scandir($packageRoot) ?: [] as $entry) {
        if ($entry === '.' || $entry === '..') {
            continue;
        }

        $source = $packageRoot.'/'.$entry;
        $destination = $repoRoot.'/'.$entry;

        if (file_exists($destination)) {
            // README conflicts: the package README wins, the site one moves.
            if ($entry === 'README.md') {
                if (! $dryRun) {
                    movePath($destination, $repoRoot.'/'.$siteDir.'/README.md');
                }
            } else {
                warn('Skipped '.$entry.' (already exists at repository root).');

                continue;
            }
        }

        $command = $git
            ? 'git mv '.escapeshellarg($source).' '.escapeshellarg($destination)
            : null;

        if ($command !== null && ! $dryRun) {
            [$status] = run($command, false, $repoRoot);

            if ($status !== 0) {
                $command = null; // git mv refused (untracked file) — fall back.
            }
        }

        if ($command === null && ! movePath($source, $destination)) {
            fail('Could not move '.$entry.' to the repository root.');

            return 1;
        }

        $moved++;
        note(($dryRun ? '[dry-run] ' : '').'moved '.$entry.' → ./');
    }

    if (! $dryRun && is_dir($packageRoot) && count(scandir($packageRoot) ?: []) <= 2) {
        @rmdir($packageRoot);
    }

    ok('Promoted '.$moved.' entr(ies) to '.$repoRoot);
    note('composer.json is now at the repository root — Packagist can read it.');

    return 0;
}

/* -------------------------------------------------------------------------- */
/* Step 3 — verify */
/* -------------------------------------------------------------------------- */

/**
 * @return array{0: int, 1: int} failures, checks
 */
function verify(string $root): array
{
    $failures = 0;
    $checks = 0;

    $assert = static function (bool $condition, string $label, string $hint = '') use (&$failures, &$checks): void {
        $checks++;

        if ($condition) {
            ok($label);

            return;
        }

        $failures++;
        fail($label);

        if ($hint !== '') {
            note('    '.$hint);
        }
    };

    // Required files.
    $required = [
        'composer.json', 'README.md', 'LICENSE.md', 'CHANGELOG.md', 'CONTRIBUTING.md',
        'SECURITY.md', 'config/spa.php', 'resources/js/spa.js', 'phpunit.xml.dist',
        'phpstan.neon.dist', 'pint.json', 'src/Spa.php', 'src/SpaServiceProvider.php',
        'src/Http/Middleware/SpaMiddleware.php', 'src/Support/FragmentExtractor.php',
        'src/Support/Fragment.php', 'src/Facades/Spa.php', 'src/Events/FragmentRendered.php',
        'src/Console/InstallCommand.php', 'src/Console/DoctorCommand.php',
        'src/Http/Controllers/RuntimeController.php', 'src/Http/Controllers/HealthController.php',
        'tests/TestCase.php',
    ];

    foreach ($required as $file) {
        $assert(is_file($root.'/'.$file), 'file '.$file, 'Restore it from the release archive.');
    }

    // composer.json validity.
    /** @var array<string, mixed>|null $composer */
    $composer = json_decode((string) @file_get_contents($root.'/composer.json'), true);
    $assert(is_array($composer), 'composer.json parses as JSON');

    if (is_array($composer)) {
        $assert(
            (bool) preg_match('/^[a-z0-9]([_.-]?[a-z0-9]+)*\/[a-z0-9](([_.]|-{1,2})?[a-z0-9]+)*$/', (string) ($composer['name'] ?? '')),
            'composer name is a valid slug: '.(string) ($composer['name'] ?? '(missing)'),
            'Use lowercase vendor/package, e.g. anascloud/laravel-spa.'
        );
        $assert(($composer['license'] ?? null) === 'MIT', 'license is MIT');
        $assert(($composer['type'] ?? null) === 'library', 'type is library');
        $assert(isset($composer['require']['php']), 'php requirement declared');
        $assert(! empty($composer['autoload']['psr-4']), 'PSR-4 autoload declared');
        $assert(! empty($composer['extra']['laravel']['providers']), 'Laravel provider discovery declared');

        $psr4 = (array) ($composer['autoload']['psr-4'] ?? []);
        $prefix = $psr4 === [] ? '' : (string) array_key_first($psr4);
        $base = $psr4 === [] ? 'src/' : rtrim((string) reset($psr4), '/').'/';
        $providers = (array) ($composer['extra']['laravel']['providers'] ?? []);

        foreach ($providers as $provider) {
            $suffix = str_replace('\\', '/', ltrim(substr((string) $provider, strlen(rtrim($prefix, '\\'))), '\\'));
            $assert(is_file($root.'/'.$base.$suffix.'.php'), 'provider class file exists: '.$provider);
        }

        $aliases = (array) ($composer['extra']['laravel']['aliases'] ?? []);

        foreach ($aliases as $alias => $class) {
            $suffix = str_replace('\\', '/', ltrim(substr((string) $class, strlen(rtrim($prefix, '\\'))), '\\'));
            $assert(is_file($root.'/'.$base.$suffix.'.php'), 'alias "'.$alias.'" class file exists: '.$class);
        }
    }

    foreach (['pint.json'] as $jsonFile) {
        $assert(json_decode((string) @file_get_contents($root.'/'.$jsonFile), true) !== null, $jsonFile.' parses as JSON');
    }

    // PHP syntax lint on every file (works without vendor/).
    $lintFailures = [];
    $phpFiles = files($root, ['php']);

    foreach ($phpFiles as $file) {
        [$status, $output] = run('php -l '.escapeshellarg($file), false);

        if ($status !== 0) {
            $lintFailures[] = basename($file).': '.trim($output);
        }
    }

    $assert($lintFailures === [], 'php -l clean across '.count($phpFiles).' PHP file(s)', implode(PHP_EOL.'      ', $lintFailures));

    // Runtime asset sanity.
    $runtime = (string) @file_get_contents($root.'/resources/js/spa.js');
    $assert($runtime !== '', 'runtime asset is not empty');
    $assert(str_contains($runtime, 'LaravelSpaConfig'), 'runtime reads window.LaravelSpaConfig');
    $assert(str_contains($runtime, 'window.LaravelSpa'), 'runtime exposes window.LaravelSpa');
    $assert(str_contains($runtime, 'startViewTransition'), 'runtime supports view transitions');
    $assert(! str_contains($runtime, 'import ') && ! str_contains($runtime, 'require('), 'runtime has no imports (zero build step)');

    // Config sanity.
    $config = (string) @file_get_contents($root.'/config/spa.php');
    foreach (['enabled', 'root_selector', 'exclude', 'prefetch', 'view_transitions', 'scroll', 'progress'] as $key) {
        $assert(str_contains($config, "'".$key."'"), 'config/spa.php defines '.$key);
    }

    // Documentation sanity.
    $readme = (string) @file_get_contents($root.'/README.md');
    $assert(str_contains($readme, 'composer require'), 'README documents installation');
    $assert(str_contains($readme, '## License'), 'README has a license section');

    // Tests present.
    $testFiles = files($root.'/tests', ['php']);
    $assert(count($testFiles) >= 5, 'test suite present ('.count($testFiles).' files)');

    // Size report.
    out('');
    note('package size: '.formatBytes(array_sum(array_map(
        static fn (string $file): int => (int) filesize($file),
        files($root, ['php', 'js', 'json', 'md', 'dist', 'xml', 'neon', 'blade'])
    ))));
    note('runtime: '.formatBytes((int) @filesize($root.'/resources/js/spa.js')).' uncompressed');

    return [$failures, $checks];
}

/* -------------------------------------------------------------------------- */
/* Step 4 — git */
/* -------------------------------------------------------------------------- */

/**
 * @param  array<string, string|bool>  $options
 */
function publishGit(string $root, array $options, bool $dryRun): int
{
    $git = binary('git');

    if ($git === null) {
        fail('git is not installed — skipping repository setup.');

        return 1;
    }

    /** @var array<string, mixed>|null $composer */
    $composer = json_decode((string) @file_get_contents($root.'/composer.json'), true);
    $name = (string) ($composer['name'] ?? 'vendor/package');

    $remote = is_string($options['remote']) && $options['remote'] !== ''
        ? $options['remote']
        : 'https://github.com/'.$name.'.git';
    $branch = is_string($options['branch']) && $options['branch'] !== '' ? $options['branch'] : 'main';
    $tag = is_string($options['tag']) && $options['tag'] !== '' ? $options['tag'] : latestTag($root);

    // Fresh clones and CI containers often have no committer identity. Configure
    // one locally so the commit cannot fail half-way through the publish step.
    [, $identity] = run('git config user.email', false, $root);

    if (trim($identity) === '') {
        $owner = explode('/', $name)[0];
        run('git config user.email '.escapeshellarg($owner.'@users.noreply.github.com'), false, $root);
        run('git config user.name '.escapeshellarg($owner), false, $root);
        warn('No git identity found — set a repository-local one for "'.$owner.'".');
        note('override with: git config user.name "You" && git config user.email you@example.com');
    }

    $steps = [
        is_dir($root.'/.git') ? null : 'git init -b '.escapeshellarg($branch),
        'git add -A',
        'git commit -m '.escapeshellarg('chore: Laravel SPA '.$tag.' package setup').' --allow-empty',
        'git remote remove origin',
        'git remote add origin '.escapeshellarg($remote),
        'git tag -f '.escapeshellarg($tag),
    ];

    if ((bool) $options['push']) {
        $steps[] = 'git push -u origin '.escapeshellarg($branch);
        $steps[] = 'git push --force origin '.escapeshellarg($tag);
    }

    foreach ($steps as $step) {
        if ($step === null) {
            continue;
        }

        [$status, $output] = run($step, $dryRun, $root);

        // "remote remove" fails when no remote exists — that is fine.
        if ($status !== 0 && ! str_contains($step, 'remote remove')) {
            warn($step.' → '.trim(preg_replace('/\s+/', ' ', $output) ?? $output));
        } else {
            ok($step);
        }
    }

    out('');
    note('remote: '.$remote);
    note('tag:    '.$tag);

    return 0;
}

function latestTag(string $root): string
{
    $changelog = (string) @file_get_contents($root.'/CHANGELOG.md');

    if (preg_match('/##\s*\[(\d+\.\d+\.\d+)\]/', $changelog, $matches) === 1) {
        return $matches[1];
    }

    return '1.0.0';
}

/* -------------------------------------------------------------------------- */
/* Main */
/* -------------------------------------------------------------------------- */

/**
 * @param  array<int, string>  $argv
 */
function main(array $argv): int
{
    $options = parseArgs($argv);

    if ($options['help']) {
        usage();

        return 0;
    }

    $packageRoot = packageRoot();
    $repoRoot = repositoryRoot($packageRoot);
    $dryRun = (bool) $options['dry-run'];

    out('');
    out("\033[1mLaravel SPA — dynamic package setup\033[0m  v".BOOTSTRAP_VERSION);
    note('php '.PHP_VERSION.' · package '.$packageRoot);
    note('repository '.$repoRoot);

    if ($dryRun) {
        warn('dry-run: nothing will be written.');
    }

    if (! $options['yes'] && ! $dryRun && ($options['promote'] || $options['git'] || $options['push'])) {
        out('');
        out('  This rewrites files and touches git. Re-run with --yes to skip this prompt.');
        out('  Continue? [y/N] ');
        $answer = strtolower(trim((string) fgets(STDIN)));

        if ($answer !== 'y' && $answer !== 'yes') {
            warn('Aborted.');

            return 1;
        }
    }

    head('1/5 · Identity');
    [$name, $status] = applyIdentity($packageRoot, $options, $dryRun);

    if ($status !== 0) {
        return $status;
    }

    $root = $packageRoot;

    if ($options['promote']) {
        head('2/5 · Promote to repository root');

        if (promote($packageRoot, $repoRoot, $options, $dryRun) !== 0) {
            return 1;
        }

        $root = $repoRoot;
    } else {
        head('2/5 · Promote');
        note('Skipped (use --promote so Packagist finds composer.json at the tag root).');
    }

    head('3/5 · Verify');

    if ($options['verify']) {
        [$failures, $checks] = verify($root);
        out('');

        if ($failures > 0) {
            fail($failures.' of '.$checks.' checks failed.');

            return 1;
        }

        ok('All '.$checks.' checks passed.');
    } else {
        note('Skipped (use --verify to lint and validate every file).');
    }

    head('4/5 · Toolchain');

    $composer = binary('composer');
    $tasks = [
        'install' => 'composer install --prefer-dist --no-interaction',
        'test' => 'composer test',
        'analyse' => 'composer analyse',
        'format' => 'composer format:test',
    ];

    $ran = false;

    foreach ($tasks as $key => $command) {
        if (! $options[$key]) {
            continue;
        }

        $ran = true;

        if ($composer === null) {
            fail('composer is not installed — cannot run: '.$command);

            continue;
        }

        [$status, $output] = run($command, $dryRun, $root);

        if ($status === 0) {
            ok($command);
        } else {
            fail($command.' exited with '.$status);
            out(preg_replace('/^/      /m', trim($output)) ?? '');
        }
    }

    if (! $ran) {
        note('Skipped (use --install --test --analyse --format).');
    }

    head('5/5 · Publish');

    if ($options['git'] || $options['push']) {
        publishGit($root, $options, $dryRun);
    } else {
        note('Skipped (use --git to commit and tag, --push to publish).');
    }

    out('');
    out("\033[1mNext steps\033[0m");
    out('  1. Push the tag:            git push origin '.escapeshellarg(latestTag($root)).' (or re-run with --push)');
    out('  2. Submit to Packagist:     https://packagist.org/packages/submit → https://github.com/'.$name);
    out('  3. Enable the webhook on the package page so future tags are indexed.');
    out('  4. Smoke-test in a real app: php scripts/smoke.php');
    out('');

    return 0;
}

exit(main($argv));
