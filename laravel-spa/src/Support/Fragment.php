<?php

declare(strict_types=1);

namespace LaravelSpa\Core\Support;

/**
 * An immutable navigation payload returned to the browser runtime.
 */
final class Fragment
{
    /**
     * @param  array<int, array{key: string, content: string}>  $meta
     * @param  array<int, string>  $styles
     * @param  array<int, string>  $scripts
     */
    public function __construct(
        public readonly string $html = '',
        public readonly ?string $title = null,
        public readonly array $meta = [],
        public readonly array $styles = [],
        public readonly array $scripts = [],
        public readonly bool $fallback = false,
    ) {
    }

    public static function fallback(): self
    {
        return new self(fallback: true);
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(string $url): array
    {
        return [
            'url' => $url,
            'html' => $this->fallback ? null : $this->html,
            'title' => $this->title,
            'meta' => $this->meta,
            'assets' => [
                'styles' => $this->styles,
                'scripts' => $this->scripts,
            ],
            'fallback' => $this->fallback,
        ];
    }
}
