"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import type { MatchInfo } from "@/types";
import {
  fetchMatches,
  fetchTeams,
  uploadCSV,
  uploadXLSX,
  bustCache,
} from "@/lib/api";
import Step1Load from "@/components/Step1Load";
import Step2Network from "@/components/Step2Network";
import Step3Centrality from "@/components/Step3Centrality";
import Step4Tactical from "@/components/Step4Tactical";
import Step5Story from "@/components/Step5Story";
import Step6Report from "@/components/Step6Report";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ThemeToggle from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";

const STEPS = [
  { n: 1, label: "Load" },
  { n: 2, label: "Network" },
  { n: 3, label: "Centrality" },
  { n: 4, label: "Tactical" },
  { n: 5, label: "Match Story" },
  { n: 6, label: "Report" },
];

export default function Home() {
  const [matches, setMatches] = useState<MatchInfo[]>([]);
  const [matchDate, setMatchDate] = useState("");
  const [matchInfo, setMatchInfo] = useState<MatchInfo | null>(null);
  const [teams, setTeams] = useState<string[]>([]);
  const [step, setStep] = useState(1);
  const [uploadMsg, setUploadMsg] = useState("");
  const [uploadType, setUploadType] = useState<"ok" | "err" | "">("");
  const [competitionFilter, setCompetitionFilter] = useState("");
  const reportReadyRef = useRef<(() => void) | null>(null);

  // Initialize matches
  useEffect(() => {
    fetchMatches().then((m) => setMatches(m));
  }, []);

  // Extract unique competitions sorted alphabetically
  const competitions = [...new Set(matches.map((m) => m.competition).filter(Boolean))].sort();

  // Filter matches by selected competition
  const filteredMatches = !competitionFilter
    ? matches
    : matches.filter((m) => m.competition === competitionFilter);

  // Reset match selection if current match no longer in filtered list
  useEffect(() => {
    if (matchDate && competitionFilter) {
      const stillVisible = matches.find(
        (m) => m.date === matchDate && m.competition === competitionFilter
      );
      if (!stillVisible) {
        setMatchDate("");
        setMatchInfo(null);
        setTeams([]);
        setStep(1);
      }
    }
  }, [matches, matchDate, competitionFilter]);

  const handleMatchChange = useCallback(
    async (date: string | null) => {
      const d = date || "";
      const info = matches.find((m) => m.date === d) || null;
      setMatchDate(d);
      setMatchInfo(info);
      if (!d) {
        setTeams([]);
        setStep(1);
        return;
      }
      const t = await fetchTeams(d);
      setTeams(t);
      setStep(1);
    },
    [matches],
  );

  const handleUpload = useCallback(async () => {
    const fileInput = document.getElementById("csvfile") as HTMLInputElement;
    const file = fileInput?.files?.[0];
    if (!file) {
      setUploadMsg("Choose a CSV or Excel file first.");
      setUploadType("err");
      return;
    }

    const isXlsx = /\.xlsx?$/i.test(file.name);
    setUploadMsg("Uploading " + file.name + "...");
    setUploadType("");

    try {
      let result: { status: string; added: unknown[]; error?: string };
      if (isXlsx) {
        result = await uploadXLSX(await file.arrayBuffer(), file.name);
      } else {
        const nameInput = document.getElementById(
          "csvname",
        ) as HTMLInputElement;
        const name =
          nameInput?.value?.trim() || file.name.replace(/\.csv$/i, "");
        result = await uploadCSV(await file.text(), name);
      }

      if (result.error) {
        setUploadMsg("Upload failed: " + result.error);
        setUploadType("err");
        return;
      }

      const added = result.added || [];
      if (!added.length) {
        setUploadMsg("Nothing added.");
        setUploadType("err");
        return;
      }

      // Reload matches and select the first new one
      bustCache();
      const updatedMatches = await fetchMatches();
      setMatches(updatedMatches);
      const firstAdded = added[0] as { match_date: string };
      const newInfo =
        updatedMatches.find((m) => m.date === firstAdded.match_date) || null;
      setMatchDate(firstAdded.match_date);
      setMatchInfo(newInfo);
      const t = await fetchTeams(firstAdded.match_date);
      setTeams(t);
      setStep(1);
      setUploadMsg(
        `Added ${added.length} match${added.length === 1 ? "" : "es"}: ${added
          .map((a: unknown) => (a as { match_date: string }).match_date)
          .join(", ")}. Selected the first below.`,
      );
      setUploadType("ok");
    } catch (e: unknown) {
      setUploadMsg(
        "Upload error: " + (e instanceof Error ? e.message : "Unknown error"),
      );
      setUploadType("err");
    }
  }, []);

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  const stepsEnabled = matchDate !== "";

  function renderStep() {
    if (!matchDate) {
      return (
        <Step1Load
          info={null}
          match=""
          uploadMsg={uploadMsg}
          uploadType={uploadType}
          onUpload={handleUpload}
        />
      );
    }
    switch (step) {
      case 1:
        return (
          <Step1Load
            info={matchInfo}
            match={matchDate}
            uploadMsg={uploadMsg}
            uploadType={uploadType}
            onUpload={handleUpload}
          />
        );
      case 2:
        return <Step2Network match={matchDate} teams={teams} />;
      case 3:
        return <Step3Centrality match={matchDate} teams={teams} />;
      case 4:
        return <Step4Tactical match={matchDate} teams={teams} />;
      case 5:
        return <Step5Story match={matchDate} teams={teams} />;
      case 6:
        return (
          <Step6Report
            match={matchDate}
            teams={teams}
            info={matchInfo}
            onReady={() => {
              const btn = document.getElementById("printBtn");
              if (btn) btn.onclick = handlePrint;
            }}
          />
        );
      default:
        return null;
    }
  }

  return (
    <>
      {/* Header */}
      <header className="px-6 pt-5 pb-1 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-extrabold m-0">
            Passing Networks{" "}
            <span className="text-[var(--color-muted,#93a3ba)] font-medium">
              Studio
            </span>
          </h1>
          <p className="text-[13px] text-[var(--color-muted,#93a3ba)] mt-1 max-w-[760px]">
            Build and analyse a full passing network from real match data -
            network, centrality, tactical maps and the match story, end to end.
          </p>
        </div>
        <ThemeToggle />
      </header>

      {/* Bar */}
      <section className="flex gap-[18px] items-center flex-wrap px-6 py-3">
        <label className="text-xs text-[var(--color-muted,#93a3ba)] flex flex-col gap-[3px]">
          Competition
          <Select value={competitionFilter} onValueChange={(v) => setCompetitionFilter(v || "")}>
            <SelectTrigger className="w-[220px] bg-[var(--color-panel,#161d2b)] text-[var(--color-ink,#e6edf6)] border-[var(--color-line,#2a3547)] data-placeholder:text-[var(--color-muted,#93a3ba)] h-9">
              <SelectValue placeholder="All competitions" />
            </SelectTrigger>
            <SelectContent className="bg-[var(--color-panel,#161d2b)] text-[var(--color-ink,#e6edf6)] border-[var(--color-line,#2a3547)] min-w-[250px] w-auto">
              <SelectItem
                value=""
                className="focus:bg-[var(--color-panel2,#1d2636)] focus:text-[var(--color-ink,#e6edf6)]"
              >
                All competitions
              </SelectItem>
              {competitions.map((c) => (
                <SelectItem
                  key={c}
                  value={c}
                  className="focus:bg-[var(--color-panel2,#1d2636)] focus:text-[var(--color-ink,#e6edf6)]"
                >
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>

        <label className="text-xs text-[var(--color-muted,#93a3ba)] flex flex-col gap-[3px]">
          Match
          <Select
            value={matchDate}
            onValueChange={handleMatchChange}
          >
            <SelectTrigger className="w-[340px] bg-[var(--color-panel,#161d2b)] text-[var(--color-ink,#e6edf6)] border-[var(--color-line,#2a3547)] data-placeholder:text-[var(--color-muted,#93a3ba)] h-9">
              <SelectValue placeholder="Select a match..." />
            </SelectTrigger>
            <SelectContent className="bg-[var(--color-panel,#161d2b)] text-[var(--color-ink,#e6edf6)] border-[var(--color-line,#2a3547)] max-h-[300px] min-w-[500px] w-auto">
              {filteredMatches.length > 0 ? (
                filteredMatches.map((m) => (
                  <SelectItem
                    key={m.date}
                    value={m.date}
                    className="focus:bg-[var(--color-panel2,#1d2636)] focus:text-[var(--color-ink,#e6edf6)]"
                  >
                    {m.home_team} vs {m.away_team} - {m.competition} (
                    {m.date_display || m.date})
                  </SelectItem>
                ))
              ) : (
                <div className="px-2 py-4 text-xs text-center text-muted-foreground">
                  No matches found
                </div>
              )}
            </SelectContent>
          </Select>
        </label>

        {/* Team legend */}
        {teams.length > 0 && (
          <div className="flex gap-3.5 items-center text-xs text-[var(--color-muted,#93a3ba)] ml-auto">
            {teams.map((t) => (
              <span key={t}>
                <span
                  className="inline-block w-[11px] h-[11px] rounded-full mr-1 align-middle"
                  style={{
                    background: t === teams[0] ? "var(--color-home)" : "var(--color-away)",
                  }}
                />
                {t}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Steps nav */}
      <nav className="steps-nav flex gap-1.5 px-6 pt-1.5 flex-wrap">
        {STEPS.map((s) => (
          <Button
            key={s.n}
            variant={step === s.n ? "default" : "outline"}
            size="sm"
            disabled={!stepsEnabled && s.n !== 1}
            onClick={() => setStep(s.n)}
            className="rounded-t-lg rounded-b-none border-b-0 text-xs font-semibold"
          >
            {s.n} &middot; {s.label}
          </Button>
        ))}
      </nav>

      {/* Main content */}
      <main className="px-6 pb-8 pt-4">{renderStep()}</main>
    </>
  );
}
