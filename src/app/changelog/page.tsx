import type { Metadata } from "next";
import Link from "next/link";
import { InstallCommand } from "@/components/code-panel";
import { Markdown } from "@/components/markdown";
import { listChangelog } from "@/db/queries";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Changelog",
  description:
    "Release notes for anascloud/laravel-spa: features, fixes and compatibility for every version.",
};

export default async function ChangelogPage() {
  const entries = await listChangelog();

  return (
    <div className="mx-auto max-w-4xl px-5 py-12 lg:px-8 lg:py-16">
      <p className="mono-label">Releases</p>
      <h1 className="mt-3 text-[clamp(2.2rem,4.5vw,3.2rem)] font-semibold leading-[1.05] tracking-[-0.035em] text-cream">
        Changelog
      </h1>
      <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">
        Semantic versioning, one runtime file and no breaking changes without a major. Every
        release is tested on PHP 8.1–8.4 against Laravel 10, 11 and 12.
      </p>
      <div className="mt-6 max-w-md">
        <InstallCommand command={site.command} />
      </div>

      <div className="mt-12 space-y-12">
        {entries.map((entry) => (
          <article key={entry.version} className="grid gap-6 sm:grid-cols-[150px_1fr]">
            <div className="sm:sticky sm:top-24 sm:self-start">
              <p className="font-mono text-sm font-semibold text-cream">v{entry.version}</p>
              <p className="mt-1 font-mono text-[11px] text-dim">{entry.releasedOn}</p>
              <span className="mt-2 inline-block rounded border border-line px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-wider text-muted">
                stable
              </span>
            </div>
            <div className="min-w-0 rounded-xl border border-line bg-panel/40 p-5 sm:p-6">
              <Markdown content={entry.body} />
            </div>
          </article>
        ))}
      </div>

      <div className="mt-14 rounded-xl border border-line bg-panel/50 p-5">
        <p className="mono-label">Unreleased</p>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">
          Planned for v1.1: configurable fragment caching documentation, a per-link prefetch
          attribute, and an official Laravel starter kit. Follow the repository to be
          notified, or subscribe from the{" "}
          <Link href="/#newsletter" className="text-amber hover:text-ember">
            home page
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
