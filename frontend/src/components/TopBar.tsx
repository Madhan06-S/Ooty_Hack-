import { FolderUp, Menu, Settings, Trash2 } from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import type { PlatformRoute } from '../types/platform';

const ROUTE_TITLES: Record<PlatformRoute, string> = {
  overview: 'Overview Dashboard',
  audio: 'Audio Intelligence',
  image: 'Image Intelligence',
  unknown: 'Unknown Biological Discovery',
  fusion: 'Multimodal Intelligence & Fusion',
  map: 'Biodiversity Map',
  evaluation: 'Model Evaluation & Calibration',
  workspace: 'Research Workspace',
  datasets: 'Dataset Management & Validation',
  settings: 'System Settings & Export',
};

interface TopBarProps {
  onOpenMobile: () => void;
}

export function TopBar({ onOpenMobile }: TopBarProps) {
  const {
    route,
    status,
    dataset,
    audioItems,
    imageItems,
    setRoute,
    clearActiveDataset,
  } = useDataset();

  const isLoaded = status === 'LIVE_DATASET_LOADED';

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-2 sm:gap-4 border-b border-[#252E29] bg-[#0B0E0C]/95 px-4 backdrop-blur-md sm:px-7">
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onOpenMobile}
          className="shrink-0 cursor-pointer rounded-lg border border-[#252E29] bg-[#131815] p-2 text-[#F2EFE9] lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div
          className={`inline-flex min-w-0 items-center gap-1.5 sm:gap-2 rounded-md border px-2 sm:px-2.5 py-1 font-mono text-[11px] sm:text-xs font-medium ${
            isLoaded
              ? 'border-[#4E8C6E]/60 bg-[#4E8C6E]/15 text-[#F2EFE9]'
              : 'border-[#C89B3C]/60 bg-[#C89B3C]/12 text-[#C89B3C]'
          }`}
        >
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${
              isLoaded ? 'bg-[#4E8C6E]' : 'bg-[#C89B3C]'
            }`}
          />
          <span className="truncate sm:hidden">{isLoaded ? 'LIVE' : 'EMPTY'}</span>
          <span className="hidden truncate sm:inline">
            {isLoaded ? 'LIVE DATASET LOADED' : 'AWAITING UPLOAD'}
          </span>
        </div>

        <span className="hidden truncate text-sm font-medium text-[#F2EFE9] md:inline">
          {ROUTE_TITLES[route]}
        </span>

        {isLoaded && (
          <span className="hidden truncate border-l border-[#252E29] pl-3 font-mono text-xs text-[#8E9791] xl:inline">
            {dataset ? dataset.datasetName : 'Uploaded Media Batch'} ·{' '}
            {dataset
              ? `${dataset.summary.totalObservations.toLocaleString()} rows`
              : `${audioItems.length} audio, ${imageItems.length} images`}
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        {isLoaded && (
          <>
            <button
              type="button"
              onClick={() => setRoute('settings')}
              className="hidden cursor-pointer items-center gap-1.5 rounded-lg border border-[#252E29] bg-[#131815] px-3 py-1.5 text-[13px] font-medium text-[#B4BBB6] transition-colors hover:border-[#4E8C6E]/60 hover:text-[#F2EFE9] md:inline-flex"
            >
              <Settings className="h-3.5 w-3.5 text-[#4E8C6E]" />
              <span>Export Report</span>
            </button>
            <button
              type="button"
              onClick={clearActiveDataset}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#C84B31]/50 bg-[#131815] px-3 py-1.5 text-[13px] font-medium text-[#F2EFE9] transition-colors hover:border-[#C84B31] hover:bg-[#C84B31]/15"
            >
              <Trash2 className="h-3.5 w-3.5 text-[#C84B31]" />
              <span className="hidden sm:inline">Clear Active Dataset</span>
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => setRoute('datasets')}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#4E8C6E] px-3.5 py-1.5 text-[13px] font-medium text-[#0B0E0C] transition-colors hover:bg-[#5FA582]"
        >
          <FolderUp className="h-3.5 w-3.5" />
          <span>Upload Data</span>
        </button>
      </div>
    </header>
  );
}
