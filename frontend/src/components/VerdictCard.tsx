import type { Verdict } from "@/types";

export default function VerdictCard({ v }: { v: Verdict }) {
  const js = v.justice_score || 0;
  return (
    <div className="bg-gradient-to-b from-[var(--color-panel2,#1d2636)] to-[var(--color-panel,#161d2b)] border border-[var(--color-accent,#6366f1)] rounded-xl p-[18px]">
      <div className="text-[34px] font-extrabold leading-tight">
        {v.score || ""}{" "}
        <span className="text-[var(--color-muted,#93a3ba)] text-base font-normal">
          {v.winner || ""}
        </span>
      </div>
      <div className="text-lg font-bold text-[var(--color-accent,#6366f1)] mt-1">
        {v.verdict_headline || ""}
      </div>
      <div className="my-2.5">
        <div className="text-xs text-[var(--color-muted,#93a3ba)]">
          Justice score {js}/100
        </div>
        <div className="h-2.5 bg-[var(--color-panel2,#1d2636)] rounded-full overflow-hidden border border-[var(--color-line,#2a3547)]">
          <span
            className="block h-full rounded-full"
            style={{
              width: `${js}%`,
              background: "var(--color-accent, #6366f1)",
            }}
          />
        </div>
      </div>
      <p className="text-sm text-[var(--color-ink,#e6edf6)]">{v.narrative || ""}</p>
    </div>
  );
}
