interface Zone {
  row: number;
  col: number;
  count: number;
}

function heatColor(intensity: number): string {
  // Three-stop gradient: gray → orange → red
  const gray = { r: 80, g: 80, b: 80 };
  const orange = { r: 249, g: 115, b: 22 };
  const red = { r: 239, g: 68, b: 68 };

  let r: number, g: number, b: number;
  if (intensity <= 0.5) {
    // Gray → orange (0 → 0.5)
    const t = intensity / 0.5;
    r = Math.round(gray.r + (orange.r - gray.r) * t);
    g = Math.round(gray.g + (orange.g - gray.g) * t);
    b = Math.round(gray.b + (orange.b - gray.b) * t);
  } else {
    // Orange → red (0.5 → 1)
    const t = (intensity - 0.5) / 0.5;
    r = Math.round(orange.r + (red.r - orange.r) * t);
    g = Math.round(orange.g + (red.g - orange.g) * t);
    b = Math.round(orange.b + (red.b - orange.b) * t);
  }

  return `rgb(${r},${g},${b})`;
}

export default function HeatmapSVG({ zones }: { zones: Zone[] }) {
  const max = Math.max(1, ...zones.map((z) => z.count));

  return (
    <svg className="w-full rounded-lg block" viewBox="0 0 120 80" style={{ background: "var(--color-grass)" }}>
      {zones.map((z, i) => {
        const x = z.col * 24;
        const y = z.row * 16;
        const inten = z.count / max;
        const fill = heatColor(inten);
        return (
          <g key={`zone-${i}`}>
            <rect
              x={x}
              y={y}
              width="24"
              height="16"
              fill={fill}
              stroke="rgba(255,255,255,.2)"
              strokeWidth="0.3"
            />
            <text
              x={x + 12}
              y={y + 9}
              textAnchor="middle"
              fontSize="3"
              fill="#fff"
              style={{ paintOrder: "stroke", stroke: "#000", strokeWidth: ".5" }}
            >
              {z.count || ""}
            </text>
          </g>
        );
      })}

      {/* Pitch lines */}
      <rect x="0" y="0" width="120" height="80" {...{ stroke: "rgba(255,255,255,.45)", strokeWidth: "0.4", fill: "none" }} />
      <line x1="60" y1="0" x2="60" y2="80" {...{ stroke: "rgba(255,255,255,.45)", strokeWidth: "0.4", fill: "none" }} />
      <circle cx="60" cy="40" r="9" {...{ stroke: "rgba(255,255,255,.45)", strokeWidth: "0.4", fill: "none" }} />
      <rect x="0" y="18" width="18" height="44" {...{ stroke: "rgba(255,255,255,.45)", strokeWidth: "0.4", fill: "none" }} />
      <rect x="102" y="18" width="18" height="44" {...{ stroke: "rgba(255,255,255,.45)", strokeWidth: "0.4", fill: "none" }} />
      <rect x="0" y="30" width="6" height="20" {...{ stroke: "rgba(255,255,255,.45)", strokeWidth: "0.4", fill: "none" }} />
      <rect x="114" y="30" width="6" height="20" {...{ stroke: "rgba(255,255,255,.45)", strokeWidth: "0.4", fill: "none" }} />
    </svg>
  );
}
