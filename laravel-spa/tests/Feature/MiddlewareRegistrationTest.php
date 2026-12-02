<?php

declare(strict_types=1);

namespace LaravelSpa\Core\Tests\Feature;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use LaravelSpa\Core\Tests\TestCase;

/**
 * Regression tests for the two bugs that made every click a full page load:
 *
 * 1. The middleware was pushed onto the HTTP kernel, which no longer exposes
 *    pushMiddlewareToGroup() on Laravel 11/12, so it never ran.
 * 2. fragment()/inject() type-hinted Illuminate\Http\Response, so any
 *    JsonResponse or RedirectResponse raised a TypeError (HTTP 500).
 */
final class MiddlewareRegistrationTest extends TestCase
{
    public function test_json_responses_do_not_crash_the_middleware(): void
    {
        $response = $this->withHeader('X-Laravel-SPA', 'true')->get('/json');

        $response->assertOk();
        $response->assertJsonPath('reload', 'http://localhost/json');
    }

    public function test_json_responses_are_left_alone_on_full_page_loads(): void
    {
        $response = $this->get('/json');

        $response->assertOk();
        $this->assertSame(['hello' => 'world'], $response->json());
    }

    public function test_redirects_do_not_crash_the_middleware(): void
    {
        $response = $this->withHeader('X-Laravel-SPA', 'true')->get('/go');

        $response->assertOk();
        $response->assertJsonPath('status', 302);
        $response->assertJsonPath('redirect', 'http://localhost/about');
    }

    public function test_plain_redirects_still_return_302(): void
    {
        $this->get('/go')->assertStatus(302);
    }

    public function test_the_response_type_hints_accept_every_symfony_response(): void
    {
        $spa = $this->app->make(\LaravelSpa\Core\Spa::class);
        $request = \Illuminate\Http\Request::create('/', 'GET');

        $json = new JsonResponse(['a' => 1]);
        $redirect = new RedirectResponse('/about');

        $this->assertInstanceOf(JsonResponse::class, $spa->fragment($request, $json));
        $this->assertInstanceOf(JsonResponse::class, $spa->fragment($request, $redirect));
        $this->assertSame($json, $spa->inject($request, $json));
    }
}
