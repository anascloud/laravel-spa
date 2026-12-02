# Laravel SPA Engine

A lightweight, framework-agnostic SPA navigation engine for Laravel. It turns a server-rendered Blade app into a
seamless single page application, with no frontend framework, no configuration and no change to how you build pages.

```bash
composer require anisur/laravel-spa-engine
```

No publish step, no layout edits, no config.

## What happens automatically

- **Links and forms** (GET/POST/PUT/PATCH/DELETE, uploads, multiple submit buttons) run through `fetch`;
  the new `<body>` is *morphed* into the live DOM (no content selector needed). Redirects, validation errors,
  `old()` and flash data work as usual. Back/forward and scroll restoration work.
- **`location.href = …`, `location.assign/replace/reload()`, `form.submit()`** are intercepted too (see below).
- **Page scripts are cleaned up**: window/document listeners, timers, `requestAnimationFrame` loops and jQuery
  bindings created by a page's scripts are released when you leave that page. Layout scripts are untouched.
- **Body-level nodes added by libraries** (toast containers, singletons) survive navigation.
  Server-rendered markup is updated; JS-toggled body classes (sidebar-collapse, dark mode) are kept.
- **No opt-outs needed**: files (`.pdf`, `.zip`, …), downloads, JSON, external/`target` links, side-effect GET links
  (logout/delete/…), other routers (Livewire/Turbo/Inertia) and layout/asset changes are detected automatically.
  A page whose scripts throw when swapped in falls back to a normal page load and is remembered for the tab session.
- Hover/mousedown prefetch, 30s cache (cleared after writes), progress bar, View Transitions cross-fade.

## Programmatic navigation

| Browser | How it works |
|---|---|
| Chrome/Edge 102+, Firefox 147+, Safari 26.2+ | Navigation API: every script-initiated navigation is intercepted. Nothing to change in your code. |
| Older browsers | Navigation calls in scripts loaded after the first SPA navigation, and inline `onclick="location=…"` attributes, are rewritten to `Spa.loc`. Already-parsed scripts of the first page and external `.js` files can't be rewritten there; call `Spa.visit(url)`. |

`location.reload()` becomes an in-place SPA refresh. To force a real load: `Spa.bypass(() => location.href = url)`.

## Page init code

```js
document.addEventListener('spa:load', () => { /* first load AND after every navigation */ });
```
`DOMContentLoaded` and `window` `load` handlers in scripts that arrive after a navigation also fire immediately.
Other events: `spa:before-swap`, `spa:navigated`, `spa:json`, `spa:error`.

## Escape hatches (only if you hit an edge case)

| Need | Use |
|---|---|
| A listener/timer must outlive its page | `<script data-spa-persist>` or `Spa.persist(() => …)` |
| Custom teardown (observers, sockets) | `Spa.onCleanup(() => socket.close())` |
| Keep an element across pages | `data-spa-permanent` + `id` |
| Force a body-level node to be removed | `data-spa-transient` |
| Make one page always load normally | `<meta name="spa-visit-control" content="reload">` |
| Skip a link/form | `data-no-spa` |
| Turn a feature off | config: `cleanup`, `programmatic`, `self_heal`, `prefetch`, `transition`, or `SPA_ENABLED=false` |

## Known boundaries

- Cleanup tracks listeners/timers registered synchronously by a script and, through wrapped callbacks, by code
  those listeners/timers run. It does **not** track `window.onresize = fn` style properties, Mutation/Resize/
  Intersection observers, WebSocket/EventSource, or code resumed from `await`/promises. Use `Spa.onCleanup` for those.
- Libraries that lazily install a one-time global listener from inside a page script can lose it on navigation;
  wrap that init in `Spa.persist(...)`.
- Body-level nodes are kept unless they look like transient overlays (backdrops, tooltips, popovers, dropdowns).
- A page that fails self-healing renders once before the fallback to a normal load.

## Tests

`cd tests/js && npm i && npm test` (jsdom + real jQuery).
