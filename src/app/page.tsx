import Link from "next/link";
import { CodePanel, InstallCommand } from "@/components/code-panel";
import { HeroVisual } from "@/components/hero-visual";
import { Newsletter } from "@/components/newsletter";
import { countSubscribers, groupBySection, listDocs } from "@/db/queries";
import { comparison, fallbacks, features, site, stats } from "@/lib/site";

export const dynamic = "force-dynamic";

const bladeSnippet = `{{-- resources/views/layouts/app.blade.php --}}
<body>
    <div data-spa-root>
        @include('layouts.navigation')
        <main>{{ $slot }}</main>
    </div>
</body>`;

const phpSnippet = `// routes/web.php - unchanged
Route::get('/reports', [ReportController::class, 'index']);

// app/Http/Controllers/ReportController.php
public function index(Request $request)
{
    if ($request->boolean('spa_prefetch')) {
        // no view counter on hover-prefetch
    }

    return view('reports.index', [
        'reports' => Report::latest()->paginate(20),
    ]);
}`;

const jsonSnippet = `{
  "url": "https://app.test/reports",
  "html": "<section class=\\"reports\\">…</section>",
  "title": "Reports · Acme",
  "meta": [{ "key": "description", "content": "All reports" }],
  "assets": { "styles": ["/css/app.css"], "scripts": [] },
  "preserveScroll": false,
  "status": 200
}`;

const tree = `laravel-spa/
├── .github/workflows/tests.yml    PHP 8.1–8.4 × Laravel 10–12
├── config/spa.php                 every option documented
├── resources/js/spa.js            15 kB readable runtime, zero deps
├── src/
│   ├── Spa.php                    config, injection, payloads
│   ├── SpaServiceProvider.php     discovery, routes, middleware
│   ├── Http/Middleware/SpaMiddleware.php
│   ├── Http/Controllers/RuntimeController.php
│   ├── Support/FragmentExtractor.php
│   ├── Support/Fragment.php
│   ├── Console/InstallCommand.php
│   ├── Console/DoctorCommand.php
│   ├── Events/FragmentRendered.php
│   └── Facades/Spa.php
├── tests/                         PHPUnit + Orchestra Testbench
├── composer.json                  packagist ready
├── README.md  CHANGELOG.md  LICENSE.md
└── phpstan.neon.dist  phpunit.xml.dist  pint.json`;

