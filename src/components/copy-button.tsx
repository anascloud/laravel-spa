"use client";

import { useEffect, useRef, useState } from "react";

export function CopyButton({
  value,
  label = "Copy",
  className = "",
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timeout.current) clearTimeout(timeout.current);
    };
  }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      if (timeout.current) clearTimeout(timeout.current);
      timeout.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? "Copied" : label}
      className={`group inline-flex items-center gap-1.5 rounded-md border border-line bg-panel/70 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-dim transition-colors hover:border-line-2 hover:text-cream ${className}`}
    >
      {copied ? (
        <>
          <svg viewBox="0 0 16 16" className="h-3 w-3 text-mint" aria-hidden="true">
            <path
              d="M3.5 8.5 6.5 11.5 12.5 4.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Copied
        </>
      ) : (
        <>
          <svg viewBox="0 0 16 16" className="h-3 w-3" aria-hidden="true">
            <rect
              x="5.5"
              y="5.5"
              width="7.5"
              height="8"
              rx="1.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
            />
            <path
              d="M10.5 4V3.2A1.2 1.2 0 0 0 9.3 2H4.2A1.2 1.2 0 0 0 3 3.2v6.3a1.2 1.2 0 0 0 1.2 1.2H5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
            />
          </svg>
          {label}
        </>
      )}
    </button>
  );
}
