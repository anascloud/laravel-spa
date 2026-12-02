<?php

declare(strict_types=1);

namespace LaravelSpa\Core\Console;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;

final class InstallCommand extends Command
{
    protected $signature = 'spa:install
                            {--force : Overwrite an existing config/spa.php}
                            {--no-config : Skip publishing the configuration file}';

    protected $description = 'Install Laravel SPA: publish the configuration and print the two-line setup.';

    public function handle(): int
    {
        $this->components->info('Installing Laravel SPA (the SPA experience for Laravel).');

        if (! $this->option('no-config')) {
            $this->callSilently('vendor:publish', array_filter([
                '--tag' => 'spa-config',
                '--force' => (bool) $this->option('force'),
            ]));

            $this->components->task('Publishing config/spa.php', fn (): bool => true);
        }

        $this->components->task('Runtime engine', function (): bool {
            $path = dirname(__DIR__, 2).'/resources/js/spa.js';

            return is_file($path);
        });

        $root = $this->detectRoot();

        $this->newLine();
        $this->components->bulletList([
            'No service provider edits required - package discovery handles it.',
            'No Blade changes required - the runtime is injected before </body>.',
            $root === null
                ? 'Optional: wrap your layout in <div data-spa-root> to persist the shell between visits.'
                : "Detected layout wrapper: {$root}. Use it as spa.root_selector to persist your shell.",
        ]);

        $this->newLine();
        $this->line('  <fg=gray>Verify everything:</> php artisan spa:doctor');
        $this->line('  <fg=gray>Toggle navigation:</> SPA_ENABLED=false');
        $this->newLine();

        $this->components->info('Done. Run your app and click around - no full page reloads.');

        return self::SUCCESS;
    }

    private function detectRoot(): ?string
    {
        $candidates = [
            resource_path('views/layouts/app.blade.php'),
            resource_path('views/layouts/guest.blade.php'),
            resource_path('views/app.blade.php'),
        ];

        foreach ($candidates as $candidate) {
            if (! File::exists($candidate)) {
                continue;
            }

            $contents = (string) File::get($candidate);

            if (preg_match('/<body[^>]*id=["\']([^"\']+)["\']/i', $contents, $matches) === 1) {
                return '#'.$matches[1];
            }

            if (str_contains($contents, 'data-spa-root')) {
                return 'data-spa-root';
            }
        }

        return null;
    }
}
