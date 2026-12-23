import { useRef, useState } from 'react';
import { FolderUp, Trash2, UploadCloud } from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { PlatformValidationError } from '../lib/platformAnalyzer';

export function DatasetManagementPage() {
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#F2EFE9]">
            Dataset Management &amp; Validation
          </h1>
          <p className="mt-1 text-[15px] text-[#B4BBB6]">
            Central upload hub for CSV/JSON survey datasets, WAV/MP3 audio recordings, and JPG/PNG camera-trap images.
          </p>
        </div>

        {status === 'LIVE_DATASET_LOADED' && (
          <button
            type="button"
            onClick={clearActiveDataset}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#C84B31] bg-[#C84B31]/15 px-4 py-2 text-[14px] font-medium text-[#F2EFE9] transition-colors hover:bg-[#C84B31]/25"
          >
            <Trash2 className="h-4 w-4 text-[#C84B31]" />
            <span>Clear Active Dataset</span>
          </button>
        )}
      </div>

      {/* Upload Dropzone Card */}
      <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_11rem_auto_auto] md:items-end">
          <div>
            <label htmlFor="dm-name" className="block text-xs font-medium text-[#8E9791] uppercase">
              Dataset Name
            </label>
            <input
              id="dm-name"
              type="text"
              value={datasetName}
              onChange={(e) => setDatasetName(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#252E29] bg-[#0B0E0C] px-3.5 py-2 font-mono text-sm text-[#F2EFE9] focus:border-[#4E8C6E] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="dm-budget" className="block text-xs font-medium text-[#8E9791] uppercase">
              Audit Budget Units
            </label>
            <input
              id="dm-budget"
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
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#4E8C6E] px-4 py-2.5 text-[14px] font-medium text-[#0B0E0C] transition-colors hover:bg-[#5FA582] disabled:opacity-50"
          >
            <FolderUp className="h-4 w-4" />
            <span>{busy ? 'Validating...' : 'Upload Folder'}</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => filesRef.current?.click()}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#252E29] bg-[#0B0E0C] px-4 py-2.5 text-[14px] font-medium text-[#F2EFE9] transition-colors hover:border-[#4E8C6E]"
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
          className={`mt-5 rounded-xl border border-dashed p-8 text-center transition-colors ${
            dragOver
              ? 'border-[#4E8C6E] bg-[#4E8C6E]/10'
              : 'border-[#252E29] bg-[#0B0E0C]'
          }`}
        >
          <p className="text-[15px] font-medium text-[#F2EFE9]">
            Drag and drop CSV/JSON datasets, WAV/MP3 recordings, or JPG/PNG camera-trap photos
          </p>
          <p className="mt-2 font-mono text-xs text-[#8E9791]">
            Supported: 5-file Mission CSV bundle (+ reference_occupancy.csv) · unified_manifest.csv · evaluation_report.json · WAV/MP3 · JPG/PNG
          </p>
        </div>

        {/* Supported Upload Formats Guide when idle */}
        {!dataset && audioItems.length === 0 && imageItems.length === 0 && !validationError && (
          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-lg border border-[#252E29] bg-[#0B0E0C] p-3.5">
              <div className="font-mono text-xs font-semibold text-[#4E8C6E]">
                1. Survey CSV Bundle
              </div>
              <p className="mt-1 text-xs text-[#B4BBB6]">
                sites.csv, species.csv, surveys.csv, detector_outputs.csv, habitat_by_wave.csv (+ optional reference_occupancy.csv)
              </p>
            </div>
            <div className="rounded-lg border border-[#252E29] bg-[#0B0E0C] p-3.5">
              <div className="font-mono text-xs font-semibold text-[#C89B3C]">
                2. Unified / Evaluation JSON
              </div>
              <p className="mt-1 text-xs text-[#B4BBB6]">
                unified_manifest.csv with multimodal predictions, or evaluation_report.json / all_metrics_report.json
              </p>
            </div>
            <div className="rounded-lg border border-[#252E29] bg-[#0B0E0C] p-3.5">
              <div className="font-mono text-xs font-semibold text-[#F2EFE9]">
                3. Raw Bioacoustics &amp; Photos
              </div>
              <p className="mt-1 text-xs text-[#B4BBB6]">
                Direct .wav / .mp3 acoustic clips and .jpg / .png camera-trap frames for real-time DSP and QA.
              </p>
            </div>
          </div>
        )}

        {/* Explicit Validation Rejection Alert */}
        {validationError && (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-[#C84B31] bg-[#C84B31]/12 p-5"
          >
            <div className="font-mono text-xs font-semibold text-[#C84B31] uppercase">
              Validation Status: Rejected
            </div>
            <p className="mt-1 text-[14px] text-[#F2EFE9]">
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

      {/* Validation Report & Challenge Audit Flags */}
      {dataset && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#4E8C6E]/50 bg-[#131815] p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#252E29] pb-4">
              <div>
                <span className="rounded bg-[#4E8C6E]/20 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#4E8C6E]">
                  FILE STATUS: {dataset.validationReport.status.toUpperCase()}
                </span>
                <h2 className="font-display mt-2 text-2xl font-semibold text-[#F2EFE9]">
                  Validation Report — {dataset.datasetName}
                </h2>
                <p className="mt-1 text-[14px] text-[#B4BBB6]">{dataset.trainingSource}</p>
              </div>

              <div className="font-mono text-xs text-[#B4BBB6]">
                Engine: {dataset.executionMode} · {dataset.validationReport.spatialLeakageCheck}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-lg border border-[#252E29] bg-[#0B0E0C] p-3.5">
                <div className="text-xs text-[#8E9791]">Files / Total Rows</div>
                <div className="font-mono mt-1 text-lg font-semibold text-[#F2EFE9]">
                  {dataset.validationReport.filesDetected.length} / {dataset.validationReport.totalRows.toLocaleString()}
                </div>
              </div>
              <div className="rounded-lg border border-[#252E29] bg-[#0B0E0C] p-3.5">
                <div className="text-xs text-[#8E9791]">Ground-Truth Labels</div>
                <div className="font-mono mt-1 text-lg font-semibold text-[#4E8C6E]">
                  {dataset.validationReport.hasReferenceLabels
                    ? `${dataset.validationReport.calLabelRows.toLocaleString()} CAL`
                    : 'None (Blind)'}
                </div>
              </div>
              <div className="rounded-lg border border-[#252E29] bg-[#0B0E0C] p-3.5">
                <div className="text-xs text-[#8E9791]">Hygiene Fixes</div>
                <div className="font-mono mt-1 text-lg font-semibold text-[#C89B3C]">
                  {dataset.validationReport.unstrippedWaveKeysFixed} keys · {dataset.validationReport.duplicateHabitatRowsMerged} dups
                </div>
              </div>
              <div className="rounded-lg border border-[#252E29] bg-[#0B0E0C] p-3.5">
                <div className="text-xs text-[#8E9791]">Silent Zero-Min Surveys</div>
                <div className="font-mono mt-1 text-lg font-semibold text-[#C84B31]">
                  {dataset.validationReport.zeroActiveSurveys}
                </div>
              </div>
            </div>

            {dataset.speciesBreakdown.length > 0 && (
              <div className="mt-5">
                <div className="text-xs font-semibold text-[#8E9791] uppercase">
                  Detected Species Types ({dataset.speciesBreakdown.length})
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {dataset.speciesBreakdown.map((sp) => (
                    <span
                      key={sp.species_id}
                      className="rounded-md border border-[#252E29] bg-[#0B0E0C] px-2.5 py-1 font-mono text-xs text-[#F2EFE9]"
                    >
                      <span className="text-[#4E8C6E]">{sp.species_id}</span> · {sp.guild} ({sp.dominantModality})
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-5 space-y-2">
              <div className="text-xs font-semibold text-[#8E9791] uppercase">
                Detected Columns Per File
              </div>
              <div className="grid gap-2 md:grid-cols-2">
                {Object.entries(dataset.validationReport.columnsDetected).map(([fname, cols]) => (
                  <div key={fname} className="rounded border border-[#252E29] bg-[#0B0E0C] p-3 font-mono text-xs">
                    <span className="font-semibold text-[#4E8C6E]">{fname}:</span>{' '}
                    <span className="text-[#B4BBB6]">{cols.join(', ')}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Challenge Audit Flags */}
          <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6">
            <h2 className="font-display text-xl font-semibold text-[#F2EFE9]">
              Challenge Audit Flags
            </h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {dataset.challenges.map((ch) => (
                <div key={ch.id} className="rounded-lg border border-[#252E29] bg-[#0B0E0C] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono text-xs font-semibold ${
                        ch.severity === 'HIGH' ? 'text-[#C84B31]' : 'text-[#C89B3C]'
                      }`}
                    >
                      {ch.severity}
                    </span>
                    <span className="font-mono text-xs text-[#B4BBB6]">{ch.metric}</span>
                  </div>
                  <div className="mt-1.5 font-semibold text-[#F2EFE9]">{ch.title}</div>
                  <p className="mt-1 text-sm text-[#B4BBB6]">{ch.summary}</p>
                  <p className="mt-2 border-t border-[#252E29] pt-2 text-xs text-[#4E8C6E]">
                    Mitigation: {ch.mitigation}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {(audioItems.length > 0 || imageItems.length > 0) && (
        <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6">
          <h2 className="font-display text-xl font-semibold text-[#F2EFE9]">
            Active Uploaded Media Summary
          </h2>
          <p className="mt-1 font-mono text-xs text-[#B4BBB6]">
            {audioItems.length} audio recordings loaded · {imageItems.length} camera-trap images loaded
          </p>
        </div>
      )}
    </div>
  );
}
