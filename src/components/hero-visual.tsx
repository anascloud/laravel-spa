const networkRows = [
  { method: "GET", path: "/reports", status: "fragment", time: "24 ms", size: "1.8 kB", width: "26%" },
  { method: "GET", path: "/css/app.css", status: "cached", time: "0 ms", size: "41 kB", width: "6%" },
  { method: "GET", path: "/_spa/runtime.js", status: "cached", time: "0 ms", size: "3.8 kB", width: "4%" },
];

export function HeroVisual() {
  return (
    <div className="relative">
      <div className="pointer-events-none absolute -inset-6 rounded-[28px] bg-gradient-to-tr from-ember/20 via-transparent to-amber/10 blur-2xl" />

      <div className="relative overflow-hidden rounded-2xl border border-line bg-panel/90 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9)] backdrop-blur">
        <div className="flex items-center gap-2 border-b border-line bg-ink-2/80 px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          <div className="ml-3 flex min-w-0 flex-1 items-center gap-2 rounded-md border border-line bg-ink px-2.5 py-1">
            <svg viewBox="0 0 16 16" className="h-3 w-3 shrink-0 text-mint" aria-hidden="true">
              <rect
                x="2.5"
                y="6"
                width="11"
                height="7.5"
                rx="2"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
              />
              <path
                d="M5.5 6V4.5a2.5 2.5 0 0 1 5 0V6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
              />
            </svg>
            <span className="truncate font-mono text-[11px] text-muted">
              app.test<span className="text-dim">/reports</span>
            </span>
          </div>
          <span className="hidden rounded border border-line px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-dim sm:block">
            document 1
          </span>
        </div>

        <div className="grid gap-0 sm:grid-cols-[1.1fr_1fr]">
          <div className="border-b border-line p-4 sm:border-b-0 sm:border-r">
            <div className="flex items-center justify-between">
              <p className="mono-label">Network</p>
              <span className="font-mono text-[10px] text-mint">no reload</span>
            </div>

            <div className="mt-3 space-y-1.5">
              {networkRows.map((row) => (
                <div
                  key={row.path}
                  className="rounded-lg border border-line/70 bg-ink-2/60 px-2.5 py-2"
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[10.5px]">
                    <span className="truncate text-cream">
                      <span className="mr-1.5 text-ember">{row.method}</span>
                      {row.path}
                    </span>
                    <span className="shrink-0 text-dim">{row.time}</span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1 flex-1 overflow-hidden rounded-full bg-line">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-ember to-amber"
                        style={{ width: row.width }}
                      />
                    </div>
                    <span className="font-mono text-[9.5px] text-dim">{row.size}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center gap-2 rounded-lg border border-line/70 bg-ink-2/60 px-2.5 py-2">
              <span className="grid h-5 w-5 place-items-center rounded bg-mint/15 text-[10px] text-mint">
                ✓
              </span>
              <p className="font-mono text-[10.5px] text-muted">
                View transition committed in <span className="text-cream">180 ms</span>
              </p>
            </div>
          </div>

          <div className="p-4">
            <div className="flex items-center justify-between">
              <p className="mono-label">Fragment response</p>
              <span className="font-mono text-[10px] text-dim">200 · json</span>
            </div>

            <pre className="mt-3 overflow-x-auto rounded-lg border border-line/70 bg-ink px-3 py-3 font-mono text-[10.5px] leading-[1.8]">
              <code>
                <span className="text-dim">{"{"}</span>
                {"\n  "}
                <span className="text-amber">&quot;html&quot;</span>
                <span className="text-dim">: </span>
                <span className="text-mint">&quot;&lt;section&gt;…&lt;/section&gt;&quot;</span>
                <span className="text-dim">,</span>
                {"\n  "}
                <span className="text-amber">&quot;title&quot;</span>
                <span className="text-dim">: </span>
                <span className="text-mint">&quot;Reports · Acme&quot;</span>
                <span className="text-dim">,</span>
                {"\n  "}
                <span className="text-amber">&quot;meta&quot;</span>
                <span className="text-dim">: [</span>
                <span className="text-mint">&quot;description&quot;</span>
                <span className="text-dim">],</span>
                {"\n  "}
                <span className="text-amber">&quot;assets&quot;</span>
                <span className="text-dim">: {"{"} </span>
                <span className="text-mint">&quot;styles&quot;</span>
                <span className="text-dim">: </span>
                <span className="text-cream">[]</span>
                <span className="text-dim"> {"}"},</span>
                {"\n  "}
                <span className="text-amber">&quot;preserveScroll&quot;</span>
                <span className="text-dim">: </span>
                <span className="text-ember">false</span>
                {"\n"}
                <span className="text-dim">{"}"}</span>
              </code>
            </pre>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {["DOMDocument", "DOM swap", "pushState"].map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-line px-2 py-0.5 font-mono text-[9.5px] text-dim"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="absolute -bottom-4 -left-3 hidden items-center gap-2 rounded-lg border border-line bg-panel px-3 py-2 shadow-xl sm:flex">
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-dim">
          full page loads
        </span>
        <span className="font-mono text-sm font-semibold text-mint">0</span>
      </div>
    </div>
  );
}
