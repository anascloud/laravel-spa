---
title: Quickstart
section: Getting started
summary: From a fresh Laravel app to an app-like navigation in four small steps.
order: 3
badge: 5 min
---

# Quickstart

## 1. Install

```bash
composer require anascloud/laravel-spa
```

Nothing else is required. If you already have the package, confirm the wiring:

```bash
php artisan spa:doctor
```

## 2. Mark your shell (optional, recommended)

Swapping the whole `<body>` works out of the box, but a persistent shell removes flicker
from navigation bars and sidebars. Add one attribute to your layout:

```blade
{{-- resources/views/layouts/app.blade.php --}}
<body class="antialiased">
    <div data-spa-root>
        @include('layouts.navigation')

        <main>
            {{ $slot }}
        </main>

        @include('layouts.footer')
    </div>

    @vite(['resources/js/app.js'])
</body>
```

The shell stays mounted. Only the contents of `[data-spa-root]` are replaced.

## 3. Create a page, as usual

```php
// routes/web.php
use App\Http\Controllers\ReportController;

Route::get('/reports', [ReportController::class, 'index'])->name('reports.index');
Route::get('/reports/{report}', [ReportController::class, 'show'])->name('reports.show');
```

```php
// app/Http/Controllers/ReportController.php
public function index()
{
    return view('reports.index', [
        'reports' => Report::latest()->paginate(20),
    ]);
}
```

There is no client-side router to register and no JSON API to design. The Blade view for
`reports.index` is the payload.

## 4. Navigate

```blade
<a href="{{ route('reports.show', $report) }}">
    {{ $report->name }}
</a>
```

Click the link. The page updates without a document load, and the URL, back button,
scroll position and browser history all behave exactly as users expect.

## Verify the behaviour

| Check | Expected |
| --- | --- |
| DevTools → Network → XHR | one request with `X-Laravel-SPA: true` per navigation |
| Response body | JSON with `html`, `title`, `meta`, `assets` |
| Browser history | back and forward restore the previous page instantly |
| Hard refresh on a deep link | the full Blade page renders |
| Forced error (500) | the browser falls back to a full page load |

## What you did not have to do

- install Node, Vite or a UI framework,
- create API resources, serializers or client-side routes,
- duplicate validation rules,
- change a controller, route, policy or Blade component,
- register a service provider, middleware or asset.
