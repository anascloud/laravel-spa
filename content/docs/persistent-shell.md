---
title: A persistent shell
section: Guides
summary: Keep navigation, sidebars and audio players mounted between visits with one attribute.
order: 10
---

# A persistent shell

The only rendering decision Laravel SPA makes is *which element to replace*. That element
is called the root.

## The default: the whole body

With no configuration the root is `<body>`, so the entire body is swapped. This is truly
zero-config and still removes the full document round-trip: CSS, fonts and scripts are
never re-downloaded and the browser process is never restarted.

## Add a shell

For a classic application layout, persist the parts that should not blink:

```blade
<body>
    <div data-spa-root>
        <header>…</header>
        <main>{{ $slot }}</main>
        <footer>…</footer>
    </div>
</body>
```

`data-spa-root` wins over any configuration, so a single layout can opt in without a
published config file.

Prefer an ID? Point the configuration at it:

```php
// config/spa.php
'root_selector' => '#app',
```

Supported selector formats:

| Selector | Meaning |
| --- | --- |
| `#app` | the first element with that id |
| `.shell` | the first element with that class |
| `[data-spa-root]` | the first element with that attribute |
| `main` | the first tag of that name |
| `null` | the `<body>` element |

## What belongs outside the root

Anything that should keep its state:

- the navigation bar and its open dropdowns,
- a sidebar scroll position,
- an audio or video player,
- a persistent chat widget,
- the footer.

Everything inside the root is replaced with the new page's markup on every navigation, so
temporary UI state such as an open modal inside the root is intentionally reset.

## Nested roots

The extractor stops at the first matching root. If your layout contains a second
`data-spa-root` deeper in the page it is ignored by the server and shipped inside the
fragment as normal HTML.

## Changing the root per response

Controllers can override the configured selector for a single response:

```php
$request->attributes->set('spa_root', '#reports-table');
```

This is useful for a "load more" style interaction that should only replace a table.

## Missing root on the current page

If the configured selector does not exist in the live DOM (for example a login page
without the app shell), the runtime falls back to `document.body`. Navigation keeps
working; the fallback is invisible to the user.
