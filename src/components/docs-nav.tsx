import Link from "next/link";
import type { DocPage } from "@/db/schema";
import { groupBySection } from "@/db/queries";

export function DocsNav({
  docs,
  activeSlug,
  className = "",
}: {
  docs: DocPage[];
  activeSlug?: string;
  className?: string;
}) {
  return (
    <nav className={className} aria-label="Documentation">
      {groupBySection(docs).map((group) => (
        <div key={group.section} className="mb-7">
          <p className="mono-label">{group.section}</p>
          <ul className="mt-3 space-y-0.5 border-l border-line">
            {group.docs.map((doc) => {
              const active = doc.slug === activeSlug;

              return (
                <li key={doc.slug}>
                  <Link
                    href={`/docs/${doc.slug}`}
                    aria-current={active ? "page" : undefined}
                    className={`-ml-px flex items-center gap-2 border-l py-1.5 pl-3 text-[13px] transition-colors ${
                      active
                        ? "border-ember font-medium text-cream"
                        : "border-transparent text-muted hover:border-line-2 hover:text-cream"
                    }`}
                  >
                    <span className="truncate">{doc.title}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
