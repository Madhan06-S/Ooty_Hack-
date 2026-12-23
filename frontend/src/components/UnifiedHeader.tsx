import { useState } from 'react';
import { ArrowLeft, Download, SlidersHorizontal, Trees, UploadCloud, X } from 'lucide-react';
import { useDataset } from '../context/DatasetContext';

const NAV_LINKS = [
  { href: '#overview', label: 'Overview', defaultActive: true },
  { href: '#models', label: 'Models', defaultActive: false },
  { href: '#clusters', label: 'Clusters', defaultActive: false },
  { href: '#audit-plan', label: 'Audit Plan', defaultActive: false },
];

export function UnifiedHeader() {
  const {
    status,
    dataset,
    audioItems,
    imageItems,
    settings,
    updateSettings,
    expertReviews,
    clearActiveDataset,
  } = useDataset();
  const [settingsOpen, setSettingsOpen] = useState(false);

  const isLoaded = status === 'LIVE_DATASET_LOADED';

  const exportJson = () => {
    const report = {
      exportedAt: new Date().toISOString(),
      settings,
      datasetSummary: dataset?.summary ?? null,
      validationReport: dataset?.validationReport ?? null,
      speciesBreakdown: dataset?.speciesBreakdown ?? [],
      challenges: dataset?.challenges ?? [],
      audioProcessed: audioItems.map(({ url: _u, waveform: _w, spectrogram: _s, ...rest }) => rest),
      imagesAnalyzed: imageItems.map(({ previewUrl: _p, featureVec: _f, ...rest }) => rest),
      expertReviews,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'beyond_the_canopy_report.json';
    a.click();
  };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:gap-6 sm:px-8">
          <div className="flex min-w-0 items-center gap-2 sm:gap-8">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <a
                href="/"
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#E5E7EB] bg-[#F8F9F7] px-2 py-1 text-xs font-medium text-[#4B5563] transition-colors hover:border-[#D1D5DB] hover:text-[#111827]"
                title="Back to Landing Page"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-[#15803D]" />
                <span className="hidden sm:inline">Landing</span>
              </a>

              <a href="#overview" className="flex min-w-0 items-center gap-2 text-[#111827]">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#E8F4E5] text-[#15803D]">
                  <Trees className="h-[18px] w-[18px]" />
                </span>
                <span className="truncate text-[14px] sm:text-[15px] font-semibold tracking-[-0.01em] text-[#111827]">
                  Beyond the Canopy
                </span>
              </a>
            </div>

            <nav aria-label="Primary navigation" className="hidden items-center gap-2 md:flex">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors duration-150 ${
                    item.defaultActive
                      ? 'bg-[#F3F4F6] text-[#111827]'
                      : 'text-[#4B5563] hover:bg-[#F8F9F7] hover:text-[#111827]'
                  }`}
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white p-2 text-[13px] font-medium text-[#4B5563] transition-colors hover:bg-[#F8F9F7] hover:text-[#111827] sm:px-2.5"
              aria-label="Open quality settings"
              title="Settings & Export"
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span className="hidden sm:inline">Settings</span>
            </button>

            <a
              href="#overview"
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#15803D] px-3 py-2 text-[12px] font-medium text-white shadow-xs transition-colors duration-150 hover:bg-[#2C4E32] sm:px-4 sm:text-[13px]"
            >
              <UploadCloud className="h-4 w-4" />
              <span className="sm:hidden">Upload</span>
              <span className="hidden sm:inline">Upload Dataset</span>
            </a>
          </div>
        </div>
      </header>

      {/* Clean Light Settings Modal */}
      {settingsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4 backdrop-blur-xs"
          onClick={() => setSettingsOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Detection and Quality Gates"
            className="w-full max-w-md rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-4">
              <h2 className="text-[18px] font-semibold text-[#111827]">
                Detection &amp; Quality Gates
              </h2>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="cursor-pointer rounded-md p-1.5 text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]"
                aria-label="Close settings"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-5 text-[13px]">
              <div>
                <div className="flex justify-between font-medium text-[#111827]">
                  <span>Known Species Confidence Gate</span>
                  <span className="font-mono text-[#15803D]">
                    {(settings.knownConfidenceThreshold * 100).toFixed(0)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.4}
                  max={0.95}
                  step={0.01}
                  value={settings.knownConfidenceThreshold}
                  onChange={(e) =>
                    updateSettings({ knownConfidenceThreshold: Number(e.target.value) })
                  }
                  className="mt-2 w-full accent-[#15803D]"
                />
              </div>

              <div>
                <div className="flex justify-between font-medium text-[#111827]">
                  <span>Novelty Anomaly Threshold</span>
                  <span className="font-mono text-[#B91C1C]">
                    {(settings.unknownNoveltyThreshold * 100).toFixed(0)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={0.85}
                  step={0.01}
                  value={settings.unknownNoveltyThreshold}
                  onChange={(e) =>
                    updateSettings({ unknownNoveltyThreshold: Number(e.target.value) })
                  }
                  className="mt-2 w-full accent-[#B91C1C]"
                />
              </div>

              <div>
                <div className="flex justify-between font-medium text-[#111827]">
                  <span>Audio SNR Gate Cutoff</span>
                  <span className="font-mono text-[#B45309]">{settings.noiseSnrMinDb} dB</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={15}
                  step={0.5}
                  value={settings.noiseSnrMinDb}
                  onChange={(e) => updateSettings({ noiseSnrMinDb: Number(e.target.value) })}
                  className="mt-2 w-full accent-[#B45309]"
                />
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#E5E7EB] bg-[#F8F9F7] px-4 py-3 font-medium text-[#111827]">
                <span>Mask Sensitive Wildlife Coordinates</span>
                <input
                  type="checkbox"
                  checked={settings.maskCoordinates}
                  onChange={(e) => updateSettings({ maskCoordinates: e.target.checked })}
                  className="h-4 w-4 accent-[#15803D]"
                />
              </label>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] pt-4">
              {isLoaded ? (
                <>
                  <button
                    type="button"
                    onClick={exportJson}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2 text-[13px] font-medium text-[#111827] hover:bg-[#F8F9F7]"
                  >
                    <Download className="h-4 w-4 text-[#15803D]" />
                    <span>Export JSON Report</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      clearActiveDataset();
                      setSettingsOpen(false);
                    }}
                    className="cursor-pointer rounded-lg border border-[#B91C1C]/20 bg-[#FFEDEA] px-3.5 py-2 text-[13px] font-medium text-[#690005] hover:bg-[#FEE2E2]"
                  >
                    Clear Dataset
                  </button>
                </>
              ) : (
                <span className="text-xs text-[#4B5563]">
                  Configure thresholds before uploading your dataset batch.
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
