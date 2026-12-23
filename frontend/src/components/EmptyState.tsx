import { UploadCloud } from 'lucide-react';
import { useDataset } from '../context/DatasetContext';

interface EmptyStateProps {
  title?: string;
  description: string;
  actionLabel?: string;
  highlights?: string[];
  onAction?: () => void;
}

export function EmptyState({
  title = 'No dataset uploaded yet',
  description,
  actionLabel = 'Upload Data in Dataset Management',
  highlights,
  onAction,
}: EmptyStateProps) {
  const { setRoute } = useDataset();

  return (
    <div className="relative overflow-hidden rounded-xl border border-dashed border-[#252E29] bg-[#131815] p-8 sm:p-12 text-center">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 0%, rgba(78,140,110,0.28), transparent 60%)',
        }}
      />
      <div className="relative mx-auto flex max-w-xl flex-col items-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#4E8C6E]/40 bg-[#0B0E0C] text-[#4E8C6E]">
          <UploadCloud className="h-6 w-6" />
        </div>
        <h2 className="font-display mt-4 text-2xl font-semibold text-[#F2EFE9]">
          {title}
        </h2>
        <p className="mt-2 text-[15px] text-[#B4BBB6]">{description}</p>

        {highlights && highlights.length > 0 && (
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {highlights.map((item) => (
              <span
                key={item}
                className="rounded-md border border-[#252E29] bg-[#0B0E0C] px-2.5 py-1 font-mono text-xs text-[#8E9791]"
              >
                {item}
              </span>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={onAction ?? (() => setRoute('datasets'))}
          className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#4E8C6E] px-5 py-2.5 text-[15px] font-medium text-[#0B0E0C] transition-colors hover:bg-[#5FA582]"
        >
          <UploadCloud className="h-4 w-4" />
          <span>{actionLabel}</span>
        </button>
      </div>
    </div>
  );
}
