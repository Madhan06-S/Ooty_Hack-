import { useRef, useState } from 'react';
import { FolderUp, RotateCcw, UploadCloud } from 'lucide-react';
import { useDataset } from '../../context/DatasetContext';
import { PlatformValidationError } from '../../lib/platformAnalyzer';

export function UploadAndValidationSection() {
  const {
    status,
    dataset,
    audioItems,
    imageItems,
    busy,
    validationError,
    uploadMixedFiles,
    clearActiveDataset,
  } = useDataset();

  const [datasetName, setDatasetName] = useState('nilgiris-upload-01');
  const [budgetLimit, setBudgetLimit] = useState(30);
  const [dragOver, setDragOver] = useState(false);

  const folderRef = useRef<HTMLInputElement>(null);
  const filesRef = useRef<HTMLInputElement>(null);

  const handleFiles = (fileList: FileList | File[] | null) => {
    const arr = fileList ? Array.from(fileList) : [];
    if (!arr.length) return;
    void uploadMixedFiles(arr, datasetName, budgetLimit);
  };

  const isLoaded = status === 'LIVE_DATASET_LOADED';

  return (
    <section id="sec-upload" aria-label="Dataset Upload and Validation" className="scroll-mt-20 space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#252E29] pb-6 lg:flex-row lg:items-end">
        <div className="max-w-3xl">
          <div className="font-mono text-xs tracking-widest text-[#4E8C6E] uppercase">
            Ooty Hacks 2026 · Mission 02 + Biodiversity Sensing
          </div>
          <h1 className="font-display mt-2 text-3xl font-semibold text-[#F2EFE9] sm:text-4xl">
            Ecological Field Dossier &amp; Model Report
          </h1>
          <p className="mt-2 text-[15px] text-[#B4BBB6]">
            Upload your survey dataset folder, unified manifest, evaluation JSON, audio clips, or camera-trap photos below. All species insights, model metrics, unknown clusters, maps, and audit recommendations appear together on this single page.
          </p>
        </div>

        {isLoaded && (
          <button
            type="button"
            onClick={clearActiveDataset}
            className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-[#C84B31]/60 bg-[#131815] px-4 py-2 text-sm font-medium text-[#F2EFE9] transition-colors hover:bg-[#C84B31]/15"
          >
            <RotateCcw className="h-4 w-4 text-[#C84B31]" />
            <span>Clear &amp; Upload New Dataset</span>
          </button>
        )}
      </div>

      {/* Upload Dropzone & Controls */}
      <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_10rem_auto_auto] md:items-end">
          <div>
            <label htmlFor="u-name" className="block text-xs font-medium text-[#8E9791] uppercase">
              Dataset Label
            </label>
            <input
              id="u-name"
              type="text"
              value={datasetName}
              onChange={(e) => setDatasetName(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#252E29] bg-[#0B0E0C] px-3.5 py-2 font-mono text-sm text-[#F2EFE9] focus:border-[#4E8C6E] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="u-budget" className="block text-xs font-medium text-[#8E9791] uppercase">
              Audit Budget
            </label>
            <input
              id="u-budget"
              type="number"
              min={5}
              max={200}
              value={budgetLimit}
              onChange={(e) => setBudgetLimit(Math.max(5, Number(e.target.value) || 30))}
              className="mt-1.5 w-full rounded-lg border border-[#252E29] bg-[#0B0E0C] px-3.5 py-2 font-mono text-sm text-[#F2EFE9] focus:border-[#4E8C6E] focus:outline-none"
            />
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => folderRef.current?.click()}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#4E8C6E] px-4 py-2.5 text-sm font-medium text-[#0B0E0C] transition-colors hover:bg-[#5FA582] disabled:opacity-50"
          >
            <FolderUp className="h-4 w-4" />
            <span>{busy ? 'Analyzing...' : 'Upload Folder'}</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => filesRef.current?.click()}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#252E29] bg-[#0B0E0C] px-4 py-2.5 text-sm font-medium text-[#F2EFE9] transition-colors hover:border-[#4E8C6E]"
          >
            <UploadCloud className="h-4 w-4 text-[#4E8C6E]" />
            <span>Select Files</span>
          </button>
        </div>

        <input
          ref={folderRef}
          type="file"
          multiple
          {...({ webkitdirectory: '' } as Record<string, string>)}
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <input
          ref={filesRef}
          type="file"
          multiple
          accept=".csv,.json,audio/*,.wav,.mp3,.ogg,.flac,image/*,.jpg,.jpeg,.png,.webp"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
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
            handleFiles(e.dataTransfer.files);
          }}
          className={`mt-5 rounded-xl border border-dashed p-7 text-center transition-colors ${
            dragOver
              ? 'border-[#4E8C6E] bg-[#4E8C6E]/10'
              : 'border-[#252E29] bg-[#0B0E0C]'
          }`}
        >
          <p className="text-[15px] font-medium text-[#F2EFE9]">
            Drag and drop a survey CSV folder, unified manifest, JSON report, WAV/MP3 recordings, or JPG/PNG camera-trap photos
          </p>
          <p className="mt-1.5 font-mono text-xs text-[#8E9791]">
            Mission 5-CSV bundle (+ reference_occupancy.csv) · unified_manifest.csv · evaluation_report.json · WAV/MP3 · JPG/PNG
          </p>
        </div>

        {!isLoaded && !validationError && (
          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-lg border border-[#252E29] bg-[#0B0E0C] p-3.5">
              <div className="font-mono text-xs font-semibold text-[#4E8C6E]">
                Survey CSV Bundle
              </div>
              <p className="mt-1 text-xs text-[#B4BBB6]">
                sites.csv, species.csv, surveys.csv, detector_outputs.csv, habitat_by_wave.csv (+ optional reference_occupancy.csv)
              </p>
            </div>
            <div className="rounded-lg border border-[#252E29] bg-[#0B0E0C] p-3.5">
              <div className="font-mono text-xs font-semibold text-[#C89B3C]">
                Manifest &amp; Model JSON
              </div>
              <p className="mt-1 text-xs text-[#B4BBB6]">
                unified_manifest.csv or evaluation_report.json / all_metrics_report.json for metric inspection
              </p>
            </div>
            <div className="rounded-lg border border-[#252E29] bg-[#0B0E0C] p-3.5">
              <div className="font-mono text-xs font-semibold text-[#F2EFE9]">
                Audio &amp; Camera Media
              </div>
              <p className="mt-1 text-xs text-[#B4BBB6]">
                Combine WAV/MP3 recordings and JPG/PNG images directly alongside your dataset or inspect standalone
              </p>
            </div>
          </div>
        )}

        {validationError && (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-[#C84B31] bg-[#C84B31]/12 p-4"
          >
            <div className="font-mono text-xs font-semibold text-[#C84B31] uppercase">
              Validation Rejected
            </div>
            <p className="mt-1 text-sm text-[#F2EFE9]">
              {typeof validationError === 'string'
                ? validationError
                : validationError.message}
            </p>
            {validationError instanceof PlatformValidationError && (
              <div className="mt-3 grid gap-3 font-mono text-xs md:grid-cols-2">
                <div className="rounded bg-[#0B0E0C] p-3 text-[#B4BBB6]">
                  Detected: {validationError.detectedFiles.join(', ') || 'None'}
                </div>
                <div className="rounded bg-[#0B0E0C] p-3 text-[#C84B31]">
                  Missing: {validationError.missingFiles.join(', ') || 'None'}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Inline Validation & Data Quality Summary once loaded */}
      {dataset && (
        <div className="rounded-xl border border-[#4E8C6E]/45 bg-[#131815] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#252E29] pb-4">
            <div>
              <span className="rounded bg-[#4E8C6E]/20 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#4E8C6E]">
                SCHEMA VALIDATED · {dataset.validationReport.status.toUpperCase()}
              </span>
              <h2 className="font-display mt-2 text-2xl font-semibold text-[#F2EFE9]">
                {dataset.datasetName} — Integrity &amp; Challenge Audit
              </h2>
              <p className="mt-0.5 text-sm text-[#B4BBB6]">{dataset.trainingSource}</p>
            </div>
            <div className="font-mono text-xs text-[#8E9791]">
              {dataset.executionMode} · {dataset.validationReport.spatialLeakageCheck}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-lg border border-[#252E29] bg-[#0B0E0C] p-3.5">
              <div className="text-xs text-[#8E9791]">Files / Rows Checked</div>
              <div className="font-mono mt-1 text-lg font-semibold text-[#F2EFE9]">
                {dataset.validationReport.filesDetected.length} /{' '}
                {dataset.validationReport.totalRows.toLocaleString()}
              </div>
            </div>
            <div className="rounded-lg border border-[#252E29] bg-[#0B0E0C] p-3.5">
              <div className="text-xs text-[#8E9791]">Reference Labels</div>
              <div className="font-mono mt-1 text-lg font-semibold text-[#4E8C6E]">
                {dataset.validationReport.hasReferenceLabels
                  ? `${dataset.validationReport.calLabelRows.toLocaleString()} CAL`
                  : 'Blind (Unlabelled)'}
              </div>
            </div>
            <div className="rounded-lg border border-[#252E29] bg-[#0B0E0C] p-3.5">
              <div className="text-xs text-[#8E9791]">Whitespace / Dups Fixed</div>
              <div className="font-mono mt-1 text-lg font-semibold text-[#C89B3C]">
                {dataset.validationReport.unstrippedWaveKeysFixed} keys ·{' '}
                {dataset.validationReport.duplicateHabitatRowsMerged} dups
              </div>
            </div>
            <div className="rounded-lg border border-[#252E29] bg-[#0B0E0C] p-3.5">
              <div className="text-xs text-[#8E9791]">Silent Zero-Min Surveys</div>
              <div className="font-mono mt-1 text-lg font-semibold text-[#C84B31]">
                {dataset.validationReport.zeroActiveSurveys}
              </div>
            </div>
          </div>

          {dataset.challenges.length > 0 && (
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              {dataset.challenges.map((ch) => (
                <div key={ch.id} className="rounded-lg border border-[#252E29] bg-[#0B0E0C] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono text-xs font-semibold ${
                        ch.severity === 'HIGH' ? 'text-[#C84B31]' : 'text-[#C89B3C]'
                      }`}
                    >
                      {ch.severity} CHALLENGE
                    </span>
                    <span className="font-mono text-xs text-[#B4BBB6]">{ch.metric}</span>
                  </div>
                  <div className="mt-1 font-semibold text-[#F2EFE9]">{ch.title}</div>
                  <p className="mt-1 text-xs text-[#B4BBB6]">{ch.summary}</p>
                  <p className="mt-1.5 text-xs text-[#4E8C6E]">Mitigation: {ch.mitigation}</p>
                </div>
              ))}
            </div>
          )}

          {(audioItems.length > 0 || imageItems.length > 0) && (
            <div className="mt-4 rounded-lg border border-[#252E29] bg-[#0B0E0C] px-4 py-2.5 font-mono text-xs text-[#B4BBB6]">
              Attached media batch: {audioItems.length} audio clips · {imageItems.length} camera-trap images
            </div>
          )}
        </div>
      )}
    </section>
  );
}
