import { useState } from 'react';
import { Download, SlidersHorizontal, UploadCloud, X } from 'lucide-react';
import { useDataset } from '../context/DatasetContext';

import Brand from './Brand';
import nested from '../generated/nested.json';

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
      datasetName: dataset?.datasetName,
      evaluation: dataset?.evaluationBundle,
      nestedValidation: dataset?.officialInputs? nested : undefined,
      trainingSource: dataset?.trainingSource,
      officialSyntheticInputs: dataset?.officialInputs??false,
      measurements: ['occupancy','uncertainty','raw_detection','effort'],
      pairs: dataset?.pairs,
      cleaning: dataset?.cleaning,
      fieldPlanMethod: dataset?.planMethod,
      auditSites: dataset?.auditSites,
      waveDiagnostics: dataset?.waveDiagnostics,
      settings,
      datasetSummary: dataset?.summary ?? null,
      validationReport: dataset?.validationReport ?? null,
      speciesBreakdown: dataset?.speciesBreakdown ?? [],
      challenges: dataset?.challenges ?? [],
      audioProcessed: audioItems.map(({ filename,durationSec,snrDb,rmsDb,peakFreqHz,clippedPct,qualityScore,challenges }) => ({ filename,durationSec,snrDb,rmsDb,peakFreqHz,clippedPct,qualityScore,challenges })),
      imagesAnalyzed: imageItems.map(({ filename,width,height,brightness,blurScore,qualityScore,challenges,bboxes }) => ({ filename,width,height,brightness,blurScore,qualityScore,challenges,bboxes })),
      expertReviews: Object.fromEntries(Object.entries(expertReviews).filter(([k])=>dataset&&k.startsWith(dataset.slug+':'))),
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'beyond_the_canopy_report.json';
    a.click();
    setTimeout(()=> URL.revokeObjectURL(a.href),1000);
  };

  return (
    <>
      <header className="console-head">
        <div className="desk">
          <Brand/>
          <div className="tools">
            <button className="tool" aria-label="Settings" onClick={()=>setSettingsOpen(true)}><SlidersHorizontal size={16}/></button>
            {isLoaded && <button className="tool" aria-label="Export JSON report" onClick={exportJson}><Download size={16}/><span>Export report</span></button>}
            <a href="#upload" className="tool strong"><UploadCloud size={17}/> Upload<span> data</span></a>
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
            aria-label="Analysis settings"
            className="max-h-[90svh] overflow-auto w-full max-w-md rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-4">
              <h2 className="text-[18px] font-semibold text-[#111827]">
                Analysis settings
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
                <span>Process uploads only in this browser</span>
                <input
                  type="checkbox"
                  checked={settings.localOnly}
                  onChange={(e) => updateSettings({ localOnly: e.target.checked })}
                  className="h-4 w-4 accent-[#15803D]"
                />
              </label>
            </div>

            <p className="mt-3 text-xs text-gray-600">Local processing keeps files on this device and uses a simpler survey model. Changes apply to new uploads.</p>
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
                  Browser-only mode uses the offline baseline and keeps files on this device.
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
