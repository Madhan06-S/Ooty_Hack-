import { motion, useScroll, useSpring } from 'framer-motion';
import { FileSpreadsheet, RotateCcw } from 'lucide-react';

interface ReadingProgressBarProps {
  activeCsvLabel: string | null;
  onResetCsv: () => void;
}

const NAV_ITEMS = [
  { href: '#step-1', label: '1. Overview' },
  { href: '#step-2', label: '2. Scores' },
  { href: '#step-3', label: '3. Survey Bias' },
  { href: '#step-4', label: '4. SITE-074' },
  { href: '#step-5', label: '5. Audit Plan' },
  { href: '#step-6', label: '6. Verify & Repro' },
];

export function ReadingProgressBar({
  activeCsvLabel,
  onResetCsv,
}: ReadingProgressBarProps) {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <header className="fixed top-0 left-0 right-0 z-[100] border-b border-[#252E29] bg-[#0B0E0C] shadow-[0_10px_28px_rgba(0,0,0,0.75)]">
      <motion.div
        style={{ scaleX }}
        className="h-[2px] w-full origin-left bg-[#4E8C6E]"
      />
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <a
          href="#top"
          className="flex shrink-0 items-center gap-2.5 text-xs tracking-widest text-[#F2EFE9] uppercase"
        >
          <span className="inline-block h-2 w-2 rounded-full bg-[#C84B31]" />
          <span className="font-mono font-medium">Beyond the Canopy</span>
          <span className="hidden font-mono text-[#8A928C] lg:inline">
            // OOTY HACKS 2026
          </span>
        </a>

        <nav
          aria-label="Primary steps navigation"
          className="hidden items-center gap-5 xl:flex"
        >
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="font-mono text-[11px] tracking-wider text-[#9DA39E] uppercase transition-colors hover:text-[#F2EFE9]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-3">
          {activeCsvLabel ? (
            <div className="flex items-center gap-2 border border-[#4E8C6E]/50 bg-[#131815] px-3 py-1.5 font-mono text-[11px] text-[#4E8C6E]">
              <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" />
              <span className="max-w-[150px] truncate">{activeCsvLabel}</span>
              <button
                type="button"
                onClick={onResetCsv}
                title="Restore Verified Pipeline Outputs"
                className="ml-1 cursor-pointer text-[#9DA39E] transition-colors hover:text-[#F2EFE9]"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            </div>
          ) : (
            <span className="border border-[#4E8C6E]/40 bg-[#131815] px-3 py-1.5 font-mono text-[11px] tracking-wider text-[#4E8C6E]">
              REAL DATA · OFFLINE VERIFIED
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
