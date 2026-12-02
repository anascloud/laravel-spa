<?php

declare(strict_types=1);

namespace LaravelSpa\Core\Support;

use DOMDocument;
use DOMElement;
use DOMNode;
use DOMXPath;
use Throwable;

/**
 * Extracts the swappable part of a rendered Blade page.
 *
 * No Blade directives, no view changes, no compiled templates - the package
 * simply reads the HTML Laravel already produced.
 */
final class FragmentExtractor
{
    public function __construct(
        private readonly ?string $rootSelector = null,
    ) {
    }

    public function extract(string $html): Fragment
    {
        $document = $this->loadDocument($html);

        if (! $document instanceof DOMDocument) {
            return Fragment::fallback();
        }

        $root = $this->findRoot($document);

        if (! $root instanceof DOMElement) {
            return Fragment::fallback();
        }

        return new Fragment(
            html: $this->innerHtml($document, $root),
            title: $this->title($document),
            meta: $this->meta($document),
            styles: $this->styles($document),
            scripts: $this->scripts($document),
        );
    }

    private function loadDocument(string $html): ?DOMDocument
    {
        if (trim($html) === '') {
            return null;
        }

        $document = new DOMDocument('1.0', 'UTF-8');
        $previous = libxml_use_internal_errors(true);

        try {
            $loaded = $document->loadHTML(
                '<?xml encoding="UTF-8">'.$html,
                LIBXML_NOWARNING | LIBXML_NOERROR | LIBXML_COMPACT
            );
        } catch (Throwable) {
            $loaded = false;
        } finally {
            libxml_clear_errors();
            libxml_use_internal_errors($previous);
        }

        return $loaded ? $document : null;
    }

    private function findRoot(DOMDocument $document): ?DOMElement
    {
        $selector = $this->rootSelector;

        if ($selector === null) {
            return $document->getElementsByTagName('body')->item(0);
        }

        $body = $document->getElementsByTagName('body')->item(0);

        // data-spa-root always wins so a single Blade layout can override the
        // configuration without publishing a config file.
        $explicit = $document->getElementsByTagName('*');
        foreach ($explicit as $element) {
            if ($element instanceof DOMElement && $element->hasAttribute('data-spa-root')) {
                return $element;
            }
        }

        $xpath = new DOMXPath($document);

        if (str_starts_with($selector, '#')) {
            $query = sprintf('//*[@id="%s"]', substr($selector, 1));

            return $this->firstElement($xpath->query($query)) ?? $body;
        }

        if (str_starts_with($selector, '.')) {
            $query = sprintf(
                '//*[contains(concat(" ", normalize-space(@class), " "), " %s ")]',
                substr($selector, 1)
            );

            return $this->firstElement($xpath->query($query)) ?? $body;
        }

        if (str_starts_with($selector, '[')) {
            $attribute = trim($selector, '[]');
            $attribute = explode('=', $attribute)[0];

            foreach ($explicit as $element) {
                if ($element instanceof DOMElement && $element->hasAttribute(trim($attribute, '"\''))) {
                    return $element;
                }
            }

            return $body;
        }

        return $document->getElementsByTagName($selector)->item(0) ?? $body;
    }

    private function firstElement(mixed $nodes): ?DOMElement
    {
        if (! is_object($nodes) || ! method_exists($nodes, 'item')) {
            return null;
        }

        $node = $nodes->item(0);

        return $node instanceof DOMElement ? $node : null;
    }

    private function innerHtml(DOMDocument $document, DOMNode $node): string
    {
        $html = '';

        foreach ($node->childNodes as $child) {
            $chunk = $document->saveHTML($child);
            $html .= is_string($chunk) ? $chunk : '';
        }

        return trim($html);
    }

    private function title(DOMDocument $document): ?string
    {
        $titles = $document->getElementsByTagName('title');
        $title = $titles->item(0)?->textContent;

        return is_string($title) ? trim($title) : null;
    }

    /**
     * @return array<int, array{key: string, content: string}>
     */
    private function meta(DOMDocument $document): array
    {
        $meta = [];

        foreach ($document->getElementsByTagName('meta') as $element) {
            if (! $element instanceof DOMElement) {
                continue;
            }

            $key = $element->getAttribute('name') ?: $element->getAttribute('property');
            $content = $element->getAttribute('content');

            if ($key === '' || $content === '' || $element->hasAttribute('charset')) {
                continue;
            }

            $meta[] = ['key' => $key, 'content' => $content];
        }

        return $meta;
    }

    /**
     * @return array<int, string>
     */
    private function styles(DOMDocument $document): array
    {
        $styles = [];

        foreach ($document->getElementsByTagName('link') as $element) {
            if (! $element instanceof DOMElement) {
                continue;
            }

            $rel = strtolower($element->getAttribute('rel'));
            $href = $element->getAttribute('href');

            if ($rel === 'stylesheet' && $href !== '') {
                $styles[] = $href;
            }
        }

        return array_values(array_unique($styles));
    }

    /**
     * @return array<int, string>
     */
    private function scripts(DOMDocument $document): array
    {
        $scripts = [];

        foreach ($document->getElementsByTagName('script') as $element) {
            if (! $element instanceof DOMElement) {
                continue;
            }

            $src = $element->getAttribute('src');

            if ($src !== '') {
                $scripts[] = $src;
            }
        }

        return array_values(array_unique($scripts));
    }
}
