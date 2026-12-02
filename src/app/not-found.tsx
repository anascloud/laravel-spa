import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-start px-5 py-24 lg:px-8">
      <p className="mono-label">404 · fragment not found</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-[-0.03em] text-cream">
        This page did not render.
      </h1>
      <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted">
        The URL you followed is not part of the documentation. Unlike a real navigation
        engine, the package would have fallen back to a full page load here — this site has
        to show you a 404 instead.
      </p>
      <div className="mt-7 flex gap-3">
        <Link
          href="/docs"
          className="rounded-lg bg-cream px-4 py-2.5 text-[13px] font-semibold text-ink hover:bg-white"
        >
          Browse the docs
        </Link>
        <Link
          href="/"
          className="rounded-lg border border-line bg-panel/60 px-4 py-2.5 text-[13px] font-medium text-cream hover:border-line-2"
        >
          Back home
        </Link>
      </div>
    </div>
  );
}