function Check({ value }: { value: boolean | string }) {
  if (value === true) return <span className="text-mint">●</span>;
  if (value === false) return <span className="text-line-2">—</span>;
  return <span className="font-mono text-[11px] text-muted">{value}</span>;
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ subscribed?: string }>;
}) {
  const [docs, subscribers, params] = await Promise.all([
    listDocs(),
    countSubscribers(),
    searchParams,
  ]);

  const groups = groupBySection(docs);
  const status =
    params.subscribed === "ok"
      ? "ok"
      : params.subscribed === "duplicate"
        ? "duplicate"
        : params.subscribed === "invalid"
          ? "invalid"
          : null;

  return (
    <>
      {/* ---------------------------------------------------------------- Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 grid-veil opacity-60" />
        <div className="relative mx-auto max-w-7xl px-5 pb-16 pt-14 lg:px-8 lg:pb-24 lg:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-line bg-panel/70 py-1 pl-1.5 pr-3">
                <span className="rounded-full bg-ember/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ember">
                  New
                </span>
                <span className="font-mono text-[11px] text-muted">
                  v{site.version} · zero configuration · MIT
                </span>
              </div>

              <h1 className="mt-6 text-[clamp(2.6rem,5.4vw,4.4rem)] font-semibold leading-[0.98] tracking-[-0.04em] text-cream">
                The SPA experience
                <br />
                <span className="font-serif italic tracking-[-0.02em] text-ember">
                  for Laravel.
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-muted sm:text-base">
                A lightweight navigation engine that turns server-rendered Blade apps into
                app-like single page applications. Keep your routes, controllers, views and
                deployment pipeline. No React, no Vue, no Node build step — and not a single
                line of JavaScript to write.
              </p>

              <div className="mt-7 max-w-xl">
                <InstallCommand command={site.command} />
                <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-[11px] text-dim">
                  <span className="rounded-md border border-line bg-panel/50 px-2 py-1">
                    PHP 8.1+
                  </span>
                  <span className="rounded-md border border-line bg-panel/50 px-2 py-1">
                    Laravel 10 · 11 · 12
                  </span>
                  <span className="rounded-md border border-line bg-panel/50 px-2 py-1">
                    1 middleware
                  </span>
                  <span className="rounded-md border border-line bg-panel/50 px-2 py-1">
                    0 npm packages
                  </span>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/docs/installation"
                  className="inline-flex items-center gap-2 rounded-lg bg-cream px-4 py-2.5 text-[13px] font-semibold text-ink transition-colors hover:bg-white"
                >
                  Read the docs
                  <span aria-hidden="true">→</span>
                </Link>
                <Link
                  href="/docs/how-it-works"
                  className="inline-flex items-center gap-2 rounded-lg border border-line bg-panel/60 px-4 py-2.5 text-[13px] font-medium text-cream transition-colors hover:border-line-2"
                >
                  See how it works
                </Link>
                <a
                  href={site.repo}
                  className="inline-flex items-center gap-1.5 px-1 py-2.5 font-mono text-[12px] text-dim transition-colors hover:text-cream"
                >
                  anascloud/laravel-spa <span aria-hidden="true">↗</span>
                </a>
              </div>
            </div>

            <HeroVisual />
          </div>

          {/* stats */}
          <div className="mt-16 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label} className="bg-ink-2/80 px-5 py-5">
                <p className="font-mono text-2xl font-semibold tracking-tight text-cream">
                  {stat.value}
                </p>
                <p className="mt-1 text-[11.5px] leading-snug text-dim">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ Compare */}
      <section className="border-t border-line/70 bg-ink-2/40">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:px-8 lg:py-24">
          <div>
            <p className="mono-label">The trade-off that is not a trade-off</p>
            <h2 className="mt-3 text-balance text-3xl font-semibold tracking-[-0.03em] text-cream sm:text-4xl">
              A framework exchange is not required for fast navigation.
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted">
              You do not need a component framework, an API layer and a second routing
              configuration to stop reloading the whole document. You need one middleware
              that respects the HTML Laravel already renders.
            </p>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted">
              Laravel SPA keeps the browser alive between visits and swaps only the root
              element. Everything else — authentication, sessions, CSRF, policies, Blade
              components — is untouched.
            </p>
            <Link
              href="/docs/how-it-works"
              className="mt-6 inline-flex items-center gap-2 font-mono text-[12px] text-amber hover:text-ember"
            >
              Read the request lifecycle <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div className="overflow-hidden rounded-xl border border-line bg-panel/60">
            <div className="grid grid-cols-[1.6fr_0.7fr_0.7fr] border-b border-line bg-panel-2/80 px-4 py-3">
              <span className="mono-label">Capability</span>
              <span className="mono-label text-center">Blade</span>
              <span className="mono-label text-right text-ember">Laravel SPA</span>
            </div>
            {comparison.map((row) => (
              <div
                key={row.capability}
                className="grid grid-cols-[1.6fr_0.7fr_0.7fr] items-center border-b border-line/60 px-4 py-3 last:border-b-0"
              >
                <span className="pr-2 text-[12.5px] text-muted">{row.capability}</span>
                <span className="text-center text-[13px]">
                  <Check value={row.classic} />
                </span>
                <span className="text-right text-[13px]">
                  <Check value={row.spa} />
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- Three steps */}
      <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-24">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mono-label">Installation</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-cream sm:text-4xl">
              Three steps, zero configuration.
            </h2>
          </div>
          <p className="max-w-sm text-[13px] leading-relaxed text-muted">
            The middle step is optional. Without it, the whole <code className="rounded border border-line bg-panel px-1 py-0.5 font-mono text-[11px]">&lt;body&gt;</code>{" "}
            is swapped and navigation still works.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          <div className="rounded-xl border border-line bg-panel/50 p-5">
            <span className="font-mono text-[11px] text-ember">01</span>
            <h3 className="mt-3 text-[15px] font-semibold text-cream">Require the package</h3>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
              Composer installs it, Laravel discovers it. Routes, middleware and the runtime
              are registered for you.
            </p>
            <CodePanel code={site.command} label="terminal" tone="quiet" className="mt-4" />
          </div>

          <div className="rounded-xl border border-line bg-panel/50 p-5">
            <span className="font-mono text-[11px] text-ember">02</span>
            <h3 className="mt-3 text-[15px] font-semibold text-cream">
              Mark your shell <span className="font-mono text-[10px] text-dim">optional</span>
            </h3>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
              One attribute keeps the navigation mounted. Everything inside is replaced on
              navigation.
            </p>
            <CodePanel code={bladeSnippet} label="blade" tone="quiet" className="mt-4" />
          </div>

          <div className="rounded-xl border border-line bg-panel/50 p-5">
            <span className="font-mono text-[11px] text-ember">03</span>
            <h3 className="mt-3 text-[15px] font-semibold text-cream">Navigate</h3>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
              Click any internal link. The network tab shows a JSON fragment instead of a
              document.
            </p>
            <CodePanel
              code={`php artisan spa:doctor

 Laravel SPA health check
 Package enabled ................. OK
 Runtime asset readable .......... OK
 Runtime route registered ........ OK
 Root selector ................... OK`}
              label="terminal"
              tone="quiet"
              className="mt-4"
            />
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- No JS demo */}
      <section className="border-y border-line/70 bg-ink-2/40">
        <div className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-24">
          <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr]">
            <div>
              <p className="mono-label">You write PHP</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-cream sm:text-4xl">
                Not a single line of JavaScript in your editor.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-muted">
                The runtime is part of the package and served with a content hash. You never
                bundle it, never import it and never touch it. Your application stays a
                normal Laravel application — which is why onboarding, debugging and
                upgrading remain trivial.
              </p>

              <ul className="mt-6 space-y-2.5">
                {[
                  "No client-side router to keep in sync with routes/web.php",
                  "No API resources or serializers duplicating your views",
                  "No hydration, stale state or version-mismatch errors",
                  "No package.json in the critical path of a feature",
                ].map((item) => (
                  <li key={item} className="flex gap-2.5 text-[13px] text-muted">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-sm bg-ember" />
                    {item}
                  </li>
                ))}
              </ul>

              <p className="mt-6 font-mono text-[11px] leading-relaxed text-dim">
                This page uses CSS-only tabs, because the demo should match the pitch.
              </p>
            </div>

            <div>
              <div>
                <input type="radio" name="demo" id="demo-blade" defaultChecked className="peer/blade sr-only" />
                <input type="radio" name="demo" id="demo-php" className="peer/php sr-only" />
                <input type="radio" name="demo" id="demo-json" className="peer/json sr-only" />

                <div className="flex flex-wrap gap-1.5 rounded-lg border border-line bg-panel/60 p-1.5">
                  <label
                    htmlFor="demo-blade"
                    className="cursor-pointer rounded-md px-3 py-1.5 font-mono text-[11px] text-dim transition-colors peer-checked/blade:bg-panel-2 peer-checked/blade:text-cream"
                  >
                    layout.blade.php
                  </label>
                  <label
                    htmlFor="demo-php"
                    className="cursor-pointer rounded-md px-3 py-1.5 font-mono text-[11px] text-dim transition-colors peer-checked/php:bg-panel-2 peer-checked/php:text-cream"
                  >
                    Controller.php
                  </label>
                  <label
                    htmlFor="demo-json"
                    className="cursor-pointer rounded-md px-3 py-1.5 font-mono text-[11px] text-dim transition-colors peer-checked/json:bg-panel-2 peer-checked/json:text-cream"
                  >
                    response.json
                  </label>
                </div>

                <div className="mt-4 hidden peer-checked/blade:block">
                  <CodePanel code={bladeSnippet} label="resources/views/layouts/app.blade.php" />
                </div>
                <div className="mt-4 hidden peer-checked/php:block">
                  <CodePanel code={phpSnippet} label="app/Http/Controllers/ReportController.php" />
                </div>
                <div className="mt-4 hidden peer-checked/json:block">
                  <CodePanel code={jsonSnippet} label="GET /reports · X-Laravel-SPA: true" />
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-line bg-panel/50 p-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-dim">
                    Server work added
                  </p>
                  <p className="mt-1 font-mono text-[12px] text-cream">DOMDocument parse</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-dim">
                    ~1.2 ms for a typical Blade page on PHP 8.3
                  </p>
                </div>
                <div className="rounded-lg border border-line bg-panel/50 p-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-dim">
                    Bytes over the wire
                  </p>
                  <p className="mt-1 font-mono text-[12px] text-cream">Only the fragment</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-dim">
                    No document shell, no repeated CSS or JS
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- Features */}
      <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-24">
        <div className="max-w-2xl">
          <p className="mono-label">What is included</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-cream sm:text-4xl">
            Small enough to read in one sitting.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Every feature exists to remove a specific full page load — and every feature has
            a documented way to turn itself off.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => (
            <article
              key={feature.title}
              className="card-hover rounded-xl border border-line bg-panel/50 p-5"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-dim">
                  {feature.tag}
                </span>
                <span className="font-mono text-[10px] text-line-2">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>
              <h3 className="mt-4 text-[15px] font-semibold text-cream">{feature.title}</h3>
              <p className="mt-2 text-[12.5px] leading-relaxed text-muted">{feature.body}</p>
            </article>
          ))}
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-xl border border-line bg-panel/50 p-6">
            <p className="mono-label">Honest fallbacks</p>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">
              SPA navigation is an optimisation, never a requirement. These keep the browser
              in charge:
            </p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {fallbacks.map((item) => (
                <div
                  key={item}
                  className="flex items-start gap-2 rounded-lg border border-line/60 bg-ink-2/50 px-3 py-2 text-[11.5px] text-muted"
                >
                  <span className="mt-0.5 text-mint">✓</span>
                  {item}
                </div>
              ))}
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-line bg-panel/50">
            <div className="flex items-center justify-between border-b border-line/70 px-4 py-3">
              <span className="mono-label">Package anatomy</span>
              <span className="font-mono text-[10px] text-dim">v{site.version}</span>
            </div>
            <pre className="overflow-x-auto px-4 py-4 font-mono text-[10.5px] leading-[1.85] text-muted">
              <code>{tree}</code>
            </pre>
            <div className="border-t border-line/70 px-4 py-3">
              <Link
                href="/docs/shipping"
                className="font-mono text-[11px] text-amber hover:text-ember"
              >
                GitHub &amp; Packagist release checklist →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- Docs */}
      <section className="border-y border-line/70 bg-ink-2/40">
        <div className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-24">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mono-label">Documentation</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-cream sm:text-4xl">
                {docs.length} pages. No API reference maze.
              </h2>
            </div>
            <Link
              href="/docs"
              className="inline-flex items-center gap-2 font-mono text-[12px] text-amber hover:text-ember"
            >
              Browse all docs <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {groups.map((group) => (
              <div key={group.section}>
                <p className="mono-label">{group.section}</p>
                <div className="mt-3 space-y-2">
                  {group.docs.map((doc) => (
                    <Link
                      key={doc.slug}
                      href={`/docs/${doc.slug}`}
                      className="card-hover block rounded-lg border border-line bg-panel/50 p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-[13.5px] font-medium text-cream">{doc.title}</h3>
                        {doc.badge && (
                          <span className="shrink-0 rounded border border-line px-1.5 py-0.5 font-mono text-[9.5px] text-dim">
                            {doc.badge}
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-relaxed text-dim">
                        {doc.summary}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="pt-16">
        <Newsletter status={status} subscribers={subscribers} />
      </div>

      {/* ------------------------------------------------------------ Final CTA */}
      <section className="mx-auto max-w-7xl px-5 pb-20 lg:px-8">
        <div className="relative overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-panel-2 via-panel to-ink p-8 sm:p-14">
          <div className="pointer-events-none absolute -bottom-32 -right-24 h-80 w-80 rounded-full bg-ember/20 blur-3xl" />
          <div className="relative max-w-2xl">
            <p className="mono-label">Ready when your app is</p>
            <h2 className="mt-3 font-serif text-[clamp(2rem,4.5vw,3.4rem)] italic leading-[1.05] tracking-[-0.02em] text-cream">
              Ten seconds to an
              <br />
              app-like Laravel app.
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted">
              No configuration file required. If you already have a running Laravel app, the
              next click is a fragment.
            </p>
            <div className="mt-7 max-w-md">
              <InstallCommand command={site.command} />
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/docs/installation"
                className="rounded-lg bg-ember px-4 py-2.5 text-[13px] font-semibold text-ink transition-colors hover:bg-amber"
              >
                Installation guide
              </Link>
              <a
                href={site.packagist}
                className="rounded-lg border border-line bg-panel/60 px-4 py-2.5 text-[13px] font-medium text-cream transition-colors hover:border-line-2"
              >
                View on Packagist
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
