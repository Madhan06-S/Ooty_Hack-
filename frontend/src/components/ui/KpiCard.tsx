import { useEffect, useState } from 'react';
import { Tooltip } from './Tooltip';

export type SemanticTone = 'gain' | 'audit' | 'loss' | 'model';

interface KpiCardProps {
  label: string;
  value: string;
  numericValue?: number;
  decimals?: number;
  suffix?: string;
  comparison: string;
  tooltip: string;
  tone: SemanticTone;
  prominent?: boolean;
}

const VALUE_COLOR: Record<SemanticTone, string> = {
  gain: 'text-[#2EAD78]',
  audit: 'text-[#E09F3E]',
  loss: 'text-[#E05A47]',
  model: 'text-[#7D9EBA]',
};

const PROMINENT_SURFACE: Record<SemanticTone, string> = {
  gain: 'border-[#2EAD78]/55 bg-[#2EAD78]/[0.10]',
  audit: 'border-[#E09F3E]/55 bg-[#E09F3E]/[0.10]',
  loss: 'border-[#E05A47]/65 bg-[#E05A47]/[0.12]',
  model: 'border-[#4D9DE0]/45 bg-[#4D9DE0]/[0.08]',
};

export function KpiCard({
  label,
  value,
  numericValue,
  decimals = 0,
  suffix = '',
  comparison,
  tooltip,
  tone,
  prominent = false,
}: KpiCardProps) {
  const [displayNum, setDisplayNum] = useState(numericValue ?? 0);

  useEffect(() => {
    if (numericValue === undefined) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setDisplayNum(numericValue);
      return;
    }

    let raf = 0;
    const start = Date.now();
    const duration = 420;
    const tick = () => {
      const p = Math.min((Date.now() - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplayNum(numericValue * (0.85 + 0.15 * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
      else setDisplayNum(numericValue);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [numericValue]);

  const renderedValue =
    numericValue !== undefined
      ? `${decimals > 0 ? displayNum.toFixed(decimals) : Math.round(displayNum)}${suffix}`
      : value;

  return (
    <div
      className={`flex flex-col justify-between rounded-xl border px-3.5 py-2.5 transition-colors ${
        prominent
          ? PROMINENT_SURFACE[tone]
          : 'border-[#24322B]/80 bg-[#0E1511]/85'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={`text-[13px] font-medium ${
            prominent ? 'text-[#E3EBE6]' : 'text-[#8E9B93]'
          }`}
        >
          {label}
        </span>
        <Tooltip text={tooltip} />
      </div>

      <div className="mt-1 flex items-baseline justify-between gap-2">
        <span
          className={`font-display text-[23px] leading-tight font-semibold tabular-nums ${VALUE_COLOR[tone]}`}
        >
          {renderedValue}
        </span>
      </div>

      <div
        className={`mt-1 truncate text-[12px] ${
          prominent ? 'text-[#D4DED8]' : 'text-[#7F8D85]'
        }`}
      >
        {comparison}
      </div>
    </div>
  );
}
