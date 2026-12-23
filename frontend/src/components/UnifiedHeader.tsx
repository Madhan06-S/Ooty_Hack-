import { ArrowLeft, Download, RotateCcw } from 'lucide-react';
import { useDataset } from '../context/DatasetContext';

const SECTION_LINKS = [
  { href: '#sec-upload', label: 'Upload' },
  { href: '#sec-overview', label: 'Species' },
  { href: '#sec-models', label: 'Models' },
  { href: '#sec-discoveries', label: 'Clusters' },
  { href: '#sec-media', label: 'Media' },
  { href: '#sec-map-audit', label: 'Map & Audit' },
];

export function UnifiedHeader() {
  const {
    status,
    dataset,
    audioItems,
    imageItems,
    settings,
    expertReviews,
    clearActiveDataset,
  } = useDataset();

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

  const exportCsv = () => {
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
    a.download = 'beyond_the_canopy_species.csv';
    a.click();
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#252E29] bg-[#0B0E0C]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between gap-4 px-5 sm:px-8">
        <div className="flex min-w-0 items-center gap-4">
          <a
            href="/"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#252E29] bg-[#131815] px-2.5 py-1 text-xs font-medium text-[#B4BBB6] transition-colors hover:border-[#4E8C6E]/60 hover:text-[#F2EFE9]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#4E8C6E]" />
            <span className="hidden sm:inline">Landing</span>
          </a>

          <div className="shrink-0">
            <div className="whitespace-nowrap font-display text-lg font-semibold tracking-tight text-[#F2EFE9]">
              Beyond the Canopy
            </div>
          </div>

          <span
            className={`hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 py-0.5 font-mono text-[11px] font-medium md:inline-flex ${
              isLoaded
                ? 'border-[#4E8C6E]/50 bg-[#4E8C6E]/12 text-[#4E8C6E]'
                : 'border-[#C89B3C]/50 bg-[#C89B3C]/10 text-[#C89B3C]'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isLoaded ? 'bg-[#4E8C6E]' : 'bg-[#C89B3C]'
              }`}
            />
            {isLoaded
              ? dataset
                ? `${dataset.datasetName} (${dataset.summary.totalObservations.toLocaleString()})`
                : `${audioItems.length} audio · ${imageItems.length} img`
              : 'AWAITING UPLOAD'}
          </span>
        </div>

        {isLoaded && (
          <nav
            aria-label="Report sections"
            className="hidden items-center gap-1 xl:flex"
          >
            {SECTION_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="whitespace-nowrap rounded-md px-2.5 py-1.5 text-[13px] font-medium text-[#B4BBB6] transition-colors hover:bg-[#131815] hover:text-[#F2EFE9]"
              >
                {item.label}
              </a>
            ))}
          </nav>
        )}

        <div className="flex shrink-0 items-center gap-2">
          {isLoaded && (
            <>
              <button
                type="button"
                onClick={exportJson}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#252E29] bg-[#131815] px-2.5 py-1.5 text-xs font-medium text-[#F2EFE9] transition-colors hover:border-[#4E8C6E]"
              >
                <Download className="h-3.5 w-3.5 text-[#4E8C6E]" />
                <span className="hidden sm:inline">JSON</span>
              </button>
              {dataset?.speciesBreakdown?.length ? (
                <button
                  type="button"
                  onClick={exportCsv}
                  className="hidden cursor-pointer items-center gap-1.5 rounded-md border border-[#252E29] bg-[#131815] px-2.5 py-1.5 text-xs font-medium text-[#F2EFE9] transition-colors hover:border-[#4E8C6E] sm:inline-flex"
                >
                  <Download className="h-3.5 w-3.5 text-[#4E8C6E]" />
                  <span>CSV</span>
                </button>
              ) : null}
              <button
                type="button"
                onClick={clearActiveDataset}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#C84B31]/50 bg-[#131815] px-2.5 py-1.5 text-xs font-medium text-[#F2EFE9] transition-colors hover:border-[#C84B31] hover:bg-[#C84B31]/15"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#C84B31]" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
