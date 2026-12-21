import { motion, useScroll, useSpring } from 'framer-motion';
import { FileSpreadsheet, RotateCcw } from 'lucide-react';

interface ReadingProgressBarProps {
  activeCsvLabel: string | null;
  onResetCsv: () => void;
}

const NAV_ITEMS = [
  { href: '#evidence', label: 'Key Results' },
  { href: '#ghost-problem', label: 'How It Works' },
  { href: '#site-074', label: 'SITE-074' },
  { href: '#audit-planner', label: 'Field Plan' },
  { href: '#csv-loader', label: 'Upload CSV' },
  { href: '#methodology', label: 'Method' },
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
    <header className="fixed top-0 left-0 right-0 z-[100] border-b border-[#2A342E] bg-[#0B0E0C] shadow-[0_10px_28px_rgba(0,0,0,0.75)]">
      <motion.div
        style={{ scaleX }}
        className="h-[2px] w-full origin-left bg-[#4E8C6E]"
      />
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <a
          href="#top"
          className="flex items-center gap-2.5 text-xs tracking-widest text-[#F5F2EC] uppercase"
        >
          <span className="inline-block h-2 w-2 rounded-full bg-[#C84B31]" />
          <span className="font-mono font-medium">Beyond the Canopy</span>
          <span className="hidden font-mono text-[#8A928C] sm:inline">
            // OOTY HACKS 2026
          </span>
        </a>

        <nav
          aria-label="Section navigation"
          className="hidden items-center gap-6 md:flex"
        >
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="font-mono text-[11px] tracking-wider text-[#B6BCB7] uppercase transition-colors hover:text-[#F5F2EC]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          {activeCsvLabel ? (
            <div className="flex items-center gap-2 border border-[#4E8C6E]/50 bg-[#131815] px-2.5 py-1.5 font-mono text-[11px] text-[#4E8C6E]">
              <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" />
              <span className="max-w-[140px] truncate">{activeCsvLabel}</span>
              <button
                type="button"
                onClick={onResetCsv}
                title="Reset to Demo Data"
                className="ml-1 text-[#B6BCB7] transition-colors hover:text-[#F5F2EC]"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            </div>
          ) : (
            <span className="font-mono text-[11px] tracking-wider text-[#8A928C]">
              MISSION 02 · DEMO DATA
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
