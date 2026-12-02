<?php

declare(strict_types=1);

namespace LaravelSpa\Core\Tests\Unit;

use LaravelSpa\Core\Support\FragmentExtractor;
use PHPUnit\Framework\TestCase;

final class FragmentExtractorTest extends TestCase
{
    private function html(): string
    {
        return <<<'HTML'
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>Dashboard</title>
    <meta name="description" content="Your dashboard">
    <meta property="og:type" content="website">
    <link rel="stylesheet" href="/css/app.css">
    <link rel="canonical" href="https://example.com/dashboard">
    <script src="/js/app.js" defer></script>
</head>
<body>
    <div data-spa-root>
        <h1>Dashboard</h1>
        <a href="/settings">Settings</a>
    </div>
    <footer>Outside the shell</footer>
</body>
</html>
HTML;
    }

    public function test_it_extracts_the_explicit_root(): void
    {
        $fragment = (new FragmentExtractor('[data-spa-root]'))->extract($this->html());

        $this->assertFalse($fragment->fallback);
        $this->assertStringContainsString('<h1>Dashboard</h1>', $fragment->html);
        $this->assertStringNotContainsString('Outside the shell', $fragment->html);
        $this->assertSame('Dashboard', $fragment->title);
    }

    public function test_it_extracts_the_body_by_default(): void
    {
        $fragment = (new FragmentExtractor())->extract($this->html());

        $this->assertStringContainsString('Outside the shell', $fragment->html);
        $this->assertStringContainsString('<h1>Dashboard</h1>', $fragment->html);
    }

    public function test_it_returns_meta_styles_and_scripts(): void
    {
        $fragment = (new FragmentExtractor('#missing'))->extract($this->html());

        $this->assertSame(
            ['description' => 'Your dashboard', 'og:type' => 'website'],
            array_column($fragment->meta, 'content', 'key')
        );
        $this->assertSame(['/css/app.css'], $fragment->styles);
        $this->assertSame(['/js/app.js'], $fragment->scripts);
    }

    public function test_empty_markup_falls_back_to_a_page_reload(): void
    {
        $fragment = (new FragmentExtractor())->extract('');

        $this->assertTrue($fragment->fallback);
        $this->assertTrue($fragment->toArray('/dashboard')['fallback']);
    }
}
