import type { NetworkData } from "@/types";

const TEAM_COLORS: Record<string, string> = {};
function col(team: string, teams: string[]): string {
  if (!TEAM_COLORS[team]) {
    TEAM_COLORS[team] = team === (teams[0] || "") ? "var(--color-home)" : "var(--color-away)";
  }
  return TEAM_COLORS[team];
}

export function resetColors() {
  Object.keys(TEAM_COLORS).forEach((k) => delete TEAM_COLORS[k]);
}

export default function NetworkSVG({
  net,
  team,
  teams,
}: {
  net: NetworkData;
  team: string;
  teams: string[];
}) {
  const maxW = Math.max(1, ...net.edges.map((e) => e.weight));
  const maxInv = Math.max(
    1,
    ...net.players.map((p) => p.total_involvement)
  );
  const color = col(team, teams);

  return (
    <svg
      className="w-full rounded-lg block"
      viewBox="0 0 120 80"
      style={{ background: "var(--color-grass)" }}
    >
      {/* Pitch lines */}
      <rect x="0" y="0" width="120" height="80" stroke="rgba(255,255,255,.45)" strokeWidth="0.4" fill="none" />
      <line x1="60" y1="0" x2="60" y2="80" stroke="rgba(255,255,255,.45)" strokeWidth="0.4" fill="none" />
      <circle cx="60" cy="40" r="9" stroke="rgba(255,255,255,.45)" strokeWidth="0.4" fill="none" />
      <rect x="0" y="18" width="18" height="44" stroke="rgba(255,255,255,.45)" strokeWidth="0.4" fill="none" />
      <rect x="102" y="18" width="18" height="44" stroke="rgba(255,255,255,.45)" strokeWidth="0.4" fill="none" />
      <rect x="0" y="30" width="6" height="20" stroke="rgba(255,255,255,.45)" strokeWidth="0.4" fill="none" />
      <rect x="114" y="30" width="6" height="20" stroke="rgba(255,255,255,.45)" strokeWidth="0.4" fill="none" />

      {/* Edges */}
      {net.edges
        .filter((e) => e.weight >= 3)
        .map((e, i) => (
          <line
            key={`edge-${i}`}
            x1={e.source_x}
            y1={e.source_y}
            x2={e.target_x}
            y2={e.target_y}
            stroke={color}
            strokeOpacity={(0.15 + 0.55 * (e.weight / maxW)).toFixed(2)}
            strokeWidth={(0.25 + 1.7 * (e.weight / maxW)).toFixed(2)}
          />
        ))}

      {/* Players */}
      {net.players.map((p, i) => {
        const r = 1.6 + 3.2 * (p.total_involvement / maxInv);
        return (
          <g key={`player-${i}`}>
            <circle
              cx={p.avg_x}
              cy={p.avg_y}
              r={r.toFixed(2)}
              fill={color}
              stroke="#fff"
              strokeWidth="0.4"
            />
            <text
              x={p.avg_x}
              y={p.avg_y - r - 0.6}
              textAnchor="middle"
              fontSize="2.4"
              fill="#fff"
              style={{ paintOrder: "stroke", stroke: "#000", strokeWidth: ".5" }}
            >
              {p.nickname || p.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
