<?php

// Everything here is OPTIONAL. The package works with no config at all.
return [
    'enabled'      => env('SPA_ENABLED', true),
    'progress'     => true,   // top loading bar
    'prefetch'     => true,   // prefetch on hover / mousedown
    'transition'   => true,   // cross-fade via the View Transitions API when supported
    'cleanup'      => true,   // auto-release listeners/timers/jQuery bindings left by page scripts
    'programmatic' => true,   // intercept location.href / assign / replace / reload / form.submit()
    'self_heal'    => true,   // pages whose scripts throw fall back to normal page loads automatically
    'ignore'       => [],     // extra path prefixes that should always do a normal page load
];
