<?php

declare(strict_types=1);

namespace LaravelSpa\Core\Tests\Feature;

use LaravelSpa\Core\Tests\TestCase;

final class InjectionTest extends TestCase
{
    public function test_the_runtime_is_injected_into_full_page_responses(): void
    {
        $response = $this->get('/');

        $response->assertOk();
        $response->assertHeader('X-Laravel-SPA-Handled', 'injected');
        $response->assertSee('window.LaravelSpaConfig=', false);
        $response->assertSee('/_spa/runtime.js', false);
        $this->assertSame(1, substr_count((string) $response->getContent(), 'window.LaravelSpaConfig='));
        $this->assertStringEndsWith('</html>', trim((string) $response->getContent()));
    }

    public function test_the_injected_config_contains_the_root_selector(): void
    {
        $response = $this->get('/');

        $response->assertSee('"root":"[data-spa-root]"', false);
        $response->assertSee('"viewTransitions":true', false);
    }

    public function test_the_vary_header_includes_the_spa_request_header(): void
    {
        $response = $this->get('/');

        $this->assertStringContainsString('X-Laravel-SPA', (string) $response->headers->get('Vary'));
    }

    public function test_it_does_not_handle_requests_when_disabled(): void
    {
        config()->set('spa.enabled', false);

        $response = $this->withHeader('X-Laravel-SPA', 'true')->get('/');

        $response->assertOk();
        $this->assertNull($response->headers->get('X-Laravel-SPA-Handled'));
        $response->assertSee('<h1>Home</h1>', false);
    }

    public function test_the_health_endpoint_reports_the_runtime(): void
    {
        $this->get('/_spa/health')
            ->assertOk()
            ->assertJsonPath('ok', true)
            ->assertJsonPath('enabled', true)
            ->assertJsonPath('root', '[data-spa-root]');
    }
}
