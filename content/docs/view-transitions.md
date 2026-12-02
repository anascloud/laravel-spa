---
title: View transitions
section: Guides
summary: Native page transitions, styled with plain CSS. No animation library, no JavaScript.
order: 12
badge: CSS only
---

# View transitions

The package uses the browser's View Transitions API when it is available. The API is the
same one Chromium uses for cross-document navigation, so the result feels native because
it is.

```php
// config/spa.php
'view_transitions' => env('SPA_VIEW_TRANSITIONS', true),
```

Browsers without `document.startViewTransition` simply swap the content with no animation.
There is nothing to feature-detect in your application code and no polyfill is downloaded.

## Styling a transition

Everything happens in CSS:

```css
/* resources/css/app.css */
::view-transition-old(root) {
    animation: 140ms cubic-bezier(0.4, 0, 1, 1) both fade-out;
}

::view-transition-new(root) {
    animation: 180ms cubic-bezier(0, 0, 0.2, 1) both fade-in;
}

@keyframes fade-out {
    to { opacity: 0; }
}

@keyframes fade-in {
    from { opacity: 0; }
}
```

## Elevated elements

Because the old and new roots both exist during the transition, `position: fixed`
elements can jump. Give them their own transition names:

```css
::view-transition-old(site-header),
::view-transition-new(site-header) {
    animation: none;
}

.site-header {
    view-transition-name: site-header;
}
```

## Respecting reduced motion

```css
@media (prefers-reduced-motion: reduce) {
    ::view-transition-group(*),
    ::view-transition-old(*),
    ::view-transition-new(*) {
        animation: none !important;
    }
}
```

## Turning it off

Some dashboards feel better without animation. Either disable it globally through
configuration or remove the meta tag browsers look for:

```php
'view_transitions' => false,
```

The navigation still uses `fetch` and `pushState`; only the animation is skipped.
