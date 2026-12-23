import { Download } from 'lucide-react';
import { useDataset } from '../context/DatasetContext';

export function SystemSettingsPage() {
  const { settings, updateSettings, dataset, audioItems, imageItems, expertReviews } =
    useDataset();

  const downloadJsonReport = () => {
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
    a.download = `beyond_canopy_scientific_report.json`;
    a.click();
  };

  const downloadCsvReport = () => {
    if (!dataset?.speciesBreakdown?.length) return;
    const hdr = [
      'species_id',
      'guild',
      'dominantModality',
      'rawDetections',
      'meanOccProb',
      'genuineLosses',
      'genuineGains',
      'ghostDrops',
    ];
    const rows = [
      hdr.join(','),
      ...dataset.speciesBreakdown.map((s) =>
        [
          s.species_id,
          `"${s.guild}"`,
          s.dominantModality,
          s.rawDetections,
          s.meanOccProb,
          s.genuineLosses,
          s.genuineGains,
          s.ghostDrops,
        ].join(',')
      ),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `beyond_canopy_species_report.csv`;
    a.click();
  };

  const hasExportableData = Boolean(dataset || audioItems.length > 0 || imageItems.length > 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#F2EFE9]">
          System Settings &amp; Export
        </h1>
        <p className="mt-1 text-[15px] text-[#B4BBB6]">
          Configure open-set confidence gates, noise thresholds, sensitive wildlife coordinate masking, and export scientific reports.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-5 rounded-xl border border-[#252E29] bg-[#131815] p-6">
          <h2 className="font-display text-xl font-semibold text-[#F2EFE9]">
            Open-Set &amp; Quality Gating Thresholds
          </h2>

          <div>
            <div className="flex justify-between text-sm">
              <span className="text-[#F2EFE9]">Known Species Confidence Threshold</span>
              <span className="font-mono text-[#4E8C6E]">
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
              className="mt-2 w-full accent-[#4E8C6E]"
            />
          </div>

          <div>
            <div className="flex justify-between text-sm">
              <span className="text-[#F2EFE9]">Unknown Candidate Novelty Threshold</span>
              <span className="font-mono text-[#C84B31]">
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
              className="mt-2 w-full accent-[#C84B31]"
            />
          </div>

          <div>
            <div className="flex justify-between text-sm">
              <span className="text-[#F2EFE9]">Audio Noise SNR Gate Cutoff</span>
              <span className="font-mono text-[#C89B3C]">{settings.noiseSnrMinDb} dB</span>
            </div>
            <input
              type="range"
              min={0}
              max={15}
              step={0.5}
              value={settings.noiseSnrMinDb}
              onChange={(e) => updateSettings({ noiseSnrMinDb: Number(e.target.value) })}
              className="mt-2 w-full accent-[#C89B3C]"
            />
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#252E29] bg-[#0B0E0C] p-3.5 text-sm text-[#F2EFE9]">
            <span>Mask Sensitive Wildlife GPS Coordinates</span>
            <input
              type="checkbox"
              checked={settings.maskCoordinates}
              onChange={(e) => updateSettings({ maskCoordinates: e.target.checked })}
            />
          </label>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-[#252E29] bg-[#131815] p-6">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F2EFE9]">
              Downloadable Scientific Reports
            </h2>
            <p className="mt-2 text-[14px] text-[#B4BBB6]">
              Export active validation metrics, species predictions, discovered clusters, challenge flags, and human-reviewed statuses.
            </p>

            <div className="mt-5 grid grid-cols-3 gap-3 font-mono text-xs">
              <div className="rounded-lg border border-[#252E29] bg-[#0B0E0C] p-3">
                <div className="text-[#8E9791]">Dataset</div>
                <div className="mt-1 truncate text-[#F2EFE9]">
                  {dataset ? dataset.datasetName : 'None'}
                </div>
              </div>
              <div className="rounded-lg border border-[#252E29] bg-[#0B0E0C] p-3">
                <div className="text-[#8E9791]">Media Clips</div>
                <div className="mt-1 text-[#F2EFE9]">
                  {audioItems.length + imageItems.length}
                </div>
              </div>
              <div className="rounded-lg border border-[#252E29] bg-[#0B0E0C] p-3">
                <div className="text-[#8E9791]">Expert Reviews</div>
                <div className="mt-1 text-[#4E8C6E]">
                  {Object.keys(expertReviews).length}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={downloadJsonReport}
              disabled={!hasExportableData}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#4E8C6E] px-4 py-2.5 text-sm font-medium text-[#0B0E0C] transition-colors hover:bg-[#5FA582] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download className="h-4 w-4" />
              <span>Export Full JSON Report</span>
            </button>

            <button
              type="button"
              onClick={downloadCsvReport}
              disabled={!dataset?.speciesBreakdown?.length}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#252E29] bg-[#0B0E0C] px-4 py-2.5 text-sm font-medium text-[#F2EFE9] transition-colors hover:border-[#4E8C6E] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download className="h-4 w-4" />
              <span>Export Species Breakdown CSV</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
