import type { GoalData } from "@/types";

export default function GoalPitch({
  g,
  col,
}: {
  g: GoalData;
  col: string;
}) {
  return (
    <div className="card">
      <div className="flex items-center gap-2 font-bold mb-2">
        <span
          className="inline-block w-[11px] h-[11px] rounded-full flex-shrink-0"
          style={{ background: col }}
        />
        {g.scorer} &middot; {g.minute}&apos;
      </div>
      <p className="text-xs text-[var(--color-muted,#93a3ba)] mb-2">
        xG {g.xg?.toFixed(2)} &middot; build-up xT{" "}
        {g.buildup_xt?.toFixed(2)} over {g.buildup_events} events
      </p>
      <svg
        className="w-full rounded-lg block"
        viewBox="0 0 120 80"
        style={{ maxHeight: "160px", background: "var(--color-grass)" }}
      >
        {/* Pitch lines */}
        <rect x="0" y="0" width="120" height="80" stroke="rgba(255,255,255,.45)" strokeWidth="0.4" fill="none" />
        <line x1="60" y1="0" x2="60" y2="80" stroke="rgba(255,255,255,.45)" strokeWidth="0.4" fill="none" />
        <circle cx="60" cy="40" r="9" stroke="rgba(255,255,255,.45)" strokeWidth="0.4" fill="none" />
        <rect x="0" y="18" width="18" height="44" stroke="rgba(255,255,255,.45)" strokeWidth="0.4" fill="none" />
        <rect x="102" y="18" width="18" height="44" stroke="rgba(255,255,255,.45)" strokeWidth="0.4" fill="none" />
        <rect x="0" y="30" width="6" height="20" stroke="rgba(255,255,255,.45)" strokeWidth="0.4" fill="none" />
        <rect x="114" y="30" width="6" height="20" stroke="rgba(255,255,255,.45)" strokeWidth="0.4" fill="none" />

        {/* Buildup sequence */}
        {(g.buildup_sequence || []).map((ev, i) => {
          if (ev.end_x == null) return null;
          const good = (ev.xt_added || 0) >= 0;
          return (
            <g key={`buildup-${i}`}>
              <line
                x1={ev.x}
                y1={ev.y}
                x2={ev.end_x}
                y2={ev.end_y}
                stroke={good ? "#22c55e" : "#94a3b8"}
                strokeWidth="0.8"
                opacity="0.9"
              />
              <circle cx={ev.x} cy={ev.y} r="0.8" fill="#fff" />
            </g>
          );
        })}

        {/* Shot location */}
        <circle
          cx={g.x}
          cy={g.y}
          r="1.8"
          fill="#fbbf24"
          stroke="#000"
          strokeWidth="0.4"
        />
      </svg>
    </div>
  );
}
