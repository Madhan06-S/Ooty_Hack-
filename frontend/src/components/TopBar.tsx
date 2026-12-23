import { FolderUp, Menu, Trash2 } from 'lucide-react';
import { useDataset } from '../context/DatasetContext';

interface TopBarProps {
  onOpenMobile: () => void;
}

export function TopBar({ onOpenMobile }: TopBarProps) {
  const { status, dataset, audioItems, imageItems, setRoute, clearActiveDataset } =
    useDataset();

  const isLoaded = status === 'LIVE_DATASET_LOADED';

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#252E29] bg-[#0B0E0C] px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobile}
          className="cursor-pointer rounded-lg border border-[#252E29] bg-[#131815] p-2 text-[#F2EFE9] lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div
          className={`inline-flex items-center gap-2 rounded-md border px-3 py-1 font-mono text-xs font-medium ${
            isLoaded
              ? 'border-[#4E8C6E]/60 bg-[#4E8C6E]/15 text-[#F2EFE9]'
              : 'border-[#C89B3C]/60 bg-[#C89B3C]/12 text-[#C89B3C]'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              isLoaded ? 'bg-[#4E8C6E]' : 'bg-[#C89B3C]'
            }`}
          />
          <span>{isLoaded ? 'LIVE DATASET LOADED' : 'AWAITING UPLOAD'}</span>
        </div>

        {isLoaded && (
          <span className="hidden truncate font-mono text-xs text-[#B4BBB6] sm:inline">
            {dataset ? dataset.datasetName : 'Uploaded Media Batch'} ·{' '}
            {dataset ? `${dataset.summary.totalObservations.toLocaleString()} rows` : `${audioItems.length} audio, ${imageItems.length} images`}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2.5">
        {isLoaded && (
          <button
            type="button"
            onClick={clearActiveDataset}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#C84B31]/50 bg-[#131815] px-3 py-1.5 text-[13px] font-medium text-[#F2EFE9] transition-colors hover:border-[#C84B31] hover:bg-[#C84B31]/15"
          >
            <Trash2 className="h-3.5 w-3.5 text-[#C84B31]" />
            <span className="hidden sm:inline">Clear Active Dataset</span>
          </button>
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
