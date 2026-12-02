<?php

declare(strict_types=1);

namespace LaravelSpa\Core\Tests\Feature;

use LaravelSpa\Core\Http\Middleware\SpaMiddleware;
use LaravelSpa\Core\SpaServiceProvider;
use Orchestra\Testbench\TestCase as Orchestra;

/**
 * The zero-configuration promise: install the package, do nothing, and
 * navigation must work.
 *
 * These tests deliberately do NOT attach the middleware to any route. They
 * prove that automatic registration puts it in the "web" group and that a
 * plain route inside that group gets the runtime injected and answers fragment
 * requests - the exact path that was broken on Laravel 11/12.
 */
final class AutoRegistrationTest extends Orchestra
{
    protected function setUp(): void
    {
        parent::setUp();

        $this->app['view']->addLocation(__DIR__.'/../Fixtures/views');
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
        $app['config']->set('spa.middleware.auto_register', true);
        $app['config']->set('spa.routes.middleware', []);
        $app['config']->set('spa.root_selector', '[data-spa-root]');
    }

    protected function defineRoutes($router): void
    {
        // A completely ordinary route inside the "web" group.
        $router->middleware('web')->group(function ($router): void {
            $router->get('/auto', fn () => view('page', ['title' => 'Auto']))->name('auto');
            $router->get('/auto/about', fn () => view('page', ['title' => 'About']))->name('auto.about');
        });
    }

    public function test_the_middleware_is_pushed_onto_the_router_web_group(): void
    {
        $this->get('/auto'); // providers boot while handling the first request

        $router = $this->app->make('router');
        $groups = method_exists($router, 'getMiddlewareGroups') ? $router->getMiddlewareGroups() : [];

        $this->assertContains(
            SpaMiddleware::class,
            (array) ($groups['web'] ?? []),
            'SpaMiddleware must be in the router "web" group, otherwise nothing is injected.'
        );
    }

    public function test_the_spa_alias_is_registered(): void
    {
        $this->get('/auto');

        $router = $this->app->make('router');
        $middleware = method_exists($router, 'getMiddleware') ? (array) $router->getMiddleware() : [];

        $this->assertArrayHasKey('spa', $middleware);
    }

    public function test_a_plain_web_route_is_injected_without_any_setup(): void
    {
        $response = $this->get('/auto');

        $response->assertOk();
        $response->assertHeader('X-Laravel-SPA-Handled', 'injected');
        $response->assertSee('window.LaravelSpaConfig=', false);
        $this->assertStringContainsString('runtime.js', (string) $response->getContent());
    }

    public function test_a_plain_web_route_answers_fragment_requests_without_any_setup(): void
    {
        $response = $this->withHeader('X-Laravel-SPA', 'true')->get('/auto/about');

        $response->assertOk();
        $response->assertJsonPath('title', 'About | Laravel SPA');
        $this->assertStringContainsString('<h1>About</h1>', (string) $response->json('html'));
    }
}
