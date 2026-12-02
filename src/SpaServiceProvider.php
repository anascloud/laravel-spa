<?php

namespace Anisur\LaravelSpa;

use Anisur\LaravelSpa\Http\Middleware\InjectSpa;
use Illuminate\Routing\Router;
use Illuminate\Support\Facades\Blade;
use Illuminate\Support\ServiceProvider;

class SpaServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->mergeConfigFrom(__DIR__ . '/../config/spa.php', 'spa');
    }

    public function boot(): void
    {
        $this->publishes([__DIR__ . '/../config/spa.php' => config_path('spa.php')], 'spa-config');

        if (! config('spa.enabled')) {
            return;
        }

        $this->loadRoutesFrom(__DIR__ . '/../routes/spa.php');

        // Zero config: install itself into every "web" response.
        $this->app->make(Router::class)->pushMiddlewareToGroup('web', InjectSpa::class);

        // Optional manual placement: @spaScripts
        Blade::directive('spaScripts', fn () => '<?php echo \Anisur\LaravelSpa\Spa::tag(); ?>');
    }
}
