"use client";

import type { MatchInfo } from "@/types";
import StatCard from "./StatCard";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const REQUIRED_COLS = ["team_name", "event_type", "minute"];

export default function Step1Load({
  info,
  match,
  uploadMsg,
  uploadType,
  onUpload,
}: {
  info: MatchInfo | null;
  match: string;
  uploadMsg: string;
  uploadType: "ok" | "err" | "";
  onUpload: () => void;
}) {
  const m = info;

  return (
    <div className="space-y-4">
      {/* Upload Card - always visible */}
      <Card>
        <CardHeader>
          <CardTitle>
            {m ? "Add another match" : "Add your own match"}
          </CardTitle>
          <CardDescription>
            Upload StatsBomb-format event data. A single{" "}
            <code className="text-xs font-mono">.csv</code> adds one match; a
            multi-sheet Excel workbook (<code className="text-xs font-mono">.xlsx</code>)
            adds <strong>every sheet as its own match</strong>.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-col gap-1.5 flex-1 min-w-[200px]">
              <label className="text-xs text-muted-foreground font-medium">
                File
              </label>
              <Input
                type="file"
                id="csvfile"
                accept=".csv,.xlsx"
                className="file:text-foreground file:cursor-pointer h-9"
              />
            </div>
            <div className="flex flex-col gap-1.5 w-[140px]">
              <label className="text-xs text-muted-foreground font-medium">
                Name (CSV only)
              </label>
              <Input
                type="text"
                id="csvname"
                placeholder="Match name"
                className="h-9"
              />
            </div>
            <Button variant="default" onClick={onUpload} className="h-9">
              Upload
            </Button>
          </div>

          {/* Upload message */}
          {uploadMsg && (
            <p
              className={`text-xs mt-3 ${
                uploadType === "ok"
                  ? "text-[var(--color-good,#22c55e)]"
                  : uploadType === "err"
                  ? "text-[var(--color-bad,#ef4444)]"
                  : "text-muted-foreground"
              }`}
            >
              {uploadMsg}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Match info - only when a match is loaded */}
      {m && (
        <>
          {/* Match Details Card */}
          <Card>
            <CardHeader>
              <CardTitle>
                {esc(m.home_team || "")}{" "}
                <span className="text-muted-foreground font-normal">vs</span>{" "}
                {esc(m.away_team || "")}
              </CardTitle>
              <CardDescription>
                {esc(m.competition || "")} &middot;{" "}
                {esc(m.date_display || match)} &middot; {m.events || "?"} events
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="statgrid">
                <StatCard k="Home" v={esc(m.home_team || "-")} />
                <StatCard k="Away" v={esc(m.away_team || "-")} />
                <StatCard k="Events" v={String(m.events || "-")} />
                <StatCard k="Teams" v="2" />
              </div>
              <p className="text-xs text-muted-foreground mt-3">
                Move through the six steps above. Every module runs on this
                match&apos;s real event data; steps 2–4 show both teams side by
                side.
              </p>
            </CardContent>
          </Card>

          {/* Columns Reference Card */}
          <Card>
            <CardHeader>
              <CardTitle>Columns reference</CardTitle>
              <CardDescription>
                The three highlighted columns are required (
                <code className="text-xs font-mono">team_name</code>,{" "}
                <code className="text-xs font-mono">event_type</code>,{" "}
                <code className="text-xs font-mono">minute</code>
                ); the rest unlock the full analysis (network positions, passes,
                pressing, xT).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <h4 className="text-xs uppercase tracking-wider text-primary font-bold mb-2">
                Columns (the bundled matches use these)
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {(m.columns || REQUIRED_COLS).map((c) => (
                  <Badge
                    key={c}
                    variant={
                      REQUIRED_COLS.includes(c) ? "default" : "outline"
                    }
                    className={
                      REQUIRED_COLS.includes(c)
                        ? "font-bold"
                        : ""
                    }
                  >
                    {esc(c)}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function esc(s: string | null | undefined): string {
  if (!s) return "";
  return String(s).replace(/[&<>]/g, (c) =>
    c === "&" ? "&amp;" : c === "<" ? "&lt;" : "&gt;"
  );
}
