<?php

declare(strict_types=1);

namespace LaravelSpa\Core;

use Illuminate\Contracts\Http\Kernel as HttpKernel;
use Illuminate\Routing\Router;
use Illuminate\Support\Facades\Blade;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;
use LaravelSpa\Core\Console\DebugCommand;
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
        // Registered on every request, even when routes are cached. If the cached
        // route collection replaces ours, Spa::runtimeSnippet() detects the missing
        // route and serves the runtime from a published asset or inline instead.
        try {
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
        } catch (Throwable) {
            // A cached or sealed route collection must never break the application.
        }
    }

    /**
     * Attach the middleware to the "web" group.
     *
     * The router owns the middleware groups that routes are compiled against, and
     * the HTTP kernel syncs its groups onto the router when it is constructed -
     * which happens before service providers boot. Pushing onto the kernel alone
     * therefore does nothing on Laravel 11/12 (the method no longer exists there),
     * so the router is the authoritative target.
     */
    private function registerMiddleware(): void
    {
        /** @var Router $router */
        $router = $this->app['router'];
        $class = (string) $this->app['config']->get('spa.middleware.class', Http\Middleware\SpaMiddleware::class);

        $router->aliasMiddleware('spa', $class);

        if (! (bool) $this->app['config']->get('spa.middleware.auto_register', true)) {
            return;
        }

        $this->pushToWebGroup($router, $class);

        // Re-apply once every provider has booted, in case a cached route
        // collection or a kernel re-sync replaced the router's groups.
        $this->app->booted(function () use ($router, $class): void {
            $this->pushToWebGroup($router, $class);
        });
    }

    private function pushToWebGroup(Router $router, string $class): void
    {
        try {
            $groups = method_exists($router, 'getMiddlewareGroups') ? $router->getMiddlewareGroups() : [];

            if (in_array($class, (array) ($groups['web'] ?? []), true)) {
                return;
            }

            if (method_exists($router, 'pushMiddlewareToGroup')) {
                $router->pushMiddlewareToGroup('web', $class);
            }

            // Laravel 10 and earlier also accept kernel level registration.
            if ($this->app->bound(HttpKernel::class)) {
                $kernel = $this->app->make(HttpKernel::class);

                if (is_object($kernel) && method_exists($kernel, 'pushMiddlewareToGroup')) {
                    $kernel->pushMiddlewareToGroup('web', $class);
                }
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
            DebugCommand::class,
        ]);
    }
}
