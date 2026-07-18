"use client";

import { useEffect, useState } from "react";
import type { NetworkData } from "@/types";
import { fetchNetwork } from "@/lib/api";
import NetworkSVG from "./NetworkSVG";
import StatCard from "./StatCard";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";

export default function Step2Network({
  match,
  teams,
}: {
  match: string;
  teams: string[];
}) {
  const [nets, setNets] = useState<(NetworkData | null)[]>([null, null]);
  const [error, setError] = useState("");

  useEffect(() => {
    setNets([null, null]);
    setError("");
    Promise.all(teams.map((t) => fetchNetwork(match, t)))
      .then(setNets)
      .catch((e) => setError(e.message));
  }, [match, teams]);

  if (error) return <p className="text-red-400 text-sm">Error: {error}</p>;
  if (!nets[0] || !nets[1]) {
    return <p className="text-[var(--color-muted,#93a3ba)] text-sm py-2">Computing...</p>;
  }

  return (
    <>
      <div className="card">
        <h3 className="text-sm font-bold mb-1">The passing network</h3>
        <p className="text-xs text-[var(--color-muted,#93a3ba)]">
          Each dot is a player at their average passing position, sized by
          involvement; lines are pass combinations (3+), thicker = more used.
          Density = combinations used / possible; the hub is the most involved
          player.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-[18px]">
        {teams.map((t, i) => {
          const net = nets[i]!;
          const m = net.metrics;
          const rows = [...net.players]
            .sort((a, b) => b.total_involvement - a.total_involvement)
            .slice(0, 8)
            .map((p) => (
              <TableRow key={p.name}>
                <TableCell className="text-left">{p.nickname || p.name}</TableCell>
                <TableCell className="text-right tabular-nums">{p.passes_made}</TableCell>
                <TableCell className="text-right tabular-nums">{p.passes_received}</TableCell>
                <TableCell className="text-right tabular-nums">{n2(p.degree_centrality)}</TableCell>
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
              <NetworkSVG net={net} team={t} teams={teams} />
              <div className="statgrid">
                <StatCard k="Density" v={(m.density * 100).toFixed(0) + "%"} />
                <StatCard k="Hub" v={esc(m.hub || m.hub_player || "-")} />
                <StatCard k="Players" v={String(m.num_players)} />
                <StatCard k="Connections" v={String(m.num_connections || m.num_edges || 0)} />
              </div>
              <h4 className="text-xs uppercase tracking-wider text-[var(--color-accent,#6366f1)] font-bold mt-3 mb-1">
                Most involved
              </h4>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-left">Player</TableHead>
                    <TableHead className="text-right">Made</TableHead>
                    <TableHead className="text-right">Recv</TableHead>
                    <TableHead className="text-right">Degree</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>{rows}</TableBody>
              </Table>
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
