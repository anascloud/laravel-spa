<?php

declare(strict_types=1);

namespace LaravelSpa\Core;

use Illuminate\Contracts\Http\Kernel as HttpKernel;
use Illuminate\Support\Facades\Blade;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;
use LaravelSpa\Core\Console\DoctorCommand;
use LaravelSpa\Core\Console\InstallCommand;
use LaravelSpa\Core\Http\Controllers\HealthController;
use LaravelSpa\Core\Http\Controllers\RuntimeController;
use Throwable;

final class SpaServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->mergeConfigFrom(__DIR__.'/../config/spa.php', 'spa');

        $this->app->singleton(Spa::class, function ($app): Spa {
            /** @var array<string, mixed> $config */
            $config = (array) $app['config']->get('spa', []);

            return new Spa($config);
        });

        $this->app->alias(Spa::class, 'spa');
    }

    public function boot(): void
    {
        $this->registerRoutes();
        $this->registerMiddleware();
        $this->registerDirectives();

        if ($this->app->runningInConsole()) {
            $this->registerPublishing();
            $this->registerCommands();
        }
    }

    private function registerRoutes(): void
    {
        if ($this->app->routesAreCached()) {
            return;
        }

        $prefix = trim((string) $this->app['config']->get('spa.routes.prefix', '_spa'), '/');
        $middleware = (array) $this->app['config']->get('spa.routes.middleware', ['web']);

        Route::group([
            'prefix' => $prefix,
            'middleware' => $middleware,
            'as' => 'spa.',
        ], function (): void {
            Route::get((string) $this->app['config']->get('spa.routes.runtime', 'runtime.js'), RuntimeController::class)
                ->name('runtime');

            Route::get((string) $this->app['config']->get('spa.routes.health', 'health'), HealthController::class)
                ->name('health');
        });
    }

    private function registerMiddleware(): void
    {
        $router = $this->app['router'];
        $class = (string) $this->app['config']->get('spa.middleware.class', Http\Middleware\SpaMiddleware::class);

        if (method_exists($router, 'aliasMiddleware')) {
            $router->aliasMiddleware('spa', $class);
        }

        if (! (bool) $this->app['config']->get('spa.middleware.auto_register', true)) {
            return;
        }

        try {
            if (! $this->app->bound(HttpKernel::class)) {
                return;
            }

            /** @var object $kernel */
            $kernel = $this->app->make(HttpKernel::class);

            if (method_exists($kernel, 'pushMiddlewareToGroup')) {
                $kernel->pushMiddlewareToGroup('web', $class);
            }
        } catch (Throwable) {
            // Registration is best effort; the "spa" alias is always available.
        }
    }

    private function registerDirectives(): void
    {
        Blade::directive('spaRuntime', static fn (): string => "<?php echo app('spa')->runtimeSnippet(); ?>");

        Blade::directive('spaPreserveScroll', static fn (): string => '<?php app("spa")->preserveScroll(); ?>');
    }

    private function registerPublishing(): void
    {
        $this->publishes([
            __DIR__.'/../config/spa.php' => $this->app->configPath('spa.php'),
        ], 'spa-config');

        $this->publishes([
            __DIR__.'/../resources/js/spa.js' => $this->app->publicPath('vendor/laravel-spa/spa.js'),
        ], 'spa-assets');
    }

    private function registerCommands(): void
    {
        $this->commands([
            InstallCommand::class,
            DoctorCommand::class,
        ]);
    }
}
