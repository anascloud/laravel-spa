export function Newsletter({
  status,
  subscribers,
}: {
  status?: "ok" | "invalid" | "duplicate" | null;
  subscribers: number;
}) {
  return (
    <section id="newsletter" className="mx-auto max-w-7xl px-5 pb-20 lg:px-8">
      <div className="relative overflow-hidden rounded-2xl border border-line bg-panel/60 p-8 sm:p-12">
        <div className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-ember/15 blur-3xl" />
        <div className="relative grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <div>
            <p className="mono-label">Release notes</p>
            <h2 className="mt-3 max-w-xl text-balance text-2xl font-semibold tracking-tight text-cream sm:text-3xl">
              One email when a new version ships. Nothing else.
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted">
              Zero-configuration navigation, native view transitions and honest fallbacks.
              No framework churn, no migration guides for a build tool you never asked for.
            </p>
            <p className="mt-4 font-mono text-[11px] text-dim">
              {subscribers} {subscribers === 1 ? "developer" : "developers"} on the list · no
              tracking pixels
            </p>
          </div>

          <form
            action="/api/subscribe"
            method="post"
            className="rounded-xl border border-line bg-ink-2/80 p-4"
          >
            <label
              htmlFor="newsletter-email"
              className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-dim"
            >
              Email address
            </label>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <input
                id="newsletter-email"
                type="email"
                name="email"
                required
                autoComplete="email"
                placeholder="you@company.com"
                className="min-w-0 flex-1 rounded-lg border border-line bg-ink px-3 py-2.5 font-mono text-[12.5px] text-cream placeholder:text-dim focus:border-ember/60 focus:outline-none"
              />
              <input type="hidden" name="source" value="landing" />
              <button
                type="submit"
                className="rounded-lg bg-ember px-4 py-2.5 text-[12.5px] font-semibold text-ink transition-colors hover:bg-amber"
              >
                Subscribe
              </button>
            </div>
            {status === "ok" && (
              <p className="mt-3 rounded-md border border-mint/30 bg-mint/10 px-2.5 py-2 font-mono text-[11px] text-mint">
                You are on the list. Watch your inbox for v1.1.0.
              </p>
            )}
            {status === "invalid" && (
              <p className="mt-3 rounded-md border border-ember/40 bg-ember/10 px-2.5 py-2 font-mono text-[11px] text-ember">
                That email address does not look valid. Try again.
              </p>
            )}
            {status === "duplicate" && (
              <p className="mt-3 rounded-md border border-amber/30 bg-amber/10 px-2.5 py-2 font-mono text-[11px] text-amber">
                Already subscribed — you are all set.
              </p>
            )}
            <p className="mt-3 text-[11px] leading-relaxed text-dim">
              Plain HTML form. No client-side JavaScript, no cookies beyond this page.
            </p>
          </form>
        </div>
      </div>
    </section>
  );
}
