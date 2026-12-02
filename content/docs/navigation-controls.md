---
title: Navigation & scroll controls
section: Guides
summary: Per-link opt-outs, scroll restoration, progress indication and history behaviour.
order: 13
---

# Navigation & scroll controls

Most links should just work. The ones that should not are easy to exclude, and the scroll
behaviour is configurable at three levels.

## Opting a link out

```blade
<a href="{{ route('billing.export') }}" data-spa-ignore>Export CSV</a>
<a href="/documentation" target="_blank">Documentation</a>
<a href="{{ asset('brochure.pdf') }}">Brochure</a>
```

These are skipped automatically:

- other origins and absolute URLs off-site,
- `download` links,
- `target` other than `_self`,
- `rel="external"`,
- hash-only links and links to the current URL,
- common file extensions (`pdf`, `zip`, `csv`, `xlsx`, images, fonts, media),
- **Livewire** links carrying `wire:navigate`.

## Scroll behaviour

| Level | How |
| --- | --- |
| Global | `'scroll' => 'top'` or `'preserve'` in `config/spa.php` |
| Per response | `Spa::preserveScroll()` in a controller |
| Per link | `data-spa-scroll="preserve"` |
| In Blade | `@spaPreserveScroll` |

The default is `top`, which matches a normal page visit. `preserve` is useful for filters,
search refinements and infinite lists where the user expects to stay in place.

```php
use LaravelSpa\Core\Facades\Spa;

public function index(Request $request)
{
    if ($request->filled('filter')) {
        Spa::preserveScroll();
    }

    return view('reports.index', [
        'reports' => Report::filter($request)->paginate(),
    ]);
}
```

## Progress indication

A 2px bar runs along the top of the viewport while a fragment is in flight. It is a plain
div with inline styles, so it needs no CSS file and cannot clash with your styles.

```php
'progress' => [
    'enabled' => true,
    'color' => '#ff2d20',
],
```

While navigating, the runtime also sets:

- `data-spa-loading="true"` on `<html>`,
- `aria-busy="true"` on `<body>`.

That gives you accessible loading states without extra markup:

```css
html[data-spa-loading='true'] main {
    opacity: 0.6;
    transition: opacity 120ms ease;
}
```

## History

Each navigation pushes the destination URL. Redirects are followed and the *final* URL is
recorded. Back and forward buttons re-request the page and render it without a document
reload; scroll restoration is handled by the runtime, with
`history.scrollRestoration = 'manual'`.

## Forms

Forms are intentionally **not** intercepted. A form submission is a state-changing
operation and should keep the browser's native behaviour (including validation UI, file
uploads and redirects). If you want SPA-style form feedback, use your existing pattern —
a redirect back to a view or a Livewire component — and let the link after it navigate.

## Errors

A 4xx/5xx response, a parse failure or a network error triggers a full page load of the
target URL, which renders your normal error page. The runtime never leaves a navigation in
a half-finished state.
