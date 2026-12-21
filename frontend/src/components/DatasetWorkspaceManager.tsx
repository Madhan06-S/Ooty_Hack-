import { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FolderOpen,
  FolderPlus,
  RotateCcw,
  Terminal,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  solveDatasetClientSide,
  type IsolatedDatasetWorkspace,
} from '../utils/isolatedDatasetSolver';
import type { AuditSiteRow } from '../types/data';

interface DatasetWorkspaceManagerProps {
  workspaces: IsolatedDatasetWorkspace[];
  activeWorkspaceId: string;
  onSelectWorkspace: (id: string) => void;
  onAddWorkspace: (ws: IsolatedDatasetWorkspace) => void;
  onDeleteWorkspace: (id: string) => void;
}

function downloadAuditCsv(sites: AuditSiteRow[], datasetName: string) {
  const headers = [
    'rank',
    'site_id',
    'region',
    'elevation_m',
    'initial_canopy',
    'initial_isolation',
    'audit_cost',
    'priority_score',
    'value_per_cost',
    'selected_for_audit',
    'reason',
  ];
  const lines = [
    headers.join(','),
    ...sites.map((s) =>
      [
        s.rank,
        s.site_id,
        s.region,
        s.elevation_m,
        s.initial_canopy,
        s.initial_isolation,
        s.audit_cost,
        s.priority_score,
        s.value_per_cost,
        s.selected_for_audit ? 'True' : 'False',
        `"${s.reason.replace(/"/g, '""')}"`,
      ].join(',')
    ),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${datasetName.replace(/[^a-z0-9_-]/gi, '_')}_audit_site_plan.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function DatasetWorkspaceManager({
  workspaces,
  activeWorkspaceId,
  onSelectWorkspace,
  onAddWorkspace,
  onDeleteWorkspace,
}: DatasetWorkspaceManagerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const [datasetName, setDatasetName] = useState('eval-dataset-01');
  const [budgetLimit, setBudgetLimit] = useState(30);
  const [isDragging, setIsDragging] = useState(false);
  const [isSolving, setIsSolving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const activeWs =
    workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0];

  const handleUploadSolve = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);
    setStatusMsg(null);
    setIsSolving(true);

    const files = Array.from(fileList).filter((f) =>
      f.name.toLowerCase().endsWith('.csv')
    );
    if (files.length === 0) {
      setErrorMsg(
        'No CSV files found in that selection. Upload sites.csv, surveys.csv, detector_outputs.csv (plus species.csv & habitat_by_wave.csv) or generated output CSVs.'
      );
      setIsSolving(false);
      return;
    }

    const inferredFolder =
      (files[0] as File & { webkitRelativePath?: string }).webkitRelativePath
        ?.split('/')[0]
        ?.trim() || datasetName.trim() || 'uploaded-dataset';

    try {
      // Try backend isolated folder solver first (/api/datasets/solve)
      const form = new FormData();
      form.append('dataset_name', inferredFolder);
      form.append('budget_limit', String(budgetLimit));
      for (const f of files) {
        form.append('files', f, f.name.split('/').pop() ?? f.name);
      }

      const resp = await fetch('/api/datasets/solve', {
        method: 'POST',
        body: form,
      });

      if (resp.ok) {
        const data = await resp.json();
        const ws: IsolatedDatasetWorkspace = {
          id: data.slug,
          slug: data.slug,
          datasetName: data.datasetName,
          folderPath: data.folderPath,
          sourceMode: 'backend',
          trainingSource: data.trainingSource,
          createdAt: new Date().toLocaleTimeString(),
          inputFiles: files.map((f) => f.name.split('/').pop() ?? f.name),
          leaderboard: data.leaderboard,
          summary: {
            ...data.summary,
            cameraTrapValidation: activeWs.summary.cameraTrapValidation,
          },
          auditSites: data.auditSites,
          hotspotSite: data.hotspotSite,
          hotspotSpecies: data.hotspotSpecies,
          waveDiagnostics: data.waveDiagnostics,
        };
        onAddWorkspace(ws);
        setStatusMsg(
          `Saved isolated dataset folder on disk at ${ws.folderPath} (${ws.auditSites.length} sites, ${ws.summary.audit.sitesSelected} selected). Showing ONLY this dataset's lists.`
        );
        setIsSolving(false);
        return;
      }
    } catch {
      // Backend offline -> cleanly fall through to pure client-side isolated solver
    }

    try {
      const ws = await solveDatasetClientSide(files, inferredFolder, budgetLimit);
      onAddWorkspace(ws);
      setStatusMsg(
        `Created isolated workspace ${ws.folderPath} (${ws.auditSites.length} sites, ${ws.summary.audit.sitesSelected} selected). Showing ONLY this dataset's lists.`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to parse uploaded CSVs.'
      );
    } finally {
      setIsSolving(false);
    }
  };

  return (
    <section
      id="step-6"
      aria-label="Isolated Dataset Folder Uploader and Reproducibility"
      className="py-10 sm:py-14"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <span className="font-mono text-xs tracking-[0.16em] text-[#4E8C6E] uppercase">
              Isolated Dataset Folder Solver &amp; Verification
            </span>
            <h2 className="font-editorial mt-2 text-3xl font-normal text-[#F2EFE9] sm:text-4xl">
              Solve new CSV datasets in separate isolated folders
            </h2>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[#B6BCB7]">
              Upload a new dataset folder or CSV bundle below. Each upload is
              stored and solved inside its own isolated folder (
              <code className="font-mono text-xs text-[#F2EFE9]">
                outputs/datasets/&lt;dataset-name&gt;/
              </code>
              ) so every table, chart, and site priority list reflects{' '}
              <strong className="text-[#F2EFE9]">
                only that selected dataset alone
              </strong>
              .
            </p>
          </div>

          <button
            type="button"
            onClick={() => onSelectWorkspace(workspaces[0].id)}
            disabled={activeWorkspaceId === workspaces[0].id}
            className={`inline-flex items-center gap-2 border px-4 py-2 font-mono text-xs transition-colors ${
              activeWorkspaceId !== workspaces[0].id
                ? 'cursor-pointer border-[#C89B3C]/65 bg-[#C89B3C]/10 text-[#F2EFE9] hover:border-[#C89B3C]'
                : 'cursor-default border-[#252E29] bg-[#131815] text-[#9DA39E]'
            }`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restore Verified Pipeline Outputs</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Isolated Dataset Folder Selector */}
          <div className="space-y-6 lg:col-span-5">
            <div className="border border-[#252E29] bg-[#131815] p-6">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-editorial text-xl text-[#F2EFE9]">
                  Dataset Folders ({workspaces.length})
                </h3>
                <span className="font-mono text-[11px] text-[#4E8C6E]">
                  ISOLATED LISTS
                </span>
              </div>

              <div className="space-y-2.5">
                {workspaces.map((ws) => {
                  const isActive = ws.id === activeWorkspaceId;
                  return (
                    <div
                      key={ws.id}
                      className={`border p-4 transition-colors ${
                        isActive
                          ? 'border-[#4E8C6E] bg-[#4E8C6E]/10'
                          : 'border-[#252E29] bg-[#0B0E0C] hover:border-[#4E8C6E]/50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectWorkspace(ws.id)}
                          className="flex flex-1 cursor-pointer items-start gap-2.5 text-left"
                        >
                          <FolderOpen
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              isActive ? 'text-[#4E8C6E]' : 'text-[#9DA39E]'
                            }`}
                          />
                          <div className="min-w-0">
                            <div className="font-mono text-xs font-semibold text-[#F2EFE9]">
                              {ws.datasetName}
                            </div>
                            <div className="mt-0.5 truncate font-mono text-[11px] text-[#9DA39E]">
                              {ws.folderPath}
                            </div>
                            <div className="mt-1.5 font-mono text-[11px] text-[#B6BCB7]">
                              {ws.auditSites.length} sites ·{' '}
                              {ws.summary.audit.sitesSelected} selected ·{' '}
                              {ws.summary.trends.GENUINE_LOSS} losses
                            </div>
                          </div>
                        </button>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              downloadAuditCsv(ws.auditSites, ws.datasetName)
                            }
                            title="Export this dataset's audit_site_plan.csv"
                            className="cursor-pointer border border-[#252E29] bg-[#131815] p-1.5 text-[#9DA39E] hover:border-[#4E8C6E] hover:text-[#F2EFE9]"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>
                          {ws.sourceMode !== 'baseline' && (
                            <button
                              type="button"
                              onClick={() => onDeleteWorkspace(ws.id)}
                              title="Delete isolated dataset folder"
                              className="cursor-pointer border border-[#252E29] bg-[#131815] p-1.5 text-[#9DA39E] hover:border-[#C84B31] hover:text-[#C84B31]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="border border-[#252E29] bg-[#131815] p-6">
              <div className="flex items-center gap-2 font-mono text-xs text-[#F2EFE9] uppercase">
                <Terminal className="h-3.5 w-3.5 text-[#4E8C6E]" />
                <span>Reproduce Offline</span>
              </div>
              <pre className="mt-3 overflow-x-auto border border-[#252E29] bg-[#0B0E0C] p-4 font-mono text-xs leading-relaxed text-[#F2EFE9]">
                <code>
                  python3 src/train_ghost_population.py{'\n'}
                  python3 src/dataset_solver.py{'\n'}
                  python3 -m pytest -v tests/test_pipeline.py
                </code>
              </pre>
            </div>
          </div>

          {/* Right: New Dataset Folder / CSV Bundle Uploader */}
          <div className="lg:col-span-7">
            <div className="border border-[#252E29] bg-[#131815] p-6 sm:p-8">
              <h3 className="font-editorial text-2xl text-[#F2EFE9]">
                Create &amp; Solve New Dataset Folder
              </h3>
              <p className="mt-1.5 text-sm text-[#B6BCB7]">
                Provide a folder name, then upload either a complete dataset
                folder (
                <code className="font-mono text-xs text-[#F2EFE9]">
                  sites.csv, species.csv, surveys.csv, detector_outputs.csv,
                  habitat_by_wave.csv
                </code>
                ) or generated result CSVs.
              </p>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="dataset-folder-name"
                    className="block font-mono text-xs text-[#9DA39E]"
                  >
                    New Folder Name
                  </label>
                  <input
                    id="dataset-folder-name"
                    type="text"
                    value={datasetName}
                    onChange={(e) => setDatasetName(e.target.value)}
                    placeholder="e.g. eval-round2"
                    className="mt-1.5 w-full border border-[#252E29] bg-[#0B0E0C] px-3 py-2 font-mono text-xs text-[#F2EFE9] focus:border-[#4E8C6E] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="dataset-budget-limit"
                    className="block font-mono text-xs text-[#9DA39E]"
                  >
                    Audit Budget Limit (Units)
                  </label>
                  <input
                    id="dataset-budget-limit"
                    type="number"
                    min={5}
                    max={200}
                    value={budgetLimit}
                    onChange={(e) =>
                      setBudgetLimit(Math.max(5, Number(e.target.value) || 30))
                    }
                    className="mt-1.5 w-full border border-[#252E29] bg-[#0B0E0C] px-3 py-2 font-mono text-xs text-[#F2EFE9] focus:border-[#4E8C6E] focus:outline-none"
                  />
                </div>
              </div>

              {/* Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  void handleUploadSolve(e.dataTransfer.files);
                }}
                className={`mt-5 border border-dashed p-6 text-center transition-colors sm:p-8 ${
                  isDragging
                    ? 'border-[#4E8C6E] bg-[#4E8C6E]/10'
                    : 'border-[#2E3832] bg-[#0B0E0C]'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    void handleUploadSolve(e.target.files);
                    e.target.value = '';
                  }}
                />
                <input
                  ref={folderInputRef}
                  type="file"
                  multiple
                  webkitdirectory=""
                  className="hidden"
                  onChange={(e) => {
                    void handleUploadSolve(e.target.files);
                    e.target.value = '';
                  }}
                />

                <div className="mx-auto max-w-md">
                  <div className="text-[15px] font-medium text-[#F2EFE9]">
                    {isSolving
                      ? 'Solving uploaded dataset inside isolated folder...'
                      : 'Drag and drop CSV files here, or choose files / folder'}
                  </div>
                  <p className="mt-1.5 text-sm text-[#9DA39E]">
                    Runs inference &amp; audit optimization strictly on your
                    uploaded dataset without mixing baseline rows.
                  </p>

                  <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      disabled={isSolving}
                      onClick={() => folderInputRef.current?.click()}
                      className="inline-flex cursor-pointer items-center gap-2 border border-[#4E8C6E] bg-[#4E8C6E]/15 px-4 py-2 font-mono text-xs text-[#F2EFE9] transition-colors hover:bg-[#4E8C6E]/25"
                    >
                      <FolderPlus className="h-4 w-4 text-[#4E8C6E]" />
                      <span>Upload Dataset Folder</span>
                    </button>

                    <button
                      type="button"
                      disabled={isSolving}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex cursor-pointer items-center gap-2 border border-[#252E29] bg-[#131815] px-4 py-2 font-mono text-xs text-[#F2EFE9] transition-colors hover:border-[#4E8C6E]"
                    >
                      <Upload className="h-4 w-4 text-[#9DA39E]" />
                      <span>Select CSV Files</span>
                    </button>
                  </div>
                </div>
              </div>

              {errorMsg && (
                <div className="mt-4 flex items-start gap-2.5 border border-[#C89B3C]/60 bg-[#C89B3C]/10 px-4 py-3 text-sm text-[#F2EFE9]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#C89B3C]" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {statusMsg && (
                <div className="mt-4 flex items-start gap-2.5 border border-[#4E8C6E]/60 bg-[#4E8C6E]/10 px-4 py-3 text-sm text-[#F2EFE9]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4E8C6E]" />
                  <span>{statusMsg}</span>
                </div>
              )}

              {/* Active Dataset Isolated File Manifest */}
              <div className="mt-6 border-t border-[#252E29] pt-5">
                <div className="font-mono text-xs text-[#9DA39E] uppercase">
                  Active Folder Contents ({activeWs.folderPath})
                </div>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <div className="border border-[#252E29] bg-[#0B0E0C] px-3 py-2 font-mono text-xs text-[#F2EFE9]">
                    audit_site_plan.csv ({activeWs.auditSites.length} sites)
                  </div>
                  <div className="border border-[#252E29] bg-[#0B0E0C] px-3 py-2 font-mono text-xs text-[#F2EFE9]">
                    ecological_trends.csv ({activeWs.summary.dataset.totalPairs}{' '}
                    pairs)
                  </div>
                  <div className="border border-[#252E29] bg-[#0B0E0C] px-3 py-2 font-mono text-xs text-[#F2EFE9]">
                    occupancy_predictions.csv (
                    {activeWs.summary.dataset.totalObservations.toLocaleString()}{' '}
                    rows)
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
