import { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import type { VerifiedSummary } from '../types/data';

interface EvidenceStripProps {
  summary: VerifiedSummary;
}

function CountUpValue({
  value,
  decimals = 0,
  suffix = '',
  start,
}: {
  value: number;
  decimals?: number;
  suffix?: string;
  start: boolean;
}) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!start) return;
    let rafId = 0;
    const duration = 850;
    const t0 = performance.now();

    const step = (now: number) => {
      const progress = Math.min((now - t0) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(value * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setDisplay(value);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [start, value]);

  return (
    <span className="tabular-nums">
      {decimals > 0 ? display.toFixed(decimals) : Math.round(display)}
      {suffix}
    </span>
  );
}

export function EvidenceStrip({ summary }: EvidenceStripProps) {
  const ref = useRef<HTMLElement | null>(null);
  const isInView = useInView(ref, { once: true, amount: 0.15 });

  const metrics = [
    {
      code: 'VALIDATION',
      label: 'AUROC (5-Fold Site CV)',
      value: summary.validation.auroc,
      decimals: 4,
      suffix: '',
      sub: 'Trained on CAL sites only via GroupKFold by site_id (zero spatial leakage).',
      accent: 'text-[#4E8C6E]',
    },
    {
      code: 'CALIBRATION',
      label: 'Brier Score',
      value: summary.validation.brier,
      decimals: 4,
      suffix: '',
      sub: 'Measures probability calibration accuracy against known field labels.',
      accent: 'text-[#F2EFE9]',
    },
    {
      code: 'CLASSIFICATION',
      label: 'Macro-F1 Score',
      value: summary.validation.macroF1,
      decimals: 4,
      suffix: '',
      sub: 'Balanced species presence accuracy across both common and rare guilds.',
      accent: 'text-[#4E8C6E]',
    },
    {
      code: 'CONSTRAINT',
      label: 'Audit Budget Used',
      value: summary.audit.budgetUsed,
      decimals: 0,
      suffix: ` / ${summary.audit.budgetLimit}`,
      sub: 'Full resource budget allocated without exceeding the 30-unit cap.',
      accent: 'text-[#C89B3C]',
    },
    {
      code: 'COVERAGE',
      label: 'Sites Selected',
      value: summary.audit.sitesSelected,
      decimals: 0,
      suffix: '',
      sub: `SOUTH ${summary.audit.regions.SOUTH} · NORTH ${summary.audit.regions.NORTH} · CENTRAL ${summary.audit.regions.CENTRAL} (all ≥ 2 per region).`,
      accent: 'text-[#F2EFE9]',
    },
  ];

  return (
    <section
      id="step-2"
      aria-label="Step 2: Real Data and Validation Scores"
      ref={ref}
      className="scroll-mt-20 border-b border-[#252E29] bg-[#0B0E0C] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-3xl">
            <span className="font-mono text-xs tracking-[0.16em] text-[#4E8C6E] uppercase">
              Step 2 of 6 // Real Data &amp; Validation Scores
            </span>
            <h2 className="font-editorial mt-2 text-3xl font-normal text-[#F2EFE9] sm:text-4xl">
              Verified offline performance across 120 sites &amp; 9,728 grid records
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#B6BCB7]">
              Evaluated strictly on held-out forest sites ({summary.dataset.calLabelled.toLocaleString()} CAL labelled records, {summary.dataset.blindUnlabelled.toLocaleString()} BLIND unlabelled) before selecting field-verification sites.
            </p>
          </div>
          <p className="shrink-0 font-mono text-xs text-[#9DA39E]">
            Zero train/test site leakage
          </p>
        </div>

        <div className="grid grid-cols-1 gap-px border border-[#252E29] bg-[#252E29] sm:grid-cols-2 lg:grid-cols-5">
          {metrics.map((m, idx) => (
            <motion.div
              key={m.code}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{
                duration: 0.45,
                delay: idx * 0.05,
                ease: 'easeOut',
              }}
              className="flex flex-col justify-between bg-[#131815] p-6"
            >
              <div>
                <div className="flex items-center justify-between font-mono text-[11px] text-[#8A928C]">
                  <span>{m.code}</span>
                  <span>VERIFIED</span>
                </div>
                <div
                  className={`font-editorial mt-4 text-4xl font-light tracking-tight ${m.accent}`}
                >
                  <CountUpValue
                    value={m.value}
                    decimals={m.decimals}
                    suffix={m.suffix}
                    start={isInView}
                  />
                </div>
                <div className="mt-2 text-[15px] font-medium text-[#F2EFE9]">
                  {m.label}
                </div>
              </div>
              <p className="mt-4 border-t border-[#252E29] pt-3 text-sm leading-relaxed text-[#B6BCB7]">
                {m.sub}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
