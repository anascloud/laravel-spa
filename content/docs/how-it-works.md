---
title: How it works
section: Getting started
summary: Your routes, controllers and Blade views render exactly as before. The package only changes how the response travels.
order: 2
---

# How it works

There is no second rendering engine and no template language to learn. Laravel renders
the page you already know how to build; the package decides how much of that document
needs to travel over the wire.

```
 click on <a href="/reports">
        │
        ▼
 runtime ── fetch('/reports', { 'X-Laravel-SPA': 'true' })
        │
        ▼
 SpaMiddleware ──▶ route ──▶ controller ──▶ Blade ──▶ full HTML
        │
        ▼
 FragmentExtractor (DOMDocument)
        │
        ▼
 { html, title, meta, assets, url, preserveScroll }
        │
        ▼
 innerHTML swap + history.pushState + native view transition
```

## The request

A delegated click listener on `document` checks that the link is internal, not a download,
not a hash-only link and not marked `data-spa-ignore`. When it is safe to intercept, the
runtime issues a `fetch` request with the `X-Laravel-SPA: true` header. Prefetches add
`X-Laravel-SPA-Prefetch: true` and reuse the same code path.

## The server

`SpaMiddleware` passes the request to your application untouched. Authentication,
authorization, validation errors, flashed session data and every other middleware behave
normally. Once a response exists, the middleware checks the request header:

- **no header** — inject the runtime before `</body>` and return the document,
- **header present** — build a fragment and return JSON.

## The extraction

`LaravelSpa\Core\Support\FragmentExtractor` loads the rendered HTML into `DOMDocument` and
reads:

| Field | Source |
| --- | --- |
| `html` | inner HTML of the root element (`[data-spa-root]`, configured selector, or `<body>`) |
| `title` | the `<title>` tag |
| `meta` | every `<meta name>` / `<meta property>` |
| `assets.styles` | `link[rel=stylesheet]` |
| `assets.scripts` | every `script[src]` |
| `preserveScroll` | config, header or `Spa::preserveScroll()` |

If the document cannot be parsed the response sets `fallback: true` and the browser does a
normal full page load. There is no half-rendered state.

## The swap

The runtime replaces the inner HTML of the root element, syncs the title, updates existing
meta tags and appends any stylesheet or script that the new page added. Then
`history.pushState` records the URL, the scroll position is applied, and the
`spa:navigated` event fires.

Native cross-document transitions are used when available — the same API browsers use for
real page loads, so no polyfill ships with the package.

## What still causes a full load

- responses that are not `text/html` (downloads, PDFs, JSON APIs),
- redirects (the runtime follows them client-side, then renders),
- excluded paths,
- cross-origin links, `download`, `rel="external"` and file extensions,
- parse failures and network errors.

Fallbacks are deliberate: correctness beats cleverness.
