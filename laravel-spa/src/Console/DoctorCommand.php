<?php

declare(strict_types=1);

namespace LaravelSpa\Core\Console;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Route;
use LaravelSpa\Core\Spa;
use Throwable;

final class DoctorCommand extends Command
{
    protected $signature = 'spa:doctor';

    protected $description = 'Check that the SPA runtime, routes and middleware are wired correctly.';

    public function handle(Spa $spa): int
    {
        $this->components->info('Laravel SPA health check');

        $checks = [
            ['Package enabled', $spa->isEnabled(), 'Set SPA_ENABLED=true in .env'],
            ['Runtime asset readable', is_readable($spa->runtimePath()), 'Reinstall with composer require laravel-spa/core'],
            ['Runtime route registered', $this->hasRoute('spa.runtime'), 'Clear the route cache: php artisan route:clear'],
            ['Health route registered', $this->hasRoute('spa.health'), 'Clear the route cache: php artisan route:clear'],
            ['Root selector', $spa->rootSelector() !== null, 'Optional. Defaults to <body>, use [data-spa-root] for a persistent shell.'],
            ['View transitions', (bool) $spa->option('view_transitions', true), 'Optional. Disable to skip the native View Transitions API.'],
            ['Prefetching', (bool) $spa->option('prefetch.enabled', true), 'Optional. Hovering a link warms the fragment.'],
            ['Fragment cache', (bool) $spa->option('cache.enabled', false), 'Optional. Off by default because pages are user specific.'],
        ];

        $failed = 0;

        foreach ($checks as [$label, $ok, $hint]) {
            if ($ok) {
                $this->components->twoColumnDetail($label, '<fg=green>OK</>');

                continue;
            }

            // Optional features are reported but never fail the command.
            $optional = str_starts_with($hint, 'Optional');

            if (! $optional) {
                $failed++;
            }

            $this->components->twoColumnDetail(
                $label,
                $optional ? '<fg=yellow>OFF</>' : '<fg=red>FAIL</>'
            );

            if (! $optional) {
                $this->line('      <fg=gray>'.$hint.'</>');
            }
        }

        $this->newLine();
        $this->line('  Runtime URL: <fg=cyan>'.$spa->runtimeUrl().'</>');
        $this->line('  Root element: <fg=cyan>'.($spa->rootSelector() ?? '<body>').'</>');

        if ($failed > 0) {
            $this->newLine();
            $this->components->error($failed.' check(s) failed.');

            return self::FAILURE;
        }

        $this->newLine();
        $this->components->info('Everything is wired. Navigate your app and watch the network tab.');

        return self::SUCCESS;
    }

    private function hasRoute(string $name): bool
    {
        try {
            return Route::has($name);
        } catch (Throwable) {
            return false;
        }
    }
}
