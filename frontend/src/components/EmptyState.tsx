import { UploadCloud } from 'lucide-react';
import { useDataset } from '../context/DatasetContext';

interface EmptyStateProps {
  title?: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  title = 'No dataset uploaded yet',
  description,
  actionLabel = 'Upload Data in Dataset Management',
  onAction,
}: EmptyStateProps) {
  const { setRoute } = useDataset();

  return (
    <div className="flex min-h-[340px] flex-col items-center justify-center rounded-xl border border-dashed border-[#252E29] bg-[#131815] p-8 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#252E29] bg-[#0B0E0C] text-[#4E8C6E]">
        <UploadCloud className="h-6 w-6" />
      </div>
      <h2 className="font-display mt-4 text-2xl font-semibold text-[#F2EFE9]">
        {title}
      </h2>
      <p className="mt-2 max-w-lg text-[15px] text-[#B4BBB6]">{description}</p>
      <button
        type="button"
        onClick={onAction ?? (() => setRoute('datasets'))}
        className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#4E8C6E] px-5 py-2.5 text-[15px] font-medium text-[#0B0E0C] transition-colors hover:bg-[#5FA582]"
      >
        <UploadCloud className="h-4 w-4" />
        <span>{actionLabel}</span>
      </button>
    </div>
  );
}
