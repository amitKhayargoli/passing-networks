const LABELS = [
  "forward",
  "forward_right",
  "right",
  "back_right",
  "back",
  "back_left",
  "left",
  "forward_left",
];
const ANGLES = [270, 315, 0, 45, 90, 135, 180, 225];

function col(team: string, teams: string[]): string {
  return team === (teams[0] || "") ? "var(--color-home)" : "var(--color-away)";
}

export default function SonarSVG({
  counts = {},
  team,
  teams,
}: {
  counts?: Record<string, number>;
  team: string;
  teams: string[];
}) {
  const max = Math.max(1, ...LABELS.map((l) => counts[l] || 0));
  const cx = 50,
    cy = 50,
    R = 30;
  const color = col(team, teams);

  const pts = LABELS.map((l, i) => {
    const a = (ANGLES[i] * Math.PI) / 180;
    const r = ((counts[l] || 0) / max) * R;
    return `${(cx + Math.cos(a) * r).toFixed(1)},${(
      cy +
      Math.sin(a) * r
    ).toFixed(1)}`;
  }).join(" ");

  return (
    <svg
      viewBox="0 0 100 100"
      className="w-full max-w-[260px] block mx-auto"
    >
      {/* Reference circles */}
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <circle
          key={f}
          cx={cx}
          cy={cy}
          r={(R * f).toFixed(1)}
          fill="none"
          stroke="var(--color-line, #2a3547)"
          strokeWidth="0.4"
        />
      ))}

      {/* Reference lines */}
      {ANGLES.map((a, i) => {
        const rad = (a * Math.PI) / 180;
        return (
          <line
            key={i}
            x1={cx}
            y1={cy}
            x2={(cx + Math.cos(rad) * R).toFixed(1)}
            y2={(cy + Math.sin(rad) * R).toFixed(1)}
            stroke="var(--color-line, #2a3547)"
            strokeWidth="0.35"
          />
        );
      })}

      {/* Data polygon */}
      <polygon
        points={pts}
        fill={color}
        fillOpacity="0.35"
        stroke={color}
        strokeWidth="1"
      />

      {/* Labels */}
      {LABELS.map((l, i) => {
        const rad = (ANGLES[i] * Math.PI) / 180;
        const lr = R + 9;
        return (
          <text
            key={i}
            x={(cx + Math.cos(rad) * lr).toFixed(1)}
            y={(cy + Math.sin(rad) * lr).toFixed(1)}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="3.1"
            fill="var(--color-muted, #93a3ba)"
          >
            {l.replace("_", " ")}
          </text>
        );
      })}
    </svg>
  );
}
