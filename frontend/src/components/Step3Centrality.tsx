"use client";

import { useEffect, useState } from "react";
import type { NetworkData, TacticalData } from "@/types";
import { fetchNetwork, fetchTactical } from "@/lib/api";
import StatCard from "./StatCard";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";

export default function Step3Centrality({
  match,
  teams,
}: {
  match: string;
  teams: string[];
}) {
  const [data, setData] = useState<
    { net: NetworkData; tac: TacticalData }[]
  >([]);
  const [error, setError] = useState("");

  useEffect(() => {
    setData([]);
    setError("");
    Promise.all(
      teams.map((t) =>
        Promise.all([fetchNetwork(match, t), fetchTactical(match, t)])
      )
    )
      .then((results) =>
        setData(
          results.map(([net, tac]) => ({ net, tac }))
        )
      )
      .catch((e) => setError(e.message));
  }, [match, teams]);

  if (error) return <p className="text-red-400 text-sm">Error: {error}</p>;
  if (data.length < 2) {
    return (
      <p className="text-[var(--color-muted,#93a3ba)] text-sm py-2">
        Computing...
      </p>
    );
  }

  return (
    <>
      <div className="card">
        <h3 className="text-sm font-bold mb-1">Centrality &amp; roles</h3>
        <p className="text-xs text-[var(--color-muted,#93a3ba)]">
          Betweenness = the connector; eigenvector = connected to the
          well-connected; clustering = tight triangles. Grund centralisation
          shows how much the passing leans on one hub; the weakest link is the
          man to press.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-[18px]">
        {teams.map((t, i) => {
          const { net, tac } = data[i];
          const cen = tac.centrality || {};
          const cp = cen.centrality_percentage;
          const band =
            cp == null
              ? ""
              : cp < 12
              ? "spread evenly"
              : cp < 18
              ? "slight hub"
              : cp < 25
              ? "one/two carry it"
              : "hub-dependent";

          const top = (key: keyof typeof net.players[0]) =>
            [...net.players].sort(
              (a, b) => ((b[key] as number) || 0) - ((a[key] as number) || 0)
            )[0];

          const wl = net.weakest_link?.weakest_link || {};

          const rows = [...net.players]
            .sort(
              (a, b) => b.betweenness_centrality - a.betweenness_centrality
            )
            .slice(0, 8)
            .map((p) => (
              <TableRow key={p.name}>
                <TableCell className="text-left">
                  {p.nickname || p.name}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {n2(p.betweenness_centrality)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {n2(p.eigenvector_centrality)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {n2(p.clustering_coefficient)}
                </TableCell>
              </TableRow>
            ));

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
                <StatCard
                  k="Grund centralisation"
                  v={cp == null ? "-" : cp.toFixed(0) + "%"}
                />
                <StatCard k="Style" v={esc(cen.style || "-")} />
                <StatCard
                  k="Top connector"
                  v={esc(
                    (top("betweenness_centrality") || {}).nickname || "-"
                  )}
                />
                <StatCard
                  k="Core (eigenvector)"
                  v={esc(
                    (top("eigenvector_centrality") || {}).nickname || "-"
                  )}
                />
              </div>
              {band && (
                <p className="text-xs text-[var(--color-muted,#93a3ba)]">
                  Centralisation band: <b>{band}</b>.
                </p>
              )}
              <h4 className="text-xs uppercase tracking-wider text-[var(--color-accent,#6366f1)] font-bold mt-3 mb-1">
                Centrality (top by betweenness)
              </h4>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-left">Player</TableHead>
                    <TableHead className="text-right">Between</TableHead>
                    <TableHead className="text-right">Eigen</TableHead>
                    <TableHead className="text-right">Cluster</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>{rows}</TableBody>
              </Table>
              <h4 className="text-xs uppercase tracking-wider text-[var(--color-accent,#6366f1)] font-bold mt-3 mb-1">
                Weakest link (press target)
              </h4>
              <div className="stat">
                <div className="text-[11px] text-[var(--color-muted,#93a3ba)]">
                  {esc((wl as { nickname?: string; player?: string }).nickname || (wl as { nickname?: string; player?: string }).player || "-")}{" "}
                  &middot; score{" "}
                  {n2((wl as { weakness_score?: number }).weakness_score)}
                </div>
                <div className="text-xs font-medium text-[var(--color-muted,#93a3ba)]">
                  {((wl as { reasons?: string[] }).reasons || [])
                    .map(esc)
                    .join(" \u00b7 ")}
                </div>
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

function esc(s: string | null | undefined) {
  if (!s) return "-";
  return String(s);
}

function n2(x: number | null | undefined) {
  return x == null ? "-" : Number(x).toFixed(2);
}
