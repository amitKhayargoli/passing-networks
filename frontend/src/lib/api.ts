"use client";

import type {
  Command,
  MatchInfo,
  NetworkData,
  TacticalData,
  TacticalMap,
  ZoneConnections,
  Insights,
  CompareData,
  TimelineData,
  GoalsData,
  ShotsData,
} from "@/types";

// Simple in-memory cache keyed by JSON.stringify(cmd)
const cache = new Map<string, unknown>();

export async function api<T = unknown>(cmd: Command): Promise<T> {
  const key = JSON.stringify(cmd);
  const cached = cache.get(key);
  if (cached !== undefined) return cached as T;

  const res = await fetch("/api/predict", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: key,
  });
  const data = (await res.json()) as T;
  cache.set(key, data);
  return data;
}

export function bustCache() {
  cache.clear();
}

// Convenience wrappers
export async function fetchMatches() {
  const d = await api<{ matches: MatchInfo[] }>({ command: "matches" });
  return d.matches || [];
}

export async function fetchTeams(matchDate: string) {
  const d = await api<{ teams: string[] }>({ command: "teams", match_date: matchDate });
  return d.teams || [];
}

export async function fetchNetwork(matchDate: string, team: string) {
  return api<NetworkData>({ command: "network", match_date: matchDate, team });
}

export async function fetchTactical(matchDate: string, team: string) {
  return api<TacticalData>({ command: "tactical", match_date: matchDate, team });
}

export async function fetchTacticalMap(matchDate: string, team: string) {
  return api<TacticalMap>({ command: "tactical_map", match_date: matchDate, team });
}

export async function fetchInsights(matchDate: string, team: string) {
  return api<Insights>({ command: "insights", match_date: matchDate, team });
}

export async function fetchZoneConnections(matchDate: string, team: string) {
  return api<ZoneConnections>({ command: "zone_connections", match_date: matchDate, team });
}

export async function fetchCompare(matchDate: string) {
  return api<CompareData>({ command: "compare", match_date: matchDate });
}

export async function fetchTimeline(matchDate: string) {
  return api<TimelineData>({ command: "timeline", match_date: matchDate });
}

export async function fetchGoals(matchDate: string) {
  return api<GoalsData>({ command: "goals", match_date: matchDate });
}

export async function fetchShots(matchDate: string, team: string) {
  return api<ShotsData>({ command: "shots", match_date: matchDate, team });
}

export async function uploadCSV(
  csvText: string,
  matchName: string
): Promise<{ status: string; added: unknown[] }> {
  const res = await fetch("/api/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ match_name: matchName, csv_text: csvText }),
  });
  return res.json();
}

export async function uploadXLSX(
  buffer: ArrayBuffer,
  filename: string
): Promise<{ status: string; added: unknown[] }> {
  const buf = new Uint8Array(buffer);
  let bin = "";
  for (let i = 0; i < buf.length; i += 8192) {
    bin += String.fromCharCode.apply(
      null,
      Array.from(buf.subarray(i, i + 8192))
    );
  }
  const b64 = btoa(bin);
  const res = await fetch("/api/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ xlsx_b64: b64, filename }),
  });
  return res.json();
}
