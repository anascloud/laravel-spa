<?php

declare(strict_types=1);

namespace LaravelSpa\Core\Http\Controllers;

use Illuminate\Http\JsonResponse;
use LaravelSpa\Core\Spa;

final class HealthController
{
    public function __invoke(Spa $spa): JsonResponse
    {
        return new JsonResponse([
            'ok' => true,
            'enabled' => $spa->isEnabled(),
            'version' => $spa->version(),
            'runtime' => $spa->runtimeUrl(),
            'root' => $spa->rootSelector() ?? 'body',
        ]);
    }
}
