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
    const duration = 900;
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

const TEN_SECOND_SUMMARY = [
  {
    tag: 'THE PROBLEM',
    title: 'Sensors go quiet in bad weather',
    body: 'Broken surveys (80 → 190) and heavy rain (0.33 → 0.48) make raw detections drop 33.4% → 21.9%, creating false "ghost" extinctions.',
    color: 'text-[#C89B3C]',
  },
  {
    tag: 'THE FIX',
    title: 'Weight surveys by reliability',
    body: 'We discount noisy, rainy, or mismatched readings across 9,728 observations—flagging uncertainty instead of crying wolf.',
    color: 'text-[#4E8C6E]',
  },
  {
    tag: 'THE ACTION',
    title: 'Focus rangers on SITE-074 + 25 sites',
    body: 'Out of 1,200 pairs, only 3 real losses remain—all at SITE-074. Our 30-unit plan picks 26 top sites across all 3 regions.',
    color: 'text-[#C84B31]',
  },
];

export function EvidenceStrip({ summary }: EvidenceStripProps) {
  const ref = useRef<HTMLElement | null>(null);
  const isInView = useInView(ref, { once: true, amount: 0.15 });

  const metrics = [
    {
      code: 'ACCURACY',
      label: 'AUROC (Unseen Sites)',
      value: summary.validation.auroc,
      decimals: 4,
      suffix: '',
      sub: 'Correctly separates present vs. absent species across held-out forest sites',
      accent: 'text-[#4E8C6E]',
    },
    {
      code: 'CALIBRATION',
      label: 'Brier Score',
      value: summary.validation.brier,
      decimals: 4,
      suffix: '',
      sub: 'Predicted odds match real-world field checks (lower is better)',
      accent: 'text-[#F5F2EC]',
    },
    {
      code: 'BALANCE',
      label: 'Macro-F1',
      value: summary.validation.macroF1,
      decimals: 4,
      suffix: '',
      sub: 'Reliable detection balance across both rare and common species',
      accent: 'text-[#4E8C6E]',
    },
    {
      code: 'BUDGET',
      label: 'Audit Budget Used',
      value: summary.audit.budgetUsed,
      decimals: 0,
      suffix: ` / ${summary.audit.budgetLimit}`,
      sub: 'Every available field unit put to work without overspending',
      accent: 'text-[#C89B3C]',
    },
    {
      code: 'COVERAGE',
      label: 'Sites Selected',
      value: summary.audit.sitesSelected,
      decimals: 0,
      suffix: '',
      sub: `SOUTH ${summary.audit.regions.SOUTH} · NORTH ${summary.audit.regions.NORTH} · CENTRAL ${summary.audit.regions.CENTRAL}`,
      accent: 'text-[#F5F2EC]',
    },
  ];

  return (
    <section
      id="evidence"
      ref={ref}
      className="border-b border-[#252E29] bg-[#0B0E0C] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* 10-Second Plain-English Executive Summary */}
        <div className="mb-14 grid grid-cols-1 gap-4 md:grid-cols-3">
          {TEN_SECOND_SUMMARY.map((item, idx) => (
            <motion.div
              key={item.tag}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.45, delay: idx * 0.06 }}
              className="border border-[#252E29] bg-[#131815] p-5"
            >
              <div className={`font-mono text-[11px] tracking-widest ${item.color}`}>
                {item.tag}
              </div>
              <h3 className="font-editorial mt-2 text-xl text-[#F5F2EC]">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#B6BCB7]">
                {item.body}
              </p>
            </motion.div>
          ))}
        </div>

        <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <span className="font-mono text-xs tracking-[0.16em] text-[#4E8C6E] uppercase">
              01 // Verified Results at a Glance
            </span>
            <h2 className="font-editorial mt-2 text-2xl font-normal text-[#F5F2EC] sm:text-3xl">
              Tested on {summary.dataset.calLabelled.toLocaleString()} known
              records, planned across 120 forest sites
            </h2>
          </div>
          <p className="font-mono text-xs text-[#8A928C]">
            Validated on unseen forest sites · Zero guesswork
          </p>
        </div>

        <div className="grid grid-cols-1 gap-px border border-[#252E29] bg-[#252E29] sm:grid-cols-2 lg:grid-cols-5">
          {metrics.map((m, idx) => (
            <motion.div
              key={m.code}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{
                duration: 0.5,
                delay: idx * 0.06,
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
                <div className="mt-2 text-sm font-medium text-[#F5F2EC]">
                  {m.label}
                </div>
              </div>
              <div className="mt-4 border-t border-[#252E29] pt-3 text-xs leading-relaxed text-[#B6BCB7]">
                {m.sub}
              </div>
            </motion.div>
          ))}
        </div>

        {/* Supplementary LILA BC Validation Strip */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.55, delay: 0.15 }}
          className="mt-4 flex flex-col justify-between gap-4 border border-[#252E29] bg-[#131815] px-6 py-4 lg:flex-row lg:items-center"
        >
          <div className="flex flex-wrap items-center gap-3">
            <span className="border border-[#4E8C6E]/50 bg-[#4E8C6E]/10 px-2 py-0.5 font-mono text-[11px] text-[#4E8C6E]">
              REAL CAMERA-TRAP CHECK
            </span>
            <span className="text-sm text-[#F5F2EC]">
              Tested on {summary.cameraTrapValidation.imagesStreamed} real
              wildlife photos (LILA BC) to auto-group species and catch bad
              frames
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-xs text-[#B6BCB7]">
            <span>
              Groups found:{' '}
              <strong className="text-[#F5F2EC]">
                {summary.cameraTrapValidation.clustersFound} clusters
              </strong>
            </span>
            <span>
              Group clarity:{' '}
              <strong className="text-[#4E8C6E]">
                {summary.cameraTrapValidation.silhouetteScore} Silhouette
              </strong>
            </span>
            <span>
              Outliers:{' '}
              <strong className="text-[#F5F2EC]">
                {summary.cameraTrapValidation.outliers}
              </strong>
            </span>
            <span>
              Low-quality flagged:{' '}
              <strong className="text-[#C89B3C]">
                {summary.cameraTrapValidation.lowQualityFlagged}/
                {summary.cameraTrapValidation.imagesStreamed}
              </strong>
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
