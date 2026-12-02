<?php

declare(strict_types=1);

namespace LaravelSpa\Core\Tests;

use Illuminate\Routing\Router;
use LaravelSpa\Core\Facades\Spa;
use LaravelSpa\Core\Http\Middleware\SpaMiddleware;
use LaravelSpa\Core\SpaServiceProvider;
use Orchestra\Testbench\TestCase as Orchestra;

abstract class TestCase extends Orchestra
{
    protected function setUp(): void
    {
        parent::setUp();

        $this->app['view']->addLocation(__DIR__.'/Fixtures/views');
    }

    /**
     * @return array<int, class-string>
     */
    protected function getPackageProviders($app): array
    {
        return [SpaServiceProvider::class];
    }

    protected function defineEnvironment($app): void
    {
        $app['config']->set('spa.enabled', true);
        $app['config']->set('spa.middleware.auto_register', false);
        $app['config']->set('spa.root_selector', '[data-spa-root]');
        $app['config']->set('spa.exclude', ['excluded/*', '*.pdf']);
        $app['config']->set('spa.routes.middleware', []);
        $app['config']->set('spa.prefetch.enabled', true);
    }

    /**
     * @param  Router  $router
     */
    protected function defineRoutes($router): void
    {
        $router->group(['middleware' => SpaMiddleware::class], function (Router $router): void {
            $router->get('/', fn () => view('page', ['title' => 'Home']))->name('home');
            $router->get('/about', fn () => view('page', ['title' => 'About']))->name('about');
            $router->get('/go', fn () => redirect('/about'))->name('go');
            $router->get('/stream', fn () => response()->json(['hello' => 'world']))->name('stream');
            $router->get('/json', fn () => response()->json(['hello' => 'world']))->name('json');
            $router->get('/preserve', function () {
                Spa::preserveScroll();

                return view('page', ['title' => 'Preserved']);
            })->name('preserve');
            $router->get('/excluded/report.pdf', fn () => response('not html'))->name('excluded');
        });
    }
}
