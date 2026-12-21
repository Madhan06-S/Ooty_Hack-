import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import type { VerifiedSummary } from '../types/data';

interface HeroSectionProps {
  datasetStats: VerifiedSummary['dataset'];
  cameraTrapStats: VerifiedSummary['cameraTrapValidation'];
}

export function HeroSection({
  datasetStats,
  cameraTrapStats,
}: HeroSectionProps) {
  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  const contourSlowY = useTransform(scrollYProgress, [0, 1], ['0%', '16%']);
  const contourOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.25]);
  const titleY = useTransform(scrollYProgress, [0, 1], ['0px', '36px']);

  return (
    <section
      id="top"
      aria-label="Hero and Data Provenance"
      ref={heroRef}
      className="relative overflow-hidden border-b border-[#252E29] pt-28 pb-16 sm:pt-32 sm:pb-24"
    >
      {/* Parallax Topographic Contour Backdrop */}
      <motion.div
        style={{ y: contourSlowY, opacity: contourOpacity }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
      >
        <svg
          viewBox="0 0 1440 900"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
        >
          <defs>
            <radialGradient id="canopy-vignette" cx="50%" cy="42%" r="68%">
              <stop offset="0%" stopColor="#131815" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#0B0E0C" stopOpacity="0.96" />
            </radialGradient>
          </defs>
          <g stroke="#252E29" strokeWidth="1">
            <path d="M-80 210 C 180 120, 410 310, 690 220 C 970 130, 1180 260, 1520 170" />
            <path d="M-80 265 C 210 185, 430 355, 710 275 C 990 195, 1190 315, 1520 225" />
            <path d="M-80 320 C 230 245, 450 400, 730 330 C 1010 260, 1210 370, 1520 285" />
            <path d="M-80 380 C 250 310, 470 450, 750 390 C 1030 330, 1230 425, 1520 350" />
            <path d="M-80 445 C 260 385, 490 505, 770 450 C 1050 395, 1245 480, 1520 420" />
            <path d="M-80 515 C 270 465, 510 565, 790 515 C 1070 465, 1265 540, 1520 490" />
            <path d="M-80 590 C 290 545, 530 630, 810 585 C 1090 540, 1280 605, 1520 565" />
          </g>
          <g stroke="#4E8C6E" strokeOpacity="0.22" strokeWidth="1">
            <ellipse cx="1050" cy="280" rx="230" ry="125" transform="rotate(-11 1050 280)" />
            <ellipse cx="1050" cy="280" rx="170" ry="88" transform="rotate(-11 1050 280)" />
            <ellipse cx="1050" cy="280" rx="108" ry="52" transform="rotate(-11 1050 280)" />
          </g>
          <g stroke="#C84B31" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="3 4">
            <circle cx="1050" cy="280" r="32" />
          </g>
          <rect width="1440" height="900" fill="url(#canopy-vignette)" />
        </svg>
      </motion.div>

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div style={{ y: titleY }} className="max-w-4xl">
          <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-xs tracking-[0.16em] text-[#9DA39E] uppercase">
            <span className="text-[#C89B3C]">OOTY HACKS 2026</span>
            <span className="text-[#252E29]">|</span>
            <span>PROBLEM STATEMENT PS2 + MISSION 02: THE GHOST POPULATION</span>
          </div>

          <h1 className="font-editorial text-5xl leading-[1.02] font-normal tracking-tight text-[#F2EFE9] sm:text-7xl lg:text-[5.25rem]">
            Beyond the Canopy
          </h1>

          <p className="font-editorial mt-5 max-w-2xl text-xl leading-relaxed font-light italic text-[#F2EFE9]/90 sm:text-2xl">
            “Discover what is truly disappearing, not merely what is no longer
            being detected.”
          </p>

          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-[#B6BCB7] sm:text-base">
            An offline multimodal wildlife intelligence platform combining
            open-set audio and camera-trap vision (PS2) with sampling-bias
            corrected occupancy modeling and constrained ranger audit planning
            (Mission 02).
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a
              href="#step-1"
              className="group inline-flex items-center gap-2.5 border border-[#4E8C6E]/60 bg-[#131815] px-5 py-2.5 font-mono text-xs tracking-wider text-[#F2EFE9] uppercase transition-colors hover:border-[#4E8C6E]"
            >
              <span>Start 6-Step Walkthrough</span>
              <ArrowDown className="h-3.5 w-3.5 text-[#4E8C6E] transition-transform group-hover:translate-y-0.5" />
            </a>
            <a
              href="#step-6"
              className="font-mono text-xs tracking-wider text-[#9DA39E] underline-offset-4 hover:text-[#F2EFE9] hover:underline"
            >
              Jump to Live CSV Verification &amp; Reproducibility
            </a>
          </div>
        </motion.div>

        {/* Compact Data Provenance Strip */}
        <div
          aria-label="Data Provenance"
          className="mt-12 border border-[#252E29] bg-[#131815] p-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#252E29] pb-3">
            <h2 className="font-mono text-xs font-medium tracking-[0.14em] text-[#4E8C6E] uppercase">
              Data Provenance — Verified Datasets Only
            </h2>
            <span className="font-mono text-xs text-[#9DA39E]">
              Source: ~/ooty_hack/data/ &amp; outputs/ghost_population/
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div>
              <h3 className="text-[15px] font-semibold text-[#F2EFE9]">
                1. Core PS2 Real-World Vision Validation
              </h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-[#B6BCB7]">
                {cameraTrapStats.imagesStreamed} streamed LILA BC camera-trap
                images embedded with {cameraTrapStats.encoder} and clustered via{' '}
                {cameraTrapStats.clustering}: {cameraTrapStats.clustersFound}{' '}
                clusters found, {cameraTrapStats.silhouetteScore} Silhouette
                Score, {cameraTrapStats.outliers} outliers,{' '}
                {cameraTrapStats.lowQualityFlagged}/
                {cameraTrapStats.imagesStreamed} low-quality frame flagged.
              </p>
            </div>

            <div>
              <h3 className="text-[15px] font-semibold text-[#F2EFE9]">
                2. Mission 02 Official Dataset (6 CSVs)
              </h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-[#B6BCB7]">
                <code className="font-mono text-xs text-[#F2EFE9]">sites.csv</code>{' '}
                (120),{' '}
                <code className="font-mono text-xs text-[#F2EFE9]">species.csv</code>{' '}
                (10),{' '}
                <code className="font-mono text-xs text-[#F2EFE9]">surveys.csv</code>{' '}
                (5,864),{' '}
                <code className="font-mono text-xs text-[#F2EFE9]">
                  detector_outputs.csv
                </code>{' '}
                (58,637),{' '}
                <code className="font-mono text-xs text-[#F2EFE9]">
                  habitat_by_wave.csv
                </code>{' '}
                (492),{' '}
                <code className="font-mono text-xs text-[#F2EFE9]">
                  reference_occupancy.csv
                </code>{' '}
                ({datasetStats.calLabelled.toLocaleString()} CAL labelled). Total
                grid:{' '}
                <strong className="text-[#F2EFE9]">
                  {datasetStats.totalObservations.toLocaleString()} observations
                </strong>{' '}
                ({datasetStats.calLabelled.toLocaleString()} CAL labelled,{' '}
                {datasetStats.blindUnlabelled.toLocaleString()} BLIND
                unlabelled).
              </p>
            </div>
          </div>

          <p className="mt-5 border-t border-[#252E29] pt-3 text-sm text-[#9DA39E]">
            <strong className="text-[#C89B3C]">Pipeline Smoke Test Note:</strong>{' '}
            An 18-sample synthetic test is used ONLY to verify code runs
            end-to-end (not reported as field accuracy).
          </p>
        </div>
      </div>
    </section>
  );
}
