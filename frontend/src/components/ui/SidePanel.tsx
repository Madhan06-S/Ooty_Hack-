import type { ReactNode } from 'react';
import { X } from 'lucide-react';

interface SidePanelProps {
  title: string;
  subtitle?: string;
  onClose?: () => void;
  children: ReactNode;
}

export function SidePanel({
  title,
  subtitle,
  onClose,
  children,
}: SidePanelProps) {
  return (
    <aside
      aria-label={title}
      className="rounded-2xl border border-[#24322B] bg-[#111915] p-6 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.6)]"
    >
      <div className="flex items-start justify-between gap-4 border-b border-[#24322B] pb-4">
        <div>
          <h3 className="text-lg font-semibold text-[#F2F6F3]">{title}</h3>
          {subtitle && (
            <p className="mt-1 text-[13px] text-[#8E9B93]">{subtitle}</p>
          )}
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="cursor-pointer rounded-lg border border-[#24322B] bg-[#18231D] p-1.5 text-[#8E9B93] hover:text-[#F2F6F3]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      <div className="mt-4">{children}</div>
    </aside>
  );
}
