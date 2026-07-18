export default function PitchSVG({
  children,
  className = "",
  viewBox = "0 0 120 80",
}: {
  children?: React.ReactNode;
  className?: string;
  viewBox?: string;
}) {
  const s = 'stroke="rgba(255,255,255,.45)" stroke-width="0.4" fill="none"';
  return (
    <svg
      className={`w-full rounded-lg block ${className}`}
      viewBox={viewBox}
      style={{ background: "var(--color-grass)" }}
    >
      <rect x="0" y="0" width="120" height="80" {...{ stroke: "rgba(255,255,255,.45)", strokeWidth: "0.4", fill: "none" }} />
      <line x1="60" y1="0" x2="60" y2="80" {...{ stroke: "rgba(255,255,255,.45)", strokeWidth: "0.4", fill: "none" }} />
      <circle cx="60" cy="40" r="9" {...{ stroke: "rgba(255,255,255,.45)", strokeWidth: "0.4", fill: "none" }} />
      <rect x="0" y="18" width="18" height="44" {...{ stroke: "rgba(255,255,255,.45)", strokeWidth: "0.4", fill: "none" }} />
      <rect x="102" y="18" width="18" height="44" {...{ stroke: "rgba(255,255,255,.45)", strokeWidth: "0.4", fill: "none" }} />
      <rect x="0" y="30" width="6" height="20" {...{ stroke: "rgba(255,255,255,.45)", strokeWidth: "0.4", fill: "none" }} />
      <rect x="114" y="30" width="6" height="20" {...{ stroke: "rgba(255,255,255,.45)", strokeWidth: "0.4", fill: "none" }} />
      {children}
    </svg>
  );
}
