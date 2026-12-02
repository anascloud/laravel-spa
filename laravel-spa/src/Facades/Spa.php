<?php

declare(strict_types=1);

namespace LaravelSpa\Core\Facades;

use Illuminate\Support\Facades\Facade;

/**
 * @method static \LaravelSpa\Core\Spa preserveScroll(bool $preserve = true)
 * @method static bool shouldPreserveScroll()
 * @method static string runtimeUrl()
 * @method static string version()
 * @method static array<string, mixed> javascriptConfig()
 * @method static mixed option(string $key, mixed $default = null)
 * @method static bool isEnabled()
 *
 * @see \LaravelSpa\Core\Spa
 */
final class Spa extends Facade
{
    protected static function getFacadeAccessor(): string
    {
        return 'spa';
    }
}
