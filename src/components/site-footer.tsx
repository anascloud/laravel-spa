import Link from "next/link";
import { Logo } from "@/components/logo";
import { site } from "@/lib/site";

const columns = [
  {
    title: "Documentation",
    links: [
      { label: "Installation", href: "/docs/installation" },
      { label: "How it works", href: "/docs/how-it-works" },
      { label: "Quickstart", href: "/docs/quickstart" },
      { label: "Troubleshooting", href: "/docs/troubleshooting" },
      { label: "Configuration", href: "/docs/configuration" },
    ],
  },
  {
    title: "Guides",
    links: [
      { label: "Persistent shell", href: "/docs/persistent-shell" },
      { label: "Prefetching", href: "/docs/prefetching" },
      { label: "View transitions", href: "/docs/view-transitions" },
      { label: "Navigation controls", href: "/docs/navigation-controls" },
    ],
  },
  {
    title: "Project",
    links: [
      { label: "GitHub repository", href: site.repo },
      { label: "Packagist", href: site.packagist },
      { label: "Changelog", href: "/changelog" },
      { label: "Dynamic setup script", href: "/docs/dynamic-setup" },
      { label: "Publishing guide", href: "/docs/shipping" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line/80 bg-ink-2/40">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-[1.4fr_2fr] lg:px-8">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
            The SPA experience for Laravel. Keep your Blade views, routes and controllers —
            get app-like navigation with a single Composer command.
          </p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-line bg-panel/60 px-3 py-1.5 font-mono text-[11px] text-dim">
            <span className="h-1.5 w-1.5 rounded-full bg-mint" />
            v{site.version} released · PHP 8.1+ · Laravel 10–12
          </div>
        </div>

        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {columns.map((column) => (
            <div key={column.title}>
              <p className="mono-label">{column.title}</p>
              <ul className="mt-3 space-y-2">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-[13px] text-muted transition-colors hover:text-cream"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-line/60">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-5 text-[11.5px] text-dim sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <p className="font-mono">
            No React. No Vue. No build step. <span className="text-ember">Just PHP.</span>
          </p>
          <p>MIT licensed · Built with Laravel, Blade and a 3.8 kB runtime (gzipped).</p>
        </div>
      </div>
    </footer>
  );
}
