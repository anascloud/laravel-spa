<?php

declare(strict_types=1);

namespace LaravelSpa\Core\Tests\Feature;

use LaravelSpa\Core\Tests\TestCase;

final class FragmentNavigationTest extends TestCase
{
    public function test_it_returns_the_root_fragment_for_spa_requests(): void
    {
        $response = $this->withHeader('X-Laravel-SPA', 'true')->get('/');

        $response->assertOk();
        $response->assertHeader('X-Laravel-SPA-Handled', 'fragment');
        $response->assertJsonPath('title', 'Home | Laravel SPA');
        $response->assertJsonPath('url', 'http://localhost');
        $response->assertJsonPath('meta.0.key', 'description');
        $response->assertJsonPath('meta.0.content', 'Home page');
        $response->assertJsonPath('assets.styles.0', '/css/app.css');

        $html = (string) $response->json('html');

        $this->assertStringContainsString('<h1>Home</h1>', $html);
        $this->assertStringNotContainsString('<html', $html);
        $this->assertStringNotContainsString('<body', $html);
    }

    public function test_it_accepts_the_query_string_switch(): void
    {
        $this->get('/about?spa=1')
            ->assertOk()
            ->assertJsonPath('title', 'About | Laravel SPA');
    }

    public function test_it_returns_redirects_as_json_instead_of_following_them(): void
    {
        $this->withHeader('X-Laravel-SPA', 'true')
            ->get('/go')
            ->assertOk()
            ->assertJsonPath('status', 302)
            ->assertJsonPath('redirect', 'http://localhost/about');
    }

    public function test_non_html_responses_ask_the_browser_to_reload(): void
    {
        $this->withHeader('X-Laravel-SPA', 'true')
            ->get('/stream')
            ->assertOk()
            ->assertJsonPath('reload', 'http://localhost/stream');
    }

    public function test_excluded_paths_are_served_normally(): void
    {
        $response = $this->withHeader('X-Laravel-SPA', 'true')->get('/excluded/report.pdf');

        $response->assertOk();
        $this->assertSame('not html', $response->getContent());
    }

    public function test_scroll_behaviour_can_be_preserved_per_response(): void
    {
        $this->withHeader('X-Laravel-SPA', 'true')
            ->get('/preserve')
            ->assertOk()
            ->assertJsonPath('preserveScroll', true);
    }

    public function test_prefetch_requests_are_marked_and_cacheable(): void
    {
        $response = $this->withHeaders([
            'X-Laravel-SPA' => 'true',
            'X-Laravel-SPA-Prefetch' => 'true',
        ])->get('/about');

        $response->assertOk();

        $cacheControl = (string) $response->headers->get('Cache-Control');

        // Symfony normalises the directive order, so assert on both directives.
        $this->assertStringContainsString('max-age=5', $cacheControl);
        $this->assertStringContainsString('private', $cacheControl);
    }
}
