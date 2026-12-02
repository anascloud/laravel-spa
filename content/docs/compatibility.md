---
title: Compatibility & edge cases
section: Reference
summary: Livewire, Inertia, CSP, Octane, file downloads and everything that opts out.
order: 22
---

# Compatibility & edge cases

Laravel SPA is deliberately boring at the edges: whenever something is unusual, the
browser gets a normal page load.

## Livewire

Livewire manages its own DOM updates and has its own navigation. The default `exclude`
list contains `livewire/*` and the runtime ignores links carrying `wire:navigate`. Both
packages can live in the same application without conflict.

## Inertia

Inertia already behaves like an SPA and returns JSON for `X-Inertia` requests. Exclude the
routes it owns so two navigation engines never fight over history:

```php
'exclude' => [
    'app/*',      // Inertia pages
    'livewire/*',
    // …
],
```

## Downloads and streamed responses

`BinaryFileResponse`, `StreamedResponse`, PDFs, CSVs and any non-HTML content type fall
back to `window.location.assign()` — the browser handles the download natively, cookies
and CSRF included.

## Redirects

The fragment response contains `{ "redirect": "https://app.test/login" }`. The runtime
navigates to that URL through the same fragment pipeline, so a session expiry lands on the
login page with the correct URL and no document reload.

## Error responses

`4xx` and `5xx` documents are not fragments. The runtime performs a full page load, which
renders your normal error page (Ignition, a custom 500 view, a 404 view).

## Content Security Policy

Publish the config, then return the nonce your CSP middleware generated:

```php
// app/Providers/AppServiceProvider.php
public function boot(): void
{
    config(['spa.csp_nonce' => fn () => app('csp-nonce')]);
}
```

The injected `<script>` tags receive `nonce="…"`. If you would rather not have inline
configuration at all, disable automatic injection and render `@spaRuntime` yourself with
whatever nonce mechanism your application already uses.

## Laravel Octane

The engine holds no request state except `Spa::preserveScroll()`, which is reset after each
fragment. Long-running workers are safe.

## Reverse proxies and CDNs

- Fragment responses are `no-store` and vary on `X-Laravel-SPA`.
- The runtime is served `immutable` with a content hash in the query string.
- Response headers (`X-Laravel-SPA-Handled`) make it easy to verify which path a request
  took at the edge.

## Session and CSRF

Fragments are ordinary `web` requests. The session cookie, `XSRF-TOKEN`, flash data and
`@csrf` all continue to work. Forms are not intercepted, so token rotation keeps the
browser's native behaviour.

## Accessibility

- Link clicks are still real links; middle-click, Cmd-click and "open in new tab" work.
- Focus is moved to the new content by the browser's normal document focus rules; the
  runtime marks `<html data-spa-loading>` and `<body aria-busy>` for assistive technology.
- With `prefers-reduced-motion`, disable view transition animations in CSS.

## Browser support

Every browser with `fetch`, `Promise` and `URL` — effectively all browsers released since
2017. View transitions are progressive: nothing breaks when the API is missing.
