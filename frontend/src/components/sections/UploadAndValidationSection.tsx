import { useRef, useState } from 'react';
import { CheckCircle2, ChevronDown, FolderUp, RotateCcw, UploadCloud } from 'lucide-react';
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
  const [showFlags, setShowFlags] = useState(false);

  const folderRef = useRef<HTMLInputElement>(null);
  const filesRef = useRef<HTMLInputElement>(null);

  const handleFiles = (fileList: FileList | File[] | null) => {
    const arr = fileList ? Array.from(fileList) : [];
    if (!arr.length) return;
    void uploadMixedFiles(arr, datasetName, budgetLimit);
  };

  const isLoaded = status === 'LIVE_DATASET_LOADED';
  const totalObs =
    (dataset?.summary.totalObservations ?? 0) + audioItems.length + imageItems.length;
  const totalSpecies =
    dataset?.speciesBreakdown.length ??
    new Set([
      ...audioItems.map((a) => a.predictedSpecies),
      ...imageItems.map((im) => im.predictedSpecies),
    ]).size;
  const wavesLabel = dataset?.waveDiagnostics?.length
    ? `Survey Window ${dataset.waveDiagnostics[0].wave}–${
        dataset.waveDiagnostics[dataset.waveDiagnostics.length - 1].wave
      }`
    : 'Media Batch';

  return (
    <div id="sec-upload" className="space-y-4">
      {/* Compact White Upload Status Bar (Stitch design) */}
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
        className={`rounded-[12px] border bg-white px-5 py-3.5 shadow-[0_1px_2px_rgba(17,24,39,0.04)] transition-colors ${
          dragOver ? 'border-[#15803D] bg-[#E8F4E5]/40' : 'border-[#E5E7EB]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span
              role="status"
              aria-label={isLoaded ? 'Dataset verified' : 'Awaiting upload'}
              className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${
                isLoaded ? 'bg-[#15803D]' : 'bg-[#B45309]'
              }`}
            />
            {isLoaded ? (
              <p className="text-[14px] text-[#111827]">
                <span className="font-medium text-[#15803D]">Dataset Verified: </span>
                <span className="tabular-nums">
                  {totalObs.toLocaleString()} observations · {totalSpecies} species
                </span>
              </p>
            ) : (
              <p className="text-[14px] text-[#111827]">
                <span className="font-medium">Drop or select your dataset:</span>{' '}
                <span className="text-[#4B5563]">
                  Mission CSV folder, unified manifest, JSON report, or WAV/JPG files
                </span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isLoaded ? (
              <>
                <span className="font-mono text-[12px] text-[#4B5563]">{wavesLabel}</span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F4E5] px-2.5 py-0.5 text-[12px] font-medium text-[#003916]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D]" />
                  <span>QA Passed</span>
                </span>
                {dataset && dataset.challenges.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowFlags((v) => !v)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#E5E7EB] bg-[#F8F9F7] px-2.5 py-1 text-[12px] font-medium text-[#4B5563] hover:text-[#111827]"
                  >
                    <span>Flags ({dataset.challenges.length})</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform ${showFlags ? 'rotate-180' : ''}`}
                    />
                  </button>
                )}
                <button
                  type="button"
                  onClick={clearActiveDataset}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1 text-[12px] font-medium text-[#4B5563] hover:border-[#D1D5DB] hover:text-[#111827]"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset</span>
                </button>
              </>
            ) : (
              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  aria-label="Dataset label"
                  type="text"
                  value={datasetName}
                  onChange={(e) => setDatasetName(e.target.value)}
                  className="w-36 rounded-md border border-[#E5E7EB] bg-[#F8F9F7] px-2.5 py-1.5 text-[13px] text-[#111827] focus:border-[#15803D] focus:bg-white focus:outline-none"
                />
                <input
                  aria-label="Budget units"
                  type="number"
                  min={5}
                  max={200}
                  value={budgetLimit}
                  onChange={(e) => setBudgetLimit(Math.max(5, Number(e.target.value) || 30))}
                  title="Audit Budget Units"
                  className="w-16 rounded-md border border-[#E5E7EB] bg-[#F8F9F7] px-2 py-1.5 text-center font-mono text-[13px] text-[#111827] focus:border-[#15803D] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => folderRef.current?.click()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#15803D] px-3.5 py-1.5 text-[13px] font-medium text-white hover:bg-[#2C4E32] disabled:opacity-50"
                >
                  <FolderUp className="h-3.5 w-3.5" />
                  <span>{busy ? 'Analyzing...' : 'Upload Folder'}</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => filesRef.current?.click()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-1.5 text-[13px] font-medium text-[#111827] hover:bg-[#F8F9F7]"
                >
                  <UploadCloud className="h-3.5 w-3.5 text-[#15803D]" />
                  <span>Select Files</span>
                </button>
              </div>
            )}
          </div>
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

        {validationError && (
          <div
            role="alert"
            className="mt-3 rounded-lg border border-[#B91C1C]/25 bg-[#FFEDEA] p-3.5 text-[13px] text-[#690005]"
          >
            <div className="font-semibold">Validation Error</div>
            <p className="mt-0.5">
              {typeof validationError === 'string'
                ? validationError
                : validationError.message}
            </p>
            {validationError instanceof PlatformValidationError && (
              <div className="mt-1.5 flex flex-wrap gap-4 font-mono text-[12px]">
                <span>Detected: {validationError.detectedFiles.join(', ') || 'None'}</span>
                <span className="font-semibold">
                  Missing: {validationError.missingFiles.join(', ') || 'None'}
                </span>
              </div>
            )}
          </div>
        )}

        {showFlags && dataset && dataset.challenges.length > 0 && (
          <div className="mt-3 grid gap-3 border-t border-[#E5E7EB] pt-3 md:grid-cols-2">
            {dataset.challenges.map((ch) => (
              <div key={ch.id} className="rounded-lg border border-[#E5E7EB] bg-[#F8F9F7] p-3">
                <div className="flex items-center justify-between text-xs">
                  <span
                    className={`rounded-full px-2 py-0.5 font-medium ${
                      ch.severity === 'HIGH'
                        ? 'bg-[#FFEDEA] text-[#690005]'
                        : 'bg-[#FFEDE5] text-[#532200]'
                    }`}
                  >
                    {ch.severity}
                  </span>
                  <span className="font-mono text-[#4B5563]">{ch.metric}</span>
                </div>
                <div className="mt-1 text-[13px] font-semibold text-[#111827]">{ch.title}</div>
                <p className="mt-0.5 text-[12px] text-[#4B5563]">{ch.summary}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
