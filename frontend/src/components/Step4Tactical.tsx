"use client";

import { useEffect, useState } from "react";
import type { NetworkData, TacticalMap, Insights, ZoneConnections, CompareData } from "@/types";
import { fetchNetwork, fetchTacticalMap, fetchInsights, fetchZoneConnections, fetchCompare } from "@/lib/api";
import HeatmapSVG from "./HeatmapSVG";
import SonarSVG from "./SonarSVG";
import StatCard from "./StatCard";

export default function Step4Tactical({
  match,
  teams,
}: {
  match: string;
  teams: string[];
}) {
  const [data, setData] = useState<
    { tm: TacticalMap; ins: Insights; zc: ZoneConnections; net: NetworkData; cmp: CompareData }[]
  >([]);
  const [error, setError] = useState("");

  useEffect(() => {
    setData([]);
    setError("");
    (async () => {
      try {
        const cmp = await fetchCompare(match);
        const results = await Promise.all(
          teams.map((t) =>
            Promise.all([
              fetchTacticalMap(match, t),
              fetchInsights(match, t),
              fetchZoneConnections(match, t),
              fetchNetwork(match, t),
            ])
          )
        );
        setData(results.map(([tm, ins, zc, net]) => ({ tm, ins, zc, net, cmp })));
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Unknown error");
      }
    })();
  }, [match, teams]);

  if (error) return <p className="text-red-400 text-sm">Error: {error}</p>;
  if (data.length < 2) {
    return <p className="text-[var(--color-muted,#93a3ba)] text-sm py-2">Computing...</p>;
  }

  return (
    <>
      <div className="card">
        <h3 className="text-sm font-bold mb-1">Tactical geography</h3>
        <p className="text-xs text-[var(--color-muted,#93a3ba)]">
          Where each team plays and how hard it presses. PPDA: lower = more
          aggressive. Field tilt: share of all final-third passes. The 25-zone
          map colours by pass volume; the sonar shows passing direction (forward
          points up).
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-[18px]">
        {teams.map((t, i) => {
          const { tm, ins, zc, net, cmp } = data[i];
          const c = (cmp.teams || {})[t] || {};
          const ppda = (c.ppda as { ppda?: number } | undefined)?.ppda;
          const tilt = (c.field_tilt as { field_tilt?: number } | undefined)?.field_tilt;
          const tot = zc.progressive_passes + zc.regressive_passes + zc.lateral_passes || 1;

          const P = net.players;
          const ys = P.map((p) => p.avg_y);
          const xs = P.map((p) => p.avg_x);
          const width = Math.max(...ys) - Math.min(...ys);
          const depth = Math.max(...xs) - Math.min(...xs);
          let sum = 0,
            cnt = 0;
          for (let i = 0; i < P.length; i++)
            for (let j = i + 1; j < P.length; j++) {
              sum += Math.hypot(P[i].avg_x - P[j].avg_x, P[i].avg_y - P[j].avg_y);
              cnt++;
            }

          return (
            <div key={t} className="card">
              <div className="flex items-center gap-2 font-bold mb-2">
                <span
                  className="inline-block w-[11px] h-[11px] rounded-full"
                  style={{ background: col(t, teams) }}
                />
                {t}
              </div>
              <div className="statgrid">
                <StatCard k="PPDA" v={ppda == null ? "-" : n1(ppda)} />
                <StatCard k="Field tilt" v={tilt == null ? "-" : tilt.toFixed(0) + "%"} />
                <StatCard
                  k="Progressive"
                  v={Math.round((100 * zc.progressive_passes) / tot) + "%"}
                />
                <StatCard k="Shape W/D" v={width.toFixed(0) + " / " + depth.toFixed(0)} />
              </div>
              <h4 className="text-xs uppercase tracking-wider text-[var(--color-accent,#6366f1)] font-bold mt-3 mb-1">
                25-zone passing map (attacking &rarr;)
              </h4>
              <HeatmapSVG zones={tm.zones} />
              <h4 className="text-xs uppercase tracking-wider text-[var(--color-accent,#6366f1)] font-bold mt-3 mb-1">
                Direction sonar
              </h4>
              <SonarSVG counts={ins.pass_directions?.counts} team={t} teams={teams} />
              <h4 className="text-xs uppercase tracking-wider text-[var(--color-accent,#6366f1)] font-bold mt-3 mb-1">
                Zone flow
              </h4>
              <div className="statgrid">
                <StatCard k="Progressive" v={String(zc.progressive_passes)} />
                <StatCard k="Lateral" v={String(zc.lateral_passes)} />
                <StatCard k="Regressive" v={String(zc.regressive_passes)} />
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

function col(team: string, teams: string[]) {
  return team === (teams[0] || "") ? "var(--color-home)" : "var(--color-away)";
}

function n1(x: number | null | undefined) {
  return x == null ? "-" : Number(x).toFixed(1);
}
