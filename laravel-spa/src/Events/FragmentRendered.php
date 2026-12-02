<?php

declare(strict_types=1);

namespace LaravelSpa\Core\Events;

/**
 * Dispatched every time a navigation fragment is built.
 *
 * Useful for logging, analytics or timing instrumentation.
 */
final class FragmentRendered
{
    /**
     * @param  array<string, mixed>  $payload
     */
    public function __construct(
        public readonly string $url,
        public readonly bool $isPrefetch,
        public readonly int $status,
        public readonly float $durationMs,
        public readonly array $payload = [],
    ) {
    }
}
