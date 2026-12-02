import { CopyButton } from "@/components/copy-button";

export function CodePanel({
  code,
  label,
  tone = "default",
  className = "",
}: {
  code: string;
  label?: string;
  tone?: "default" | "quiet";
  className?: string;
}) {
  return (
    <div
      className={`overflow-hidden rounded-xl border ${
        tone === "quiet"
          ? "border-line/70 bg-ink-2/60"
          : "border-line bg-[#08080c]"
      } ${className}`}
    >
      {label && (
        <div className="flex items-center justify-between gap-3 border-b border-line/70 px-4 py-2.5">
          <span className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-dim">
            <span className="h-1.5 w-1.5 rounded-full bg-ember/80" />
            {label}
          </span>
          <CopyButton value={code} />
        </div>
      )}
      <pre className="overflow-x-auto px-4 py-4 font-mono text-[12.5px] leading-[1.75] text-[#d9d4cc]">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function InstallCommand({
  command,
  className = "",
}: {
  command: string;
  className?: string;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-xl border border-line bg-ink-2/80 py-2.5 pl-4 pr-2.5 ${className}`}
    >
      <code className="min-w-0 overflow-x-auto whitespace-nowrap font-mono text-[12.5px] text-cream">
        <span className="mr-2 select-none text-ember">$</span>
        {command}
      </code>
      <CopyButton value={command} />
    </div>
  );
}
