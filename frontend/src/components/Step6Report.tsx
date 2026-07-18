"use client";

import { useEffect, useState } from "react";
import type { MatchInfo, NetworkData, TacticalData, TacticalMap, Insights, ZoneConnections, ShotsData, CompareData, TimelineData, GoalsData, Verdict } from "@/types";
import { fetchNetwork, fetchTactical, fetchTacticalMap, fetchInsights, fetchZoneConnections, fetchShots, fetchCompare, fetchTimeline, fetchGoals } from "@/lib/api";
import NetworkSVG from "./NetworkSVG";
import HeatmapSVG from "./HeatmapSVG";
import SonarSVG from "./SonarSVG";
import VerdictCard from "./VerdictCard";
import GoalPitch from "./GoalPitch";
import StatCard from "./StatCard";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";

export default function Step6Report({
  match,
  teams,
  info,
  onReady,
}: {
  match: string;
  teams: string[];
  info: MatchInfo | null;
  onReady?: () => void;
}) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [cmp, setCmp] = useState<CompareData | null>(null);
  const [tl, setTl] = useState<TimelineData | null>(null);
  const [goals, setGoals] = useState<GoalsData | null>(null);
  const [per, setPer] = useState<
    {
      net: NetworkData;
      tac: TacticalData;
      tMap: TacticalMap;
      ins: Insights;
      zc: ZoneConnections;
      shots: ShotsData;
    }[]
  >([]);

  useEffect(() => {
    setLoaded(false);
    setError("");
    (async () => {
      try {
        const [cmpData, tlData, goalsData] = await Promise.all([
          fetchCompare(match),
          fetchTimeline(match),
          fetchGoals(match),
        ]);
        setCmp(cmpData);
        setTl(tlData);
        setGoals(goalsData);

        const perData = [];
        for (const tm of teams) {
          const [net, tac, tMap, ins, zc, shots] = await Promise.all([
            fetchNetwork(match, tm),
            fetchTactical(match, tm),
            fetchTacticalMap(match, tm),
            fetchInsights(match, tm),
            fetchZoneConnections(match, tm),
            fetchShots(match, tm),
          ]);
          perData.push({ net, tac, tMap, ins, zc, shots });
        }
        setPer(perData);
        setLoaded(true);
        onReady?.();
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Unknown error");
      }
    })();
  }, [match, teams, onReady]);

  if (error) return <p className="text-red-400 text-sm">Error: {error}</p>;
  if (!loaded || !cmp || !tl || !goals || per.length < 2) {
    return <p className="text-[var(--color-muted,#93a3ba)] text-sm py-2">Computing...</p>;
  }

  const m = info || {};
  const v = tl.verdict || {};

  // Network cards
  const netCards = teams
    .map((t, i) => {
      const net = per[i].net;
      const mm = net.metrics;
      const rows = [...net.players]
        .sort((a, b) => b.total_involvement - a.total_involvement)
        .slice(0, 6)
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
            <span className="inline-block w-[11px] h-[11px] rounded-full" style={{ background: col(t, teams) }} />
            {t}
          </div>
          <NetworkSVG net={net} team={t} teams={teams} />
          <div className="statgrid">
            <StatCard k="Density" v={(mm.density * 100).toFixed(0) + "%"} />
            <StatCard k="Hub" v={esc(mm.hub || mm.hub_player || "-")} />
            <StatCard k="Players" v={String(mm.num_players)} />
            <StatCard k="Links" v={String(mm.num_connections || mm.num_edges || 0)} />
          </div>
          <h4 className="text-xs uppercase tracking-wider text-[var(--color-accent,#6366f1)] font-bold mt-3 mb-1">Most involved</h4>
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
    });

  // Centrality cards
  const cenCards = teams
    .map((t, i) => {
      const net = per[i].net;
      const cen = per[i].tac.centrality || {};
      const wl = net.weakest_link?.weakest_link || {};
      const rows = [...net.players]
        .sort((a, b) => b.betweenness_centrality - a.betweenness_centrality)
        .slice(0, 6)
        .map((p) => (
          <TableRow key={p.name}>
            <TableCell className="text-left">{p.nickname || p.name}</TableCell>
            <TableCell className="text-right tabular-nums">{n2(p.betweenness_centrality)}</TableCell>
            <TableCell className="text-right tabular-nums">{n2(p.eigenvector_centrality)}</TableCell>
            <TableCell className="text-right tabular-nums">{n2(p.clustering_coefficient)}</TableCell>
          </TableRow>
        ));
      return (
        <div key={t} className="card">
          <div className="flex items-center gap-2 font-bold mb-2">
            <span className="inline-block w-[11px] h-[11px] rounded-full" style={{ background: col(t, teams) }} />
            {t}
          </div>
          <div className="statgrid">
            <StatCard k="Grund" v={cen.centrality_percentage == null ? "-" : cen.centrality_percentage.toFixed(0) + "%"} />
            <StatCard k="Style" v={esc(cen.style || "-")} />
            <StatCard k="Weakest link" v={esc((wl as { nickname?: string; player?: string }).nickname || (wl as { nickname?: string; player?: string }).player || "-")} />
          </div>
          <h4 className="text-xs uppercase tracking-wider text-[var(--color-accent,#6366f1)] font-bold mt-3 mb-1">Centrality (top by betweenness)</h4>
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
          <p className="text-xs text-[var(--color-muted,#93a3ba)] mt-2">
            {((wl as { reasons?: string[] }).reasons || []).map(esc).join(" \u00b7 ")}
          </p>
        </div>
      );
    });

  // Tactical cards
  const tacCards = teams
    .map((t, i) => {
      const net = per[i].net;
      const tm = per[i].tMap;
      const ins = per[i].ins;
      const zc = per[i].zc;
      const c = (cmp.teams || {})[t] || {};

      const P = net.players;
      const ys = P.map((p) => p.avg_y);
      const xs = P.map((p) => p.avg_x);
      const shWidth = Math.max(...ys) - Math.min(...ys);
      const shDepth = Math.max(...xs) - Math.min(...xs);
      const tilt = (c.field_tilt as { field_tilt?: number } | undefined)?.field_tilt;
      const ppda = (c.ppda as { ppda?: number } | undefined)?.ppda;

      return (
        <div key={t} className="card">
          <div className="flex items-center gap-2 font-bold mb-2">
            <span className="inline-block w-[11px] h-[11px] rounded-full" style={{ background: col(t, teams) }} />
            {t}
          </div>
          <div className="statgrid">
            <StatCard k="PPDA" v={ppda == null ? "-" : n1(ppda)} />
            <StatCard k="Field tilt" v={tilt == null ? "-" : tilt.toFixed(0) + "%"} />
            <StatCard k="Shape W/D" v={shWidth.toFixed(0) + "/" + shDepth.toFixed(0)} />
            <StatCard k="Progressive" v={String(zc.progressive_passes)} />
          </div>
          <h4 className="text-xs uppercase tracking-wider text-[var(--color-accent,#6366f1)] font-bold mt-3 mb-1">25-zone map</h4>
          <HeatmapSVG zones={tm.zones} />
          <h4 className="text-xs uppercase tracking-wider text-[var(--color-accent,#6366f1)] font-bold mt-3 mb-1">Direction sonar</h4>
          <SonarSVG counts={ins.pass_directions?.counts} team={t} teams={teams} />
        </div>
      );
    });

  // Timeline strip
  const strip = (tl.periods || []).map((p, i) => {
    let lead = teams[0],
      best = -1;
    teams.forEach((t) => {
      const q = p.teams?.[t]?.possession ?? 0;
      if (q > best) {
        best = q;
        lead = t;
      }
    });
    return (
      <div
        key={i}
        className="flex-1 rounded-t-[3px] min-w-[4px]"
        title={p.label}
        style={{
          height: `${20 + 0.8 * best}%`,
          background: col(lead, teams),
        }}
      />
    );
  });

  // Shot cards
  const shotCards = teams
    .map((t, i) => {
      const rows = (per[i].shots.players || []).slice(0, 6).map((p) => (
        <TableRow key={p.player}>
          <TableCell className="text-left">{p.nickname || p.player}</TableCell>
          <TableCell className="text-right tabular-nums">{p.shots}</TableCell>
          <TableCell className="text-right tabular-nums">{p.goals}</TableCell>
          <TableCell className="text-right tabular-nums">{n2(p.xg)}</TableCell>
          <TableCell
            className="text-right tabular-nums"
            style={{
              color: p.xg_difference >= 0 ? "var(--color-good, #22c55e)" : "var(--color-bad, #ef4444)",
            }}
          >
            {p.xg_difference >= 0 ? "+" : ""}
            {n2(p.xg_difference)}
          </TableCell>
        </TableRow>
      ));
      return (
        <div key={t} className="card">
          <div className="flex items-center gap-2 font-bold mb-2">
            <span className="inline-block w-[11px] h-[11px] rounded-full" style={{ background: col(t, teams) }} />
            {t} shots
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-left">Player</TableHead>
                <TableHead className="text-right">Sh</TableHead>
                <TableHead className="text-right">G</TableHead>
                <TableHead className="text-right">xG</TableHead>
                <TableHead className="text-right">xG diff</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>{rows}</TableBody>
          </Table>
        </div>
      );
    });

  // Head-to-head table
  const h2hRows = teams
    .map((t, i) => {
      const c = (cmp.teams || {})[t] || {};
      const mm = per[i].net.metrics;
      const wl = per[i].net.weakest_link?.weakest_link || {};
      const ppda = (c.ppda as { ppda?: number } | undefined)?.ppda;
      const tilt = (c.field_tilt as { field_tilt?: number } | undefined)?.field_tilt;
      const xt = (c as { xt?: number }).xt;
      return (
        <TableRow key={t}>
          <TableCell className="text-left">
            <span className="inline-block w-[11px] h-[11px] rounded-full mr-1" style={{ background: col(t, teams) }} />
            {t}
          </TableCell>
          <TableCell className="text-right tabular-nums">{(c as { passes?: number }).passes ?? "-"}</TableCell>
          <TableCell className="text-right tabular-nums">{(mm.density * 100).toFixed(0)}%</TableCell>
          <TableCell className="text-left">{esc(mm.hub || mm.hub_player || "-")}</TableCell>
          <TableCell className="text-right tabular-nums">{ppda == null ? "-" : n1(ppda)}</TableCell>
          <TableCell className="text-right tabular-nums">{tilt == null ? "-" : tilt.toFixed(0) + "%"}</TableCell>
          <TableCell className="text-right tabular-nums">{n2(xt)}</TableCell>
          <TableCell className="text-left">{esc((wl as { nickname?: string }).nickname || "-")}</TableCell>
        </TableRow>
      );
    });

  return (
    <>
      <div className="card">
        <h3 className="text-sm font-bold flex justify-between items-center gap-3 mb-1">
          <span>Full report - the complete analysis</span>
          <button id="printBtn" className="px-4 py-2 rounded-lg font-bold text-sm cursor-pointer border-none text-white" style={{ background: "var(--color-accent, #6366f1)" }} onClick={() => window.print()}>
            Print / Save as PDF
          </button>
        </h3>
        <p>
          <b>{esc((m as MatchInfo).home_team || "")} vs {esc((m as MatchInfo).away_team || "")}</b> -{" "}
          {esc((m as MatchInfo).competition || "")},{" "}
          {esc((m as MatchInfo).date_display || match)}.
        </p>
      </div>

      <div className="card">
        <h4 className="text-xs uppercase tracking-wider text-[var(--color-accent,#6366f1)] font-bold mb-2">1. Executive summary</h4>
        <VerdictCard v={v as Verdict} />
        <Table className="mt-3">
          <TableHeader>
            <TableRow>
              <TableHead className="text-left">Team</TableHead>
              <TableHead className="text-right">Passes</TableHead>
              <TableHead className="text-right">Density</TableHead>
              <TableHead className="text-left">Hub</TableHead>
              <TableHead className="text-right">PPDA</TableHead>
              <TableHead className="text-right">Field tilt</TableHead>
              <TableHead className="text-right">xT</TableHead>
              <TableHead className="text-left">Weakest link</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>{h2hRows}</TableBody>
        </Table>
      </div>

      <div className="card">
        <h4 className="text-xs uppercase tracking-wider text-[var(--color-accent,#6366f1)] font-bold mb-2">2. Passing networks</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-[18px]">{netCards}</div>
      </div>

      <div className="card">
        <h4 className="text-xs uppercase tracking-wider text-[var(--color-accent,#6366f1)] font-bold mb-2">3. Centrality &amp; roles</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-[18px]">{cenCards}</div>
      </div>

      <div className="card">
        <h4 className="text-xs uppercase tracking-wider text-[var(--color-accent,#6366f1)] font-bold mb-2">4. Tactical geography</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-[18px]">{tacCards}</div>
      </div>

      <div className="card">
        <h4 className="text-xs uppercase tracking-wider text-[var(--color-accent,#6366f1)] font-bold mb-2">5. Match story</h4>
        <div className="flex gap-[2px] h-[52px] items-end">{strip}</div>
        <h4 className="text-xs uppercase tracking-wider text-[var(--color-accent,#6366f1)] font-bold mt-3 mb-2">Goals - build-up xT trails</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-[18px]">
          {(goals.goals || []).length > 0
            ? goals.goals!.map((g, i) => <GoalPitch key={i} g={g} col={col(g.team, teams)} />)
            : <p className="text-xs text-[var(--color-muted,#93a3ba)]">No goals in the data.</p>}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-[18px] mt-3">{shotCards}</div>
      </div>

      <div className="card">
        <h4 className="text-xs uppercase tracking-wider text-[var(--color-accent,#6366f1)] font-bold mb-2">6. How to read it</h4>
        <p className="text-xs text-[var(--color-muted,#93a3ba)]">
          The verdict&apos;s justice score (25 + 18.75 per metric the winner led, out of
          xG / xT / possession / passes) says how well the result matched the balance
          of play. A dominant network (high density, distributed hub) with strong
          pressing (low PPDA) and territory (high field tilt) that agrees with the
          scoreline is a deserved win; when they disagree, it is a smash-and-grab.
        </p>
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

function n1(x: number | null | undefined) {
  return x == null ? "-" : Number(x).toFixed(1);
}
