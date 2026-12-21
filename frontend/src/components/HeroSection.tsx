import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import type { VerifiedSummary } from '../types/data';

interface HeroSectionProps {
  datasetStats: VerifiedSummary['dataset'];
}

export function HeroSection({ datasetStats }: HeroSectionProps) {
  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  const contourSlowY = useTransform(scrollYProgress, [0, 1], ['0%', '18%']);
  const contourFastY = useTransform(scrollYProgress, [0, 1], ['0%', '34%']);
  const contourOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.25]);
  const titleY = useTransform(scrollYProgress, [0, 1], ['0px', '48px']);

  return (
    <section
      id="top"
      ref={heroRef}
      className="relative flex min-h-[92vh] items-end overflow-hidden border-b border-[#252E29] pt-28 pb-16 sm:pb-24"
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
            <path d="M-80 670 C 310 625, 550 700, 830 660 C 1110 620, 1290 675, 1520 645" />
          </g>
          <g stroke="#4E8C6E" strokeOpacity="0.22" strokeWidth="1">
            <ellipse cx="1030" cy="310" rx="230" ry="125" transform="rotate(-11 1030 310)" />
            <ellipse cx="1030" cy="310" rx="170" ry="88" transform="rotate(-11 1030 310)" />
            <ellipse cx="1030" cy="310" rx="108" ry="52" transform="rotate(-11 1030 310)" />
          </g>
          <g stroke="#C84B31" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="3 4">
            <circle cx="1030" cy="310" r="32" />
          </g>
          <rect width="1440" height="900" fill="url(#canopy-vignette)" />
        </svg>
      </motion.div>

      <motion.div
        style={{ y: contourFastY, opacity: contourOpacity }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
      >
        <svg
          viewBox="0 0 1440 900"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
        >
          <g stroke="#252E29" strokeOpacity="0.6" strokeWidth="0.75" strokeDasharray="2 6">
            <line x1="240" y1="0" x2="240" y2="900" />
            <line x1="720" y1="0" x2="720" y2="900" />
            <line x1="1200" y1="0" x2="1200" y2="900" />
          </g>
          <text
            x="1068"
            y="292"
            fill="#C84B31"
            fillOpacity="0.75"
            fontSize="11"
            fontFamily="JetBrains Mono, monospace"
          >
            SITE-074 · 1,143m · CENTRAL
          </text>
          <text
            x="252"
            y="180"
            fill="#6C746E"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            FOREST CONSERVATION TRANSECT // W0–W3
          </text>
        </svg>
      </motion.div>

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div style={{ y: titleY }} className="max-w-4xl">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-xs tracking-[0.16em] text-[#9DA39E] uppercase"
          >
            <span className="text-[#C89B3C]">OOTY HACKS 2026</span>
            <span className="text-[#252E29]">|</span>
            <span>MISSION 02: THE GHOST POPULATION</span>
            <span className="text-[#252E29]">|</span>
            <span>WILDLIFE MONITORING BRIEF</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="font-editorial text-5xl leading-[0.98] font-normal tracking-tight text-[#F2EFE9] sm:text-7xl lg:text-[5.5rem]"
          >
            Beyond the Canopy
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="font-editorial mt-6 max-w-2xl text-xl leading-relaxed font-light italic text-[#F2EFE9]/90 sm:text-2xl"
          >
            “Discover what is truly disappearing, not merely what is no longer
            being detected.”
          </motion.p>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.24, ease: 'easeOut' }}
            className="mt-4 max-w-2xl text-sm leading-relaxed text-[#9DA39E] sm:text-base"
          >
            Rain, broken microphones, and blocked cameras make healthy wildlife
            look like they vanished. We filter out bad sensor readings to find
            where animals are <span className="text-[#F2EFE9]">actually</span>{' '}
            disappearing—and tell rangers exactly which 26 forest sites to visit
            first.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.28, ease: 'easeOut' }}
            className="mt-10 border-t border-[#252E29] pt-6"
          >
            <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
              <div>
                <div className="font-mono text-[11px] tracking-wider text-[#6C746E] uppercase">
                  Forest Coverage
                </div>
                <div className="mt-1 font-mono text-sm text-[#F2EFE9] tabular-nums">
                  {datasetStats.sites} Sites × {datasetStats.species} Species
                </div>
              </div>
              <div>
                <div className="font-mono text-[11px] tracking-wider text-[#6C746E] uppercase">
                  Survey Rounds
                </div>
                <div className="mt-1 font-mono text-sm text-[#F2EFE9] tabular-nums">
                  {datasetStats.waves} Waves (W0–W3)
                </div>
              </div>
              <div>
                <div className="font-mono text-[11px] tracking-wider text-[#6C746E] uppercase">
                  Records Checked
                </div>
                <div className="mt-1 font-mono text-sm text-[#F2EFE9] tabular-nums">
                  {datasetStats.totalObservations.toLocaleString()} total
                </div>
              </div>
              <div>
                <div className="font-mono text-[11px] tracking-wider text-[#6C746E] uppercase">
                  Known vs. Unlabelled
                </div>
                <div className="mt-1 font-mono text-sm text-[#F2EFE9] tabular-nums">
                  {datasetStats.calLabelled.toLocaleString()} CAL /{' '}
                  {datasetStats.blindUnlabelled.toLocaleString()} BLIND
                </div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.45, duration: 0.7 }}
            className="mt-10 flex items-center gap-3"
          >
            <a
              href="#evidence"
              className="group inline-flex items-center gap-2.5 border border-[#252E29] bg-[#131815] px-4 py-2 font-mono text-xs tracking-wider text-[#F2EFE9] uppercase transition-colors hover:border-[#4E8C6E]"
            >
              <span>See the Key Findings</span>
              <ArrowDown className="h-3.5 w-3.5 text-[#4E8C6E] transition-transform group-hover:translate-y-0.5" />
            </a>
            <span className="font-mono text-[11px] text-[#6C746E]">
              10-second overview below
            </span>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
