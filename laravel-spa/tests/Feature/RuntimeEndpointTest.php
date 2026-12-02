<?php

declare(strict_types=1);

namespace LaravelSpa\Core\Tests\Feature;

use LaravelSpa\Core\Spa;
use LaravelSpa\Core\Tests\TestCase;

final class RuntimeEndpointTest extends TestCase
{
    public function test_it_serves_the_runtime_as_javascript(): void
    {
        $response = $this->get('/_spa/runtime.js');

        $response->assertOk();
        $response->assertHeader('Content-Type', 'application/javascript; charset=utf-8');
        $this->assertStringContainsString('LaravelSpaConfig', (string) $response->getContent());
        $this->assertStringContainsString('window.LaravelSpa', (string) $response->getContent());
    }

    public function test_it_sets_an_immutable_cache_header_and_etag(): void
    {
        $response = $this->get('/_spa/runtime.js');

        $this->assertStringContainsString('immutable', (string) $response->headers->get('Cache-Control'));
        $this->assertNotNull($response->headers->get('ETag'));
    }

    public function test_it_returns_304_for_matching_etags(): void
    {
        $etag = (string) $this->get('/_spa/runtime.js')->headers->get('ETag');

        $this->withHeader('If-None-Match', $etag)
            ->get('/_spa/runtime.js')
            ->assertStatus(304);
    }

    public function test_the_runtime_url_is_content_hashed(): void
    {
        $spa = $this->app->make(Spa::class);

        $this->assertStringContainsString('/_spa/runtime.js?v=', $spa->runtimeUrl());
        $this->assertSame($spa->version(), $spa->version());
    }
}
