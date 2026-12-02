import type { Metadata } from "next";
import Link from "next/link";
import { DocsNav } from "@/components/docs-nav";
import { InstallCommand } from "@/components/code-panel";
import { groupBySection, listDocs, searchDocs } from "@/db/queries";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Documentation",
  description:
    "Everything about Laravel SPA: installation, the request lifecycle, persistent shells, prefetching, view transitions, configuration reference and publishing.",
};

export default async function DocsIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const query = (params.q ?? "").trim();
  const [docs, results] = await Promise.all([
    listDocs(),
    query.length > 1 ? searchDocs(query) : Promise.resolve([]),
  ]);

  const groups = groupBySection(docs);

  return (
    <div className="mx-auto max-w-7xl px-5 py-12 lg:px-8 lg:py-16">
      <div className="grid gap-12 lg:grid-cols-[220px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <DocsNav docs={docs} />
          <div className="mt-8 rounded-xl border border-line bg-panel/50 p-4">
            <p className="mono-label">Install</p>
            <InstallCommand command={site.command} className="mt-2.5" />
            <a
              href={site.repo}
              className="mt-3 inline-block font-mono text-[11px] text-amber hover:text-ember"
            >
              github.com/anascloud/laravel-spa ↗
            </a>
          </div>
        </aside>

        <div>
          <p className="mono-label">Handbook · v{site.version}</p>
          <h1 className="mt-3 text-[clamp(2.2rem,4.5vw,3.2rem)] font-semibold leading-[1.05] tracking-[-0.035em] text-cream">
            Laravel SPA documentation
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">
            The SPA experience for Laravel in a single Composer package. Three getting started
            pages, four guides and a reference section that documents every option — around
            thirty minutes end to end.
          </p>

          <form action="/docs" method="get" className="mt-7 flex max-w-lg gap-2">
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Search the docs…"
              className="min-w-0 flex-1 rounded-lg border border-line bg-ink-2 px-3 py-2.5 font-mono text-[12.5px] text-cream placeholder:text-dim focus:border-ember/60 focus:outline-none"
              aria-label="Search documentation"
            />
            <button
              type="submit"
              className="rounded-lg border border-line bg-panel px-3.5 py-2.5 font-mono text-[11.5px] text-muted transition-colors hover:border-line-2 hover:text-cream"
            >
              Search
            </button>
          </form>

          {query.length > 1 ? (
            <div className="mt-10">
              <p className="mono-label">
                {results.length} result{results.length === 1 ? "" : "s"} for “{query}”
              </p>
              <div className="mt-4 space-y-2">
                {results.map((doc) => (
                  <Link
                    key={doc.slug}
                    href={`/docs/${doc.slug}`}
                    className="card-hover block rounded-xl border border-line bg-panel/50 p-4"
                  >
                    <div className="flex items-center gap-2">
                      <span className="mono-label">{doc.section}</span>
                      <span className="text-line-2">/</span>
                      <h2 className="text-[14px] font-medium text-cream">{doc.title}</h2>
                    </div>
                    <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
                      {doc.summary}
                    </p>
                  </Link>
                ))}
                {results.length === 0 && (
                  <p className="rounded-xl border border-line bg-panel/50 p-4 text-[13px] text-muted">
                    No page matched that term. Try “prefetch”, “root” or “configuration”.
                  </p>
                )}
              </div>
              <Link
                href="/docs"
                className="mt-5 inline-block font-mono text-[11px] text-amber hover:text-ember"
              >
                ← Clear search
              </Link>
            </div>
          ) : (
            <div className="mt-10 space-y-10">
              {groups.map((group) => (
                <section key={group.section}>
                  <div className="flex items-baseline justify-between border-b border-line pb-2">
                    <h2 className="text-[15px] font-semibold text-cream">{group.section}</h2>
                    <span className="font-mono text-[10px] text-dim">
                      {group.docs.length} pages
                    </span>
                  </div>
                  <div className="mt-3 divide-y divide-line/60">
                    {group.docs.map((doc) => (
                      <Link
                        key={doc.slug}
                        href={`/docs/${doc.slug}`}
                        className="group flex items-start justify-between gap-4 py-4 transition-colors hover:bg-panel/30"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-[14px] font-medium text-cream group-hover:text-amber">
                              {doc.title}
                            </h3>
                            {doc.badge && (
                              <span className="rounded border border-line px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-wider text-dim">
                                {doc.badge}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 max-w-xl text-[12px] leading-relaxed text-muted">
                            {doc.summary}
                          </p>
                        </div>
                        <span className="mt-1 shrink-0 font-mono text-[11px] text-line-2 transition-colors group-hover:text-ember">
                          →
                        </span>
                      </Link>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
