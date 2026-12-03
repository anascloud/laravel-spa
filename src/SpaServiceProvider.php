<?php

namespace Anascloud\LaravelSpa;

use Anascloud\LaravelSpa\Http\Middleware\InjectSpa;
use Illuminate\Contracts\Http\Kernel as HttpKernel;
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
        $router = $this->app->make(Router::class);
        $router->pushMiddlewareToGroup('web', InjectSpa::class);

        // Laravel 11/12 apply the application's middleware groups through an
        // afterResolving(HttpKernel) callback that runs after providers boot.
        // It overwrites the group pushed above, so re-apply once the kernel is
        // available - otherwise the runtime is never injected.
        $this->app->afterResolving(HttpKernel::class, function ($kernel) use ($router): void {
            $router->pushMiddlewareToGroup('web', InjectSpa::class);

            if (! is_object($kernel) || ! method_exists($kernel, 'appendMiddlewareToGroup')) {
                return;
            }

            $groups = method_exists($kernel, 'getMiddlewareGroups') ? $kernel->getMiddlewareGroups() : [];

            if (! in_array(InjectSpa::class, (array) ($groups['web'] ?? []), true)) {
                $kernel->appendMiddlewareToGroup('web', InjectSpa::class);
            }
        });

        // Optional manual placement: @spaScripts
        Blade::directive('spaScripts', fn () => '<?php echo \Anascloud\LaravelSpa\Spa::tag(); ?>');
    }
}
