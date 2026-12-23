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
  const [showChallenges, setShowChallenges] = useState(false);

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
  const challengeCount =
    (dataset?.challenges.length ?? 0) +
    audioItems.filter((a) => a.challenges.length > 0).length +
    imageItems.filter((i) => i.challenges.length > 0).length;

  return (
    <section id="sec-upload" aria-label="Upload and Validation" className="scroll-mt-24 space-y-5">
      {/* Compact White Upload Bar */}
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
        className={`rounded-xl border bg-white p-5 shadow-sm transition-colors sm:p-6 ${
          dragOver ? 'border-[#15803D] bg-[#F0FDF4]' : 'border-[#E5E7EB]'
        }`}
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-semibold text-[#111827] sm:text-3xl">
              Ecological Monitoring &amp; Occupancy Workbench
            </h1>
            <p className="mt-1 text-[15px] text-[#4B5563]">
              Drop or select your Mission CSV bundle folder, JSON evaluation reports, WAV/MP3 audio, or JPG/PNG photos.
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label htmlFor="u-name" className="block text-xs font-medium text-[#4B5563]">
                Dataset Name
              </label>
              <input
                id="u-name"
                type="text"
                value={datasetName}
                onChange={(e) => setDatasetName(e.target.value)}
                className="mt-1 w-40 rounded-lg border border-[#E5E7EB] bg-[#F8F9F7] px-3 py-2 text-sm text-[#111827] focus:border-[#15803D] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="u-budget" className="block text-xs font-medium text-[#4B5563]">
                Budget
              </label>
              <input
                id="u-budget"
                type="number"
                min={5}
                max={200}
                value={budgetLimit}
                onChange={(e) => setBudgetLimit(Math.max(5, Number(e.target.value) || 30))}
                className="mt-1 w-20 rounded-lg border border-[#E5E7EB] bg-[#F8F9F7] px-3 py-2 text-sm text-[#111827] focus:border-[#15803D] focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => folderRef.current?.click()}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#15803D] px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[#166534] disabled:opacity-50"
            >
              <FolderUp className="h-4 w-4" />
              <span>{busy ? 'Analyzing...' : 'Upload Folder'}</span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => filesRef.current?.click()}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-medium text-[#111827] transition-colors hover:bg-[#F8F9F7]"
            >
              <UploadCloud className="h-4 w-4 text-[#15803D]" />
              <span>Select Files</span>
            </button>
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
            className="mt-4 rounded-lg border border-[#B91C1C]/30 bg-[#FEE2E2] p-4 text-sm text-[#B91C1C]"
          >
            <div className="font-semibold">Couldn&apos;t validate uploaded files</div>
            <p className="mt-1">
              {typeof validationError === 'string'
                ? validationError
                : validationError.message}
            </p>
            {validationError instanceof PlatformValidationError && (
              <div className="mt-2 flex flex-wrap gap-4 text-xs">
                <span>Detected: {validationError.detectedFiles.join(', ') || 'None'}</span>
                <span className="font-medium">
                  Missing: {validationError.missingFiles.join(', ') || 'None'}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Single Crisp Green Validation Banner when loaded */}
      {isLoaded && (
        <div className="rounded-xl border border-[#15803D]/25 bg-[#DCFCE7] px-5 py-3.5 text-[#15803D]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-[15px] font-medium">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#15803D]" />
              <span>
                Dataset verified —{' '}
                <strong className="font-semibold">{totalObs.toLocaleString()} observations loaded</strong>{' '}
                · <strong className="font-semibold">{totalSpecies} species</strong> ·{' '}
                <strong className="font-semibold">{challengeCount} challenges flagged</strong>.
              </span>
            </div>

            <div className="flex items-center gap-2">
              {dataset && dataset.challenges.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowChallenges((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#15803D]/25 bg-white/80 px-3 py-1 text-xs font-medium text-[#15803D] hover:bg-white"
                >
                  <span>{showChallenges ? 'Hide Flags' : 'View Flags'}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${
                      showChallenges ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              )}
              <button
                type="button"
                onClick={clearActiveDataset}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#15803D]/25 bg-white px-3 py-1 text-xs font-medium text-[#111827] hover:bg-[#F8F9F7]"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#4B5563]" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {showChallenges && dataset && (
            <div className="mt-3 grid gap-3 border-t border-[#15803D]/20 pt-3 md:grid-cols-2">
              {dataset.challenges.map((ch) => (
                <div
                  key={ch.id}
                  className="rounded-lg border border-[#E5E7EB] bg-white p-3.5 text-[#111827]"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={`rounded px-2 py-0.5 font-medium ${
                        ch.severity === 'HIGH'
                          ? 'bg-[#FEE2E2] text-[#B91C1C]'
                          : 'bg-[#FEF3C7] text-[#B45309]'
                      }`}
                    >
                      {ch.severity}
                    </span>
                    <span className="font-mono text-[#4B5563]">{ch.metric}</span>
                  </div>
                  <div className="mt-1.5 font-medium">{ch.title}</div>
                  <p className="mt-0.5 text-xs text-[#4B5563]">{ch.summary}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
