import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DocsNav } from "@/components/docs-nav";
import { InstallCommand } from "@/components/code-panel";
import { Markdown } from "@/components/markdown";
import { getDoc, listDocs } from "@/db/queries";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";

type Params = { slug: string };

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const doc = await getDoc(slug);

  if (!doc) {
    return { title: "Page not found" };
  }

  return {
    title: doc.title,
    description: doc.summary,
    openGraph: {
      title: `${doc.title} · ${site.name}`,
      description: doc.summary,
      type: "article",
    },
  };
}

export default async function DocPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const [doc, docs] = await Promise.all([getDoc(slug), listDocs()]);

  if (!doc) {
    notFound();
  }

  const index = docs.findIndex((item) => item.slug === doc.slug);
  const previous = index > 0 ? docs[index - 1] : null;
  const next = index < docs.length - 1 ? docs[index + 1] : null;

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 lg:px-8 lg:py-14">
      <div className="grid gap-12 lg:grid-cols-[220px_minmax(0,1fr)_180px]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <DocsNav docs={docs} activeSlug={doc.slug} />
        </aside>

        <article className="min-w-0">
          <div className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-dim">
            <Link href="/docs" className="hover:text-cream">
              Docs
            </Link>
            <span className="text-line-2">/</span>
            <span>{doc.section}</span>
          </div>

          <Markdown content={doc.body} className="mt-5" />

          <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-line pt-5 font-mono text-[11px] text-dim">
            <span className="rounded border border-line px-2 py-1">
              {doc.section}
            </span>
            <span className="rounded border border-line px-2 py-1">
              {doc.body.split(/\s+/).length} words
            </span>
            <span className="rounded border border-line px-2 py-1">MIT</span>
            <a
              href={`${site.repo}/blob/main/README.md`}
              target="_blank"
              rel="noreferrer noopener"
              className="ml-auto text-amber hover:text-ember"
            >
              Edit this page on GitHub ↗
            </a>
          </div>

          <nav className="mt-8 grid gap-3 sm:grid-cols-2" aria-label="Pagination">
            {previous ? (
              <Link
                href={`/docs/${previous.slug}`}
                className="card-hover rounded-xl border border-line bg-panel/50 p-4"
              >
                <span className="mono-label">← Previous</span>
                <p className="mt-1.5 text-[13px] font-medium text-cream">{previous.title}</p>
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link
                href={`/docs/${next.slug}`}
                className="card-hover rounded-xl border border-line bg-panel/50 p-4 sm:text-right"
              >
                <span className="mono-label">Next →</span>
                <p className="mt-1.5 text-[13px] font-medium text-cream">{next.title}</p>
              </Link>
            ) : (
              <span />
            )}
          </nav>
        </article>

        <aside className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
          <p className="mono-label">At a glance</p>
          <div className="mt-3 rounded-xl border border-line bg-panel/50 p-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-dim">
              Install
            </p>
            <InstallCommand command={site.command} className="mt-2" />
          </div>
          <dl className="mt-4 space-y-2.5 font-mono text-[10.5px]">
            <div className="flex justify-between gap-2 border-b border-line/60 pb-2">
              <dt className="text-dim">version</dt>
              <dd className="text-cream">{site.version}</dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-line/60 pb-2">
              <dt className="text-dim">php</dt>
              <dd className="text-cream">8.1+</dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-line/60 pb-2">
              <dt className="text-dim">laravel</dt>
              <dd className="text-cream">10–12</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-dim">runtime</dt>
              <dd className="text-cream">3.8 kB</dd>
            </div>
          </dl>
          <div className="mt-5 rounded-xl border border-line bg-panel/50 p-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-dim">
              Health check
            </p>
            <code className="mt-1.5 block break-all font-mono text-[10.5px] text-amber">
              php artisan spa:doctor
            </code>
          </div>
        </aside>
      </div>
    </div>
  );
}
