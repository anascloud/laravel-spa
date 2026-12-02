---
title: Prefetching
section: Guides
summary: Warm the next page while the user is still moving the mouse.
order: 11
---

# Prefetching

Prefetching turns a 40 ms navigation into an instant one. When a pointer hovers a link, or
a link receives keyboard focus or a touch start, the runtime requests the fragment before
the click happens and keeps it in memory.

```php
// config/spa.php
'prefetch' => [
    'enabled' => true,
    'delay' => 40,   // ms after hover before the request starts
    'max' => 30,     // fragments kept in memory
    'ttl' => 30,     // seconds a prefetched fragment stays fresh
],
```

## Keeping side effects out of prefetches

A prefetched request is a real request through your middleware stack, so it is marked:

```
X-Laravel-SPA-Prefetch: true
```

Skip anything that must happen exactly once — view counters, "last seen" timestamps,
analytics events, queue dispatches:

```php
Route::get('/posts/{post}', function (Request $request, Post $post) {
    if (! $request->boolean('spa_prefetch')) {
        $post->increment('views');
        activity()->log("read {$post->title}");
    }

    return view('posts.show', compact('post'));
});
```

Because every prefetch carries the session cookie, authorization and scoping still apply.
A prefetched fragment is only ever shown to the browser that requested it.

## Cache headers

Prefetch responses are marked `Cache-Control: private, max-age=5` so intermediaries never
share them. Regular fragment responses are `no-store`.

## Prefetch from PHP

Sometimes the next page is predictable — a wizard step, an onboarding flow, the next
article. Warm it from the server by rendering a link the runtime will prefetch, or from the
runtime's small public API:

```blade
<a href="{{ route('articles.show', $next) }}" data-spa-prefetch>
    Next article
</a>
```

```js
// Optional: only if you already have a script of your own.
window.LaravelSpa.prefetch('/articles/42');
```

## Disabling prefetching

```php
'prefetch' => ['enabled' => false],
```

Disabling prefetching does not affect navigation. Only the warm-up requests stop.
