"use client";

import { useEffect, useState } from "react";
import type { TimelineData, GoalsData, ShotsData } from "@/types";
import { fetchTimeline, fetchGoals, fetchShots } from "@/lib/api";
import VerdictCard from "./VerdictCard";
import GoalPitch from "./GoalPitch";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";

export default function Step5Story({
  match,
  teams,
}: {
  match: string;
  teams: string[];
}) {
  const [tl, setTl] = useState<TimelineData | null>(null);
  const [goals, setGoals] = useState<GoalsData | null>(null);
  const [shots, setShots] = useState<(ShotsData | null)[]>([null, null]);
  const [error, setError] = useState("");

  useEffect(() => {
    setTl(null);
    setGoals(null);
    setShots([null, null]);
    setError("");
    (async () => {
      try {
        const [t, g, ...s] = await Promise.all([
          fetchTimeline(match),
          fetchGoals(match),
          ...teams.map((t) => fetchShots(match, t)),
        ]);
        setTl(t);
        setGoals(g);
        setShots(s);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Unknown error");
      }
    })();
  }, [match, teams]);

  if (error) return <p className="text-red-400 text-sm">Error: {error}</p>;
  if (!tl || !goals || !shots[0] || !shots[1]) {
    return (
      <p className="text-[var(--color-muted,#93a3ba)] text-sm py-2">
        Computing...
      </p>
    );
  }

  const v = tl.verdict || {};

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
        title={`${p.label}: ${lead} ${best.toFixed(0)}%`}
        style={{
          height: `${20 + 0.8 * best}%`,
          background: col(lead, teams),
        }}
      />
    );
  });

  const shifts = (tl.insights?.momentum_shifts as unknown[])?.length ?? 0;

  return (
    <>
      <div className="card">
        <h3 className="text-sm font-bold mb-2">
          The match story &amp; verdict
        </h3>
        <VerdictCard v={v} />
      </div>

      <div className="card">
        <h4 className="text-xs uppercase tracking-wider text-[var(--color-accent,#6366f1)] font-bold mb-2">
          Timeline (5-minute windows, coloured by who led)
        </h4>
        <div className="flex gap-[2px] h-[52px] items-end">{strip}</div>
        <p className="text-xs text-[var(--color-muted,#93a3ba)] mt-2">
          {shifts} momentum shift{shifts === 1 ? "" : "s"} across the match.
        </p>
      </div>

      <div className="card">
        <h3 className="text-sm font-bold mb-2">Goals - build-up xT trails</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-[18px]">
          {(goals.goals || []).length > 0 ? (
            goals.goals!.map((g, i) => (
              <GoalPitch key={i} g={g} col={col(g.team, teams)} />
            ))
          ) : (
            <p className="text-xs text-[var(--color-muted,#93a3ba)]">
              No goals in the data.
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-[18px]">
        {teams.map((t, i) => {
          const rows = (shots[i]?.players || []).slice(0, 6).map((p) => (
            <TableRow key={p.player}>
              <TableCell className="text-left">
                {p.nickname || p.player}
              </TableCell>
              <TableCell className="text-right tabular-nums">{p.shots}</TableCell>
              <TableCell className="text-right tabular-nums">{p.goals}</TableCell>
              <TableCell className="text-right tabular-nums">
                {n2(p.xg)}
              </TableCell>
              <TableCell
                className="text-right tabular-nums"
                style={{
                  color:
                    p.xg_difference >= 0
                      ? "var(--color-good, #22c55e)"
                      : "var(--color-bad, #ef4444)",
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
                <span
                  className="inline-block w-[11px] h-[11px] rounded-full"
                  style={{ background: col(t, teams) }}
                />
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
        })}
      </div>
    </>
  );
}

function col(team: string, teams: string[]) {
  return team === (teams[0] || "") ? "var(--color-home)" : "var(--color-away)";
}

function n2(x: number | null | undefined) {
  return x == null ? "-" : Number(x).toFixed(2);
}
