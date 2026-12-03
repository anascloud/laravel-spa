<?php

namespace Anascloud\LaravelSpa\Http\Controllers;

class SpaAssetController
{
    public function __invoke()
    {
        return response(file_get_contents(__DIR__ . '/../../../resources/js/spa.js'), 200, [
            'Content-Type'  => 'application/javascript; charset=utf-8',
            'Cache-Control' => 'public, max-age=31536000, immutable',
        ]);
    }
}
