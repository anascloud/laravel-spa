import Link from "next/link";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href="/"
      className="group flex items-center gap-2.5"
      aria-label="Laravel SPA home"
    >
      <span className="relative grid h-8 w-8 place-items-center overflow-hidden rounded-[10px] bg-gradient-to-br from-ember to-amber shadow-[0_0_22px_-6px_rgba(255,74,53,0.9)]">
        <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
          <path
            d="M18.8 5.5 8.5 18.2h5.6L12.4 26.5l10.2-12.7h-5.7l1.9-8.3Z"
            fill="#0a0a0a"
          />
        </svg>
      </span>
      {!compact && (
        <span className="flex items-baseline gap-1.5">
          <span className="text-[15px] font-semibold tracking-tight text-cream">
            Laravel
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-ember">
            SPA
          </span>
        </span>
      )}
    </Link>
  );
}
