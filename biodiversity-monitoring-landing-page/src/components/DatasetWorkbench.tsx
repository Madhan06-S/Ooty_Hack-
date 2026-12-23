import { useMemo, useRef, useState } from "react";
import {
  DatasetValidationError,
  validateAndSolveDataset,
  type AnalyzedDatasetResult,
  type Region,
} from "../lib/datasetAnalyzer";
import { cn } from "../utils/cn";
import { MediaAnalyzerPanel } from "./MediaAnalyzerPanel";

type ResultTab = "overview" | "species" | "challenges" | "audit" | "media";
type ReviewStatus =
  | "Needs review"
  | "Under investigation"
  | "Confirmed known species"
  | "Unresolved"
  | "Rejected as noise";

const REVIEW_OPTIONS: ReviewStatus[] = [
  "Needs review",
  "Under investigation",
  "Confirmed known species",
  "Unresolved",
  "Rejected as noise",
];

function pct(v: number | null | undefined, digits = 1): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "N/A";
  return `${(v * 100).toFixed(digits)}%`;
}

function dec(v: number | null | undefined, digits = 4): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "N/A";
  return v.toFixed(digits);
}

export function DatasetWorkbench() {
  const [datasetName, setDatasetName] = useState("nilgiris-eval-01");
  const [budgetLimit, setBudgetLimit] = useState(30);
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [errorInfo, setErrorInfo] = useState<DatasetValidationError | string | null>(null);
  const [result, setResult] = useState<AnalyzedDatasetResult | null>(null);
  const [activeTab, setActiveTab] = useState<ResultTab>("overview");

  // Interactive filters inside results
  const [guildFilter, setGuildFilter] = useState<string>("ALL");
  const [regionFilter, setRegionFilter] = useState<"ALL" | Region>("ALL");
  const [siteQuery, setSiteQuery] = useState("");
  const [reviewMap, setReviewMap] = useState<Record<string, ReviewStatus>>({});

  const folderInputRef = useRef<HTMLInputElement>(null);
  const filesInputRef = useRef<HTMLInputElement>(null);

  const runFiles = async (files: FileList | File[] | null) => {
    const arr = files ? Array.from(files) : [];
    if (!arr.length) return;
    setBusy(true);
    setErrorInfo(null);
    try {
      const analyzed = await validateAndSolveDataset(arr, datasetName, budgetLimit);
      setResult(analyzed);
      setActiveTab("overview");
      setGuildFilter("ALL");
      setRegionFilter("ALL");
      setSiteQuery("");
      setReviewMap({});
    } catch (err) {
      if (err instanceof DatasetValidationError) {
        setErrorInfo(err);
      } else {
        setErrorInfo(err instanceof Error ? err.message : "Upload failed validation.");
      }
    } finally {
      setBusy(false);
    }
  };

  const resetToEmpty = () => {
    setResult(null);
    setErrorInfo(null);
    setReviewMap({});
    if (folderInputRef.current) folderInputRef.current.value = "";
    if (filesInputRef.current) filesInputRef.current.value = "";
  };

  const uniqueGuilds = useMemo(() => {
    if (!result) return [];
    return Array.from(new Set(result.speciesBreakdown.map((s) => s.guild)));
  }, [result]);

  const filteredSpecies = useMemo(() => {
    if (!result) return [];
    if (guildFilter === "ALL") return result.speciesBreakdown;
    return result.speciesBreakdown.filter((s) => s.guild === guildFilter);
  }, [result, guildFilter]);

  const filteredAuditSites = useMemo(() => {
    if (!result) return [];
    const q = siteQuery.trim().toLowerCase();
    return result.auditSites.filter((s) => {
      if (regionFilter !== "ALL" && s.region !== regionFilter) return false;
      if (q && !s.site_id.toLowerCase().includes(q) && !s.reason.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [result, regionFilter, siteQuery]);

  const exportCsvReport = () => {
    if (!result) return;
    const headers = [
      "rank",
      "site_id",
      "region",
      "elevation_m",
      "audit_cost",
      "priority_score",
      "value_per_cost",
      "selected_for_audit",
      "reason",
    ];
    const lines = [
      headers.join(","),
      ...result.auditSites.map((s) =>
        [
          s.rank,
          s.site_id,
          s.region,
          s.elevation_m,
          s.audit_cost,
          s.priority_score,
          s.value_per_cost,
          s.selected_for_audit,
          `"${s.reason.replace(/"/g, '""')}"`,
        ].join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${result.datasetName.replace(/\s+/g, "_")}_audit_report.csv`;
    a.click();
  };

  return (
    <section id="workbench" className="border-t border-ink/12 bg-mist py-20 md:py-28">
      <div className="shell">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-[44rem]">
            <p className="type-note font-semibold tracking-wide text-tape-deep uppercase">
              Isolated Dataset Workspace · Empty Until Upload
            </p>
            <h2 className="type-title mt-2">
              Upload your dataset. Inspect model accuracy, species types &amp; field challenges.
            </h2>
            <p className="type-lead mt-3 text-soft">
              Previous datasets are cleared by default so every result below belongs strictly to the files you upload.
            </p>
          </div>
          {result && (
            <div className="flex flex-wrap gap-2.5">
              {result.auditSites.length > 0 && (
                <button type="button" onClick={exportCsvReport} className="btn btn-line bg-paper">
                  Export Audit CSV
                </button>
              )}
              <button type="button" onClick={resetToEmpty} className="btn btn-tape">
                Clear dataset (Reset to empty)
              </button>
            </div>
          )}
        </div>

        {/* Upload Dropzone & Controls */}
        <div className="mt-10 rounded-[0.55rem] border border-ink/15 bg-paper p-6 md:p-8">
          <div className="grid gap-4 md:grid-cols-[1fr_11rem_auto_auto] md:items-end">
            <div>
              <label htmlFor="ds-name" className="block text-xs font-semibold tracking-wide text-soft uppercase">
                Dataset / Folder Label
              </label>
              <input
                id="ds-name"
                type="text"
                value={datasetName}
                onChange={(e) => setDatasetName(e.target.value)}
                className="mt-1.5 w-full rounded-[0.4rem] border border-ink/20 bg-mist/60 px-3.5 py-2.5 font-mono text-sm text-ink focus:border-ink focus:outline-none"
                placeholder="nilgiris-eval-01"
              />
            </div>

            <div>
              <label htmlFor="ds-budget" className="block text-xs font-semibold tracking-wide text-soft uppercase">
                Audit Budget (Units)
              </label>
              <input
                id="ds-budget"
                type="number"
                min={5}
                max={200}
                value={budgetLimit}
                onChange={(e) => setBudgetLimit(Math.max(5, Number(e.target.value) || 30))}
                className="mt-1.5 w-full rounded-[0.4rem] border border-ink/20 bg-mist/60 px-3.5 py-2.5 font-mono text-sm text-ink focus:border-ink focus:outline-none"
              />
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => folderInputRef.current?.click()}
              className="btn btn-tape"
            >
              {busy ? "Validating & Solving..." : "Upload Dataset Folder"}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => filesInputRef.current?.click()}
              className="btn btn-line"
            >
              Select CSV Files
            </button>
          </div>

          <input
            ref={folderInputRef}
            type="file"
            multiple
            // @ts-expect-error webkitdirectory is supported across Chromium/Safari/Firefox
            webkitdirectory=""
            className="hidden"
            onChange={(e) => void runFiles(e.target.files)}
          />
          <input
            ref={filesInputRef}
            type="file"
            multiple
            accept=".csv"
            className="hidden"
            onChange={(e) => void runFiles(e.target.files)}
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              void runFiles(e.dataTransfer.files);
            }}
            className={cn(
              "mt-5 rounded-[0.45rem] border border-dashed px-6 py-7 text-center transition-colors",
              dragOver ? "border-tape bg-tape/10" : "border-ink/25 bg-mist/50"
            )}
          >
            <p className="font-semibold text-ink">
              Drag &amp; drop CSV files here, or pick a dataset folder above
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2 font-mono text-xs text-soft">
              <span className="rounded bg-paper px-2.5 py-1 border border-ink/12">
                Raw Bundle: sites.csv · species.csv · surveys.csv · detector_outputs.csv · habitat_by_wave.csv (+ reference_occupancy.csv)
              </span>
              <span className="rounded bg-paper px-2.5 py-1 border border-ink/12">
                Or: unified_manifest.csv / ecological_trends.csv / audit_site_plan.csv
              </span>
            </div>
          </div>

          {/* Explicit Validation Failure Alert */}
          {errorInfo && (
            <div
              role="alert"
              className="mt-5 rounded-[0.45rem] border border-tape-deep/40 bg-tape/12 p-5 text-ink"
            >
              <div className="font-semibold text-tape-deep">Dataset Validation Failed</div>
              <p className="mt-1 text-sm">
                {typeof errorInfo === "string" ? errorInfo : errorInfo.message}
              </p>
              {typeof errorInfo !== "string" && (
                <div className="mt-3 grid gap-2 text-xs md:grid-cols-2">
                  <div className="rounded bg-paper/90 p-3 font-mono">
                    <strong>Files detected:</strong>{" "}
                    {errorInfo.detectedFiles.length ? errorInfo.detectedFiles.join(", ") : "None"}
                  </div>
                  <div className="rounded bg-paper/90 p-3 font-mono">
                    <strong>Missing required files:</strong>{" "}
                    {errorInfo.missingFiles.length ? errorInfo.missingFiles.join(", ") : "None"}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Empty State vs Populated Dataset Intelligence Results */}
        {!result ? (
          <div className="mt-8 space-y-6">
            <div className="rounded-[0.55rem] border border-ink/15 bg-paper p-8 text-center">
              <div className="mx-auto max-w-[38rem]">
                <p className="font-mono text-xs font-semibold text-tape-deep uppercase">
                  Workspace Empty · Ready for Validation
                </p>
                <h3 className="type-heading mt-2">
                  No dataset loaded yet
                </h3>
                <p className="mt-2 text-soft">
                  Upload a dataset folder or CSV bundle above to validate schemas, evaluate 5-fold GroupKFold model
                  accuracy, classify species types &amp; guilds, and inspect field survey challenges.
                </p>
              </div>
            </div>

            {/* Keep Audio / Image QA Inspector available even before CSV upload */}
            <div>
              <h3 className="type-heading">Or inspect a single audio clip / camera-trap image</h3>
              <MediaAnalyzerPanel />
            </div>
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            {/* Validation Status Strip */}
            <div className="rounded-[0.5rem] border border-shola/25 bg-shola p-5 text-mist">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded bg-tape px-2 py-0.5 font-mono text-xs font-semibold text-ink">
                      {result.validationReport.status}
                    </span>
                    <span className="font-mono text-sm font-semibold text-paper">
                      {result.datasetName}
                    </span>
                    <span className="font-mono text-xs text-haze">
                      ({result.executionMode === "python-backend" ? "Python Full Ensemble + FastAPI" : "Offline Browser Solver"})
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-haze">{result.trainingSource}</p>
                </div>

                <div className="flex flex-wrap gap-2 font-mono text-xs">
                  <span className="rounded border border-mist/20 bg-understory px-2.5 py-1">
                    Files: {result.validationReport.filesDetected.length}
                  </span>
                  <span className="rounded border border-mist/20 bg-understory px-2.5 py-1">
                    Key Fixes: {result.validationReport.unstrippedWaveKeysFixed}
                  </span>
                  <span className="rounded border border-mist/20 bg-understory px-2.5 py-1">
                    Duplicates Merged: {result.validationReport.duplicateHabitatRowsMerged}
                  </span>
                  <span className="rounded border border-mist/20 bg-understory px-2.5 py-1">
                    Zero-Min Surveys: {result.validationReport.zeroActiveSurveys}
                  </span>
                </div>
              </div>
            </div>

            {/* Section Sub-Tabs */}
            <div className="flex flex-wrap gap-2 border-b border-ink/15 pb-3" role="tablist">
              {(
                [
                  ["overview", "1. Overview & Model Accuracy"],
                  ["species", `2. Species & Guilds (${result.speciesBreakdown.length})`],
                  ["challenges", `3. Field Challenges (${result.challenges.length})`],
                  ["audit", `4. Audit Map & Plan (${result.summary.audit.sitesSelected})`],
                  ["media", "5. Audio & Image QA"],
                ] as Array<[ResultTab, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === id}
                  onClick={() => setActiveTab(id)}
                  className={cn(
                    "rounded-[0.4rem] px-4 py-2 text-sm font-semibold transition-colors",
                    activeTab === id
                      ? "bg-shola text-paper"
                      : "border border-ink/15 bg-paper text-ink hover:border-ink"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* TAB 1: OVERVIEW & MODELS */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
                  {[
                    ["Model Accuracy", pct(result.summary.validation.accuracy, 2), "5-fold GroupKFold"],
                    ["Held-Out AUROC", dec(result.summary.validation.auroc, 4), `Brier ${dec(result.summary.validation.brier, 4)}`],
                    ["Observations", result.summary.dataset.totalObservations.toLocaleString(), `${result.summary.dataset.calLabelled.toLocaleString()} CAL · ${result.summary.dataset.blindUnlabelled.toLocaleString()} BLIND`],
                    ["Species Types", String(result.summary.dataset.species), `${uniqueGuilds.length} ecological guilds`],
                    ["Genuine Losses", String(result.summary.trends.GENUINE_LOSS), `${result.summary.trends.GENUINE_GAIN} gains · ${result.summary.trends.GHOST_POPULATION_MISLEADING_DROP} ghost`],
                    ["Audit Plan", `${result.summary.audit.sitesSelected} sites`, `${result.summary.audit.budgetUsed}/${result.summary.audit.budgetLimit} budget units`],
                  ].map(([title, big, sub]) => (
                    <div key={title} className="rounded-[0.45rem] border border-ink/15 bg-paper p-4">
                      <div className="text-xs font-medium text-soft">{title}</div>
                      <div className="mt-1 font-mono text-2xl font-bold text-ink">{big}</div>
                      <div className="mt-1 text-xs text-soft">{sub}</div>
                    </div>
                  ))}
                </div>

                {/* Model Comparison Leaderboard */}
                <div className="rounded-[0.45rem] border border-ink/15 bg-paper p-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="type-heading">Model Validation Leaderboard ({result.validationReport.spatialLeakageCheck})</h3>
                    <span className="font-mono text-xs text-soft">
                      {result.validationReport.hasReferenceLabels
                        ? "Out-of-fold metrics computed strictly on uploaded reference labels"
                        : "Inference mode (no reference_occupancy.csv labels included)"}
                    </span>
                  </div>

                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-ink/15 text-xs text-soft uppercase">
                          <th className="py-2.5 pr-4">Model</th>
                          <th className="px-4 py-2.5">Accuracy</th>
                          <th className="px-4 py-2.5">AUROC</th>
                          <th className="px-4 py-2.5">Macro-F1</th>
                          <th className="px-4 py-2.5">Brier (Calib.)</th>
                          <th className="py-2.5 pl-4">Evaluation Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-ink/10">
                        {result.leaderboard.map((row, idx) => (
                          <tr key={row.model} className={idx === 0 ? "bg-mist/70 font-semibold" : ""}>
                            <td className="py-3 pr-4 font-mono text-xs sm:text-sm">{row.model}</td>
                            <td className="px-4 py-3 font-mono">{pct(row.accuracy, 2)}</td>
                            <td className="px-4 py-3 font-mono">{dec(row.auroc, 4)}</td>
                            <td className="px-4 py-3 font-mono">{dec(row.macro_f1, 4)}</td>
                            <td className="px-4 py-3 font-mono">{dec(row.brier, 4)}</td>
                            <td className="py-3 pl-4 text-xs text-soft">{row.notes ?? "Evaluated via 5-fold GroupKFold"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Wave Observation Trends */}
                {result.waveDiagnostics.length > 0 && (
                  <div className="rounded-[0.45rem] border border-ink/15 bg-paper p-6">
                    <h3 className="type-heading">Observation Trends Across Survey Waves</h3>
                    <p className="mt-1 text-sm text-soft">
                      Raw detection drops vs bias-corrected occupancy probability across waves.
                    </p>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {result.waveDiagnostics.map((w) => (
                        <div key={w.wave} className="rounded-[0.4rem] border border-ink/12 bg-mist/60 p-4">
                          <div className="flex items-center justify-between font-mono text-xs font-semibold">
                            <span>WAVE {w.wave}</span>
                            <span className="text-soft">{w.surveys} surveys</span>
                          </div>
                          <dl className="mt-3 space-y-1.5 text-sm">
                            <div className="flex justify-between">
                              <dt className="text-soft">Raw Detection</dt>
                              <dd className="font-mono font-semibold">{(w.rawDetRate * 100).toFixed(1)}%</dd>
                            </div>
                            <div className="flex justify-between">
                              <dt className="text-soft">Corrected Occ.</dt>
                              <dd className="font-mono font-semibold text-shola">{(w.meanOccProb * 100).toFixed(1)}%</dd>
                            </div>
                            <div className="flex justify-between">
                              <dt className="text-soft">Uncertainty</dt>
                              <dd className="font-mono">{(w.meanUncertainty * 100).toFixed(1)}%</dd>
                            </div>
                            <div className="flex justify-between">
                              <dt className="text-soft">Zero-min Sensors</dt>
                              <dd className="font-mono text-tape-deep">{w.zeroActiveSurveys}</dd>
                            </div>
                          </dl>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: SPECIES TYPES & GUILDS */}
            {activeTab === "species" && (
              <div className="rounded-[0.45rem] border border-ink/15 bg-paper p-6">
                <div className="flex flex-col justify-between gap-4 border-b border-ink/12 pb-4 md:flex-row md:items-center">
                  <div>
                    <h3 className="type-heading">Identified Species Types &amp; Guild Breakdown</h3>
                    <p className="mt-1 text-sm text-soft">
                      Clear breakdown of every species in the uploaded dataset by guild, dominant sensor modality, and corrected trend.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {["ALL", ...uniqueGuilds].map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGuildFilter(g)}
                        className={cn(
                          "rounded-[0.35rem] px-3 py-1.5 text-xs font-semibold",
                          guildFilter === g
                            ? "bg-shola text-paper"
                            : "border border-ink/15 bg-mist text-ink"
                        )}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-4 overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-ink/15 text-xs text-soft uppercase">
                        <th className="py-2.5 pr-3">Species ID / Name</th>
                        <th className="px-3 py-2.5">Species Type (Guild)</th>
                        <th className="px-3 py-2.5">Primary Sensor</th>
                        <th className="px-3 py-2.5">Audio / Camera Suit.</th>
                        <th className="px-3 py-2.5">Raw Det. Rate</th>
                        <th className="px-3 py-2.5">Corrected Occ.</th>
                        <th className="py-2.5 pl-3">Trend Counts</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-ink/10">
                      {filteredSpecies.map((sp) => (
                        <tr key={sp.species_id}>
                          <td className="py-3 pr-3 font-mono font-semibold text-ink">{sp.species_id}</td>
                          <td className="px-3 py-3">
                            <span className="rounded bg-mist px-2.5 py-1 text-xs font-semibold text-ink">
                              {sp.guild}
                            </span>
                          </td>
                          <td className="px-3 py-3 font-mono text-xs">{sp.dominantModality}</td>
                          <td className="px-3 py-3 font-mono text-xs text-soft">
                            {sp.audio_suitability.toFixed(2)} / {sp.camera_suitability.toFixed(2)}
                          </td>
                          <td className="px-3 py-3 font-mono">{(sp.rawDetectionRate * 100).toFixed(1)}%</td>
                          <td className="px-3 py-3 font-mono font-semibold text-shola">
                            {(sp.meanOccProb * 100).toFixed(1)}%
                          </td>
                          <td className="py-3 pl-3 font-mono text-xs">
                            <span className={sp.genuineLosses > 0 ? "font-bold text-tape-deep" : "text-soft"}>
                              {sp.genuineLosses} loss
                            </span>
                            {" · "}
                            <span>{sp.genuineGains} gain</span>
                            {" · "}
                            <span className="text-soft">{sp.ghostDrops} ghost</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 3: MEASURED CHALLENGES & HUMAN-IN-LOOP DISCOVERY */}
            {activeTab === "challenges" && (
              <div className="space-y-6">
                <div className="grid gap-4 md:grid-cols-2">
                  {result.challenges.map((ch) => (
                    <div key={ch.id} className="rounded-[0.45rem] border border-ink/15 bg-paper p-5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-tape-deep uppercase">
                          Severity: {ch.severity}
                        </span>
                        <span className="rounded bg-mist px-2.5 py-0.5 font-mono text-xs font-semibold text-ink">
                          {ch.metric}
                        </span>
                      </div>
                      <h3 className="type-heading mt-2">{ch.title}</h3>
                      <p className="mt-2 text-sm text-soft">{ch.summary}</p>
                      <p className="mt-3 border-t border-ink/12 pt-3 text-sm">
                        <strong className="text-shola">Pipeline response:</strong> {ch.mitigation}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Human-Reviewed Investigation Queue */}
                <div className="rounded-[0.45rem] border border-ink/15 bg-paper p-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="type-heading">Scientific Investigation Queue (Human-Reviewed Triage)</h3>
                    <span className="text-xs text-soft">
                      Top priority sites flagged for losses, ghost drops, or high epistemic uncertainty
                    </span>
                  </div>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-ink/15 text-xs text-soft uppercase">
                          <th className="py-2 pr-3">Site</th>
                          <th className="px-3 py-2">Region</th>
                          <th className="px-3 py-2">Priority</th>
                          <th className="px-3 py-2">Diagnostic Reason</th>
                          <th className="py-2 pl-3">Researcher Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-ink/10">
                        {result.auditSites.slice(0, 12).map((s) => (
                          <tr key={s.site_id}>
                            <td className="py-2.5 pr-3 font-mono font-semibold">{s.site_id}</td>
                            <td className="px-3 py-2.5 font-mono text-xs">{s.region}</td>
                            <td className="px-3 py-2.5 font-mono">{s.priority_score.toFixed(2)}</td>
                            <td className="px-3 py-2.5 text-xs text-soft">{s.reason}</td>
                            <td className="py-2.5 pl-3">
                              <select
                                aria-label={`Review status for ${s.site_id}`}
                                value={reviewMap[s.site_id] ?? "Needs review"}
                                onChange={(e) =>
                                  setReviewMap((prev) => ({
                                    ...prev,
                                    [s.site_id]: e.target.value as ReviewStatus,
                                  }))
                                }
                                className="rounded border border-ink/20 bg-mist px-2.5 py-1 text-xs font-medium text-ink"
                              >
                                {REVIEW_OPTIONS.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: FIELD MAP & AUDIT PLAN */}
            {activeTab === "audit" && (
              <div className="space-y-6">
                <div className="grid gap-4 md:grid-cols-3">
                  {(["SOUTH", "NORTH", "CENTRAL"] as Region[]).map((reg) => {
                    const selCount = result.summary.audit.regions[reg] ?? 0;
                    const totCount = result.auditSites.filter((s) => s.region === reg).length;
                    return (
                      <div key={reg} className="rounded-[0.45rem] border border-ink/15 bg-paper p-5">
                        <div className="flex items-center justify-between font-mono text-xs text-soft">
                          <span>{reg} REGION</span>
                          <span>{totCount} total sites</span>
                        </div>
                        <div className="mt-1 font-mono text-2xl font-bold text-ink">
                          {selCount} selected
                        </div>
                        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-mist">
                          <div
                            className="h-full bg-shola"
                            style={{ width: `${Math.min(100, (selCount / Math.max(totCount, 1)) * 100)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="rounded-[0.45rem] border border-ink/15 bg-paper p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/12 pb-4">
                    <div className="flex flex-wrap gap-1.5">
                      {(["ALL", "SOUTH", "NORTH", "CENTRAL"] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setRegionFilter(r)}
                          className={cn(
                            "rounded-[0.35rem] px-3 py-1.5 text-xs font-semibold",
                            regionFilter === r ? "bg-shola text-paper" : "border border-ink/15 bg-mist text-ink"
                          )}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                    <input
                      type="search"
                      value={siteQuery}
                      onChange={(e) => setSiteQuery(e.target.value)}
                      placeholder="Filter site ID or reason..."
                      className="rounded-[0.35rem] border border-ink/20 bg-mist/60 px-3 py-1.5 text-sm text-ink focus:border-ink focus:outline-none"
                    />
                  </div>

                  <p className="mt-3 text-xs text-soft">
                    Coordinate protection enabled: only site IDs, regions, and elevations (elevation_m) are shown when
                    explicit GPS coordinates are absent.
                  </p>

                  <div className="mt-3 max-h-[26rem] overflow-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead className="sticky top-0 bg-paper">
                        <tr className="border-b border-ink/15 text-xs text-soft uppercase">
                          <th className="py-2 pr-3">Rank</th>
                          <th className="px-3 py-2">Site ID</th>
                          <th className="px-3 py-2">Region</th>
                          <th className="px-3 py-2">Elev (m)</th>
                          <th className="px-3 py-2">Cost</th>
                          <th className="px-3 py-2">Score</th>
                          <th className="px-3 py-2">Status</th>
                          <th className="py-2 pl-3">Reason</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-ink/10">
                        {filteredAuditSites.map((s) => (
                          <tr key={s.site_id}>
                            <td className="py-2.5 pr-3 font-mono text-xs">#{s.rank}</td>
                            <td className="px-3 py-2.5 font-mono font-semibold">{s.site_id}</td>
                            <td className="px-3 py-2.5 font-mono text-xs">{s.region}</td>
                            <td className="px-3 py-2.5 font-mono">{s.elevation_m}</td>
                            <td className="px-3 py-2.5 font-mono">{s.audit_cost}</td>
                            <td className="px-3 py-2.5 font-mono font-semibold">{s.priority_score.toFixed(2)}</td>
                            <td className="px-3 py-2.5">
                              <span
                                className={cn(
                                  "rounded px-2 py-0.5 text-xs font-semibold",
                                  s.selected_for_audit ? "bg-tape/20 text-tape-deep" : "bg-mist text-soft"
                                )}
                              >
                                {s.selected_for_audit ? "Selected" : "Not selected"}
                              </span>
                            </td>
                            <td className="py-2.5 pl-3 text-xs text-soft">{s.reason}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: AUDIO & IMAGE QA */}
            {activeTab === "media" && <MediaAnalyzerPanel />}
          </div>
        )}
      </div>
    </section>
  );
}

