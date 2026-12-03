<?php

namespace Anascloud\LaravelSpa;

class Spa
{
    public static function tag(): string
    {
        static $version;
        $version ??= substr(md5_file(__DIR__ . '/../resources/js/spa.js'), 0, 8);

        $opts = json_encode([
            'progress'     => (bool) config('spa.progress', true),
            'prefetch'     => (bool) config('spa.prefetch', true),
            'transition'   => (bool) config('spa.transition', true),
            'cleanup'      => (bool) config('spa.cleanup', true),
            'programmatic' => (bool) config('spa.programmatic', true),
            'selfHeal'     => (bool) config('spa.self_heal', true),
            'ignore'       => array_values((array) config('spa.ignore', [])),
        ], JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_SLASHES);

        // Deliberately NOT deferred: it must run before page scripts so it can observe them.
        return '<script id="__spa-script" data-spa-permanent src="' . e(route('spa.asset', [], false)) . '?v=' . $version
            . '" data-spa="' . e($opts) . '"></script>';
    }
}
