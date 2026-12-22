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
      aria-label="Isolated Dataset Folder Uploader and Reproducibility"
      className="py-10 sm:py-12"
    >
      <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <h1 className="font-display text-3xl font-semibold text-[#12261D]">
              Isolated Dataset Folder Solver
            </h1>
            <p className="mt-2 text-[15px] text-[#3B5147]">
              Upload a new dataset folder or CSV bundle. Each dataset is solved
              inside its own isolated folder (
              <span className="font-mono text-xs text-[#12261D]">
                outputs/datasets/&lt;name&gt;/
              </span>
              ) so every table, chart, and priority list displays{' '}
              <strong className="text-[#12261D]">
                only that dataset alone
              </strong>
              .
            </p>
          </div>

          <button
            type="button"
            onClick={() => onSelectWorkspace(workspaces[0].id)}
            disabled={activeWorkspaceId === workspaces[0].id}
            className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-medium transition-colors ${
              activeWorkspaceId !== workspaces[0].id
                ? 'cursor-pointer border-[#C77A12]/50 bg-[#C77A12]/10 text-[#12261D] hover:border-[#C77A12]'
                : 'cursor-default border-[#DCE5DD] bg-[#FFFFFF] text-[#5E7368]'
            }`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restore Verified Pipeline Outputs</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-2xl border border-[#DCE5DD] bg-[#FFFFFF] p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-[#12261D]">
                  Saved Dataset Folders ({workspaces.length})
                </h2>
                <span className="rounded bg-[#16795A]/15 px-2 py-0.5 text-[11px] font-medium text-[#16795A]">
                  Isolated Lists
                </span>
              </div>

              <div className="space-y-2.5">
                {workspaces.map((ws) => {
                  const isActive = ws.id === activeWorkspaceId;
                  return (
                    <div
                      key={ws.id}
                      className={`rounded-lg border p-4 transition-colors ${
                        isActive
                          ? 'border-[#16795A] bg-[#16795A]/10'
                          : 'border-[#DCE5DD] bg-[#F4F7F4] hover:border-[#16795A]/50'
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
                              isActive ? 'text-[#16795A]' : 'text-[#5E7368]'
                            }`}
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#12261D]">
                              {ws.datasetName}
                            </div>
                            <div className="mt-0.5 truncate font-mono text-[11px] text-[#5E7368]">
                              {ws.folderPath}
                            </div>
                            <div className="mt-1.5 text-xs text-[#3B5147]">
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
                            className="cursor-pointer rounded-md border border-[#DCE5DD] bg-[#FFFFFF] p-1.5 text-[#556B60] hover:border-[#16795A] hover:text-[#12261D]"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>
                          {ws.sourceMode !== 'baseline' && (
                            <button
                              type="button"
                              onClick={() => onDeleteWorkspace(ws.id)}
                              title="Delete isolated dataset folder"
                              className="cursor-pointer rounded-md border border-[#DCE5DD] bg-[#FFFFFF] p-1.5 text-[#556B60] hover:border-[#D9483B] hover:text-[#D9483B]"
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

            <div className="rounded-2xl border border-[#DCE5DD] bg-[#FFFFFF] p-6">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#12261D] uppercase">
                <Terminal className="h-4 w-4 text-[#16795A]" />
                <span>Reproduce Offline</span>
              </div>
              <pre className="mt-3 overflow-x-auto rounded-lg border border-[#DCE5DD] bg-[#F4F7F4] p-4 font-mono text-xs leading-relaxed text-[#12261D]">
                <code>
                  python3 src/train_ghost_population.py{'\n'}
                  python3 src/dataset_solver.py{'\n'}
                  python3 -m pytest -v tests/test_pipeline.py
                </code>
              </pre>
            </div>
          </div>

          <div className="rounded-2xl border border-[#DCE5DD] bg-[#FFFFFF] p-6 sm:p-8 lg:col-span-7">
            <h2 className="text-xl font-semibold text-[#12261D]">
              Create &amp; Solve New Dataset Folder
            </h2>
            <p className="mt-1.5 text-sm text-[#3B5147]">
              Upload a complete dataset folder (
              <span className="font-mono text-xs text-[#12261D]">
                sites.csv, species.csv, surveys.csv, detector_outputs.csv,
                habitat_by_wave.csv
              </span>
              ) or generated result CSVs.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="dataset-folder-name"
                  className="block text-xs font-medium text-[#556B60]"
                >
                  New Folder Name
                </label>
                <input
                  id="dataset-folder-name"
                  type="text"
                  value={datasetName}
                  onChange={(e) => setDatasetName(e.target.value)}
                  placeholder="e.g. eval-round2"
                  className="mt-1.5 w-full rounded-lg border border-[#DCE5DD] bg-[#F4F7F4] px-3 py-2 text-sm text-[#12261D] focus:border-[#16795A] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="dataset-budget-limit"
                  className="block text-xs font-medium text-[#556B60]"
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
                  className="mt-1.5 w-full rounded-lg border border-[#DCE5DD] bg-[#F4F7F4] px-3 py-2 text-sm text-[#12261D] focus:border-[#16795A] focus:outline-none"
                />
              </div>
            </div>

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
              className={`mt-5 rounded-2xl border border-dashed p-6 text-center transition-colors sm:p-8 ${
                isDragging
                  ? 'border-[#16795A] bg-[#16795A]/10'
                  : 'border-[#2C3844] bg-[#F4F7F4]'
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
                <div className="text-base font-medium text-[#12261D]">
                  {isSolving
                    ? 'Solving uploaded dataset inside isolated folder...'
                    : 'Drop CSV files here, or choose a folder / files'}
                </div>
                <p className="mt-1.5 text-sm text-[#5E7368]">
                  Isolated execution: never mixes rows with other datasets.
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={isSolving}
                    onClick={() => folderInputRef.current?.click()}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#16795A] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#12664B]"
                  >
                    <FolderPlus className="h-4 w-4" />
                    <span>Upload Dataset Folder</span>
                  </button>

                  <button
                    type="button"
                    disabled={isSolving}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#DCE5DD] bg-[#FFFFFF] px-4 py-2 text-xs font-medium text-[#12261D] transition-colors hover:border-[#16795A]"
                  >
                    <Upload className="h-4 w-4 text-[#556B60]" />
                    <span>Select CSV Files</span>
                  </button>
                </div>
              </div>
            </div>

            {errorMsg && (
              <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-[#C77A12]/50 bg-[#C77A12]/10 px-4 py-3 text-sm text-[#12261D]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#C77A12]" />
                <span>{errorMsg}</span>
              </div>
            )}

            {statusMsg && (
              <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-[#16795A]/50 bg-[#16795A]/10 px-4 py-3 text-sm text-[#12261D]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16795A]" />
                <span>{statusMsg}</span>
              </div>
            )}

            <div className="mt-6 border-t border-[#DCE5DD] pt-5">
              <div className="text-xs font-medium text-[#5E7368]">
                Active Folder Manifest ({activeWs.folderPath})
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div className="rounded-lg border border-[#DCE5DD] bg-[#F4F7F4] px-3 py-2 font-mono text-xs text-[#12261D]">
                  audit_site_plan.csv ({activeWs.auditSites.length} sites)
                </div>
                <div className="rounded-lg border border-[#DCE5DD] bg-[#F4F7F4] px-3 py-2 font-mono text-xs text-[#12261D]">
                  ecological_trends.csv ({activeWs.summary.dataset.totalPairs}{' '}
                  pairs)
                </div>
                <div className="rounded-lg border border-[#DCE5DD] bg-[#F4F7F4] px-3 py-2 font-mono text-xs text-[#12261D]">
                  occupancy_predictions.csv (
                  {activeWs.summary.dataset.totalObservations.toLocaleString()})
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
