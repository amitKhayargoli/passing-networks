export default function StatCard({ k, v }: { k: string; v: string }) {
  return (
    <div className="bg-[var(--color-panel2,#1d2636)] border border-[var(--color-line,#2a3547)] rounded-lg p-2 px-2.5">
      <div className="text-[11px] text-[var(--color-muted,#93a3ba)]">{k}</div>
      <div className="text-lg font-bold tabular-nums">{v}</div>
    </div>
  );
}
