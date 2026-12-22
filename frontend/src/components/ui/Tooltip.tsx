import { useState, type ReactNode } from 'react';
import { HelpCircle } from 'lucide-react';

interface TooltipProps {
  text: string;
  children?: ReactNode;
}

export function Tooltip({ text, children }: TooltipProps) {
  const [open, setOpen] = useState(false);

  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        aria-label={text}
        className="inline-flex cursor-pointer items-center text-[#8E9B93] transition-colors hover:text-[#F2F6F3]"
      >
        {children ?? <HelpCircle className="h-4 w-4" />}
      </button>
      {open && (
        <span
          role="tooltip"
          className="absolute bottom-full left-1/2 z-50 mb-2 w-64 -translate-x-1/2 rounded-xl border border-[#2A3B32] bg-[#18231D] p-3 text-[13px] leading-relaxed font-normal text-[#F2F6F3] shadow-xl"
        >
          {text}
        </span>
      )}
    </span>
  );
}
