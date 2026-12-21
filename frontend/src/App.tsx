import { useEffect, useMemo, useState } from 'react';
import Lenis from 'lenis';
import { MotionConfig } from 'framer-motion';
import { ReadingProgressBar } from './components/ReadingProgressBar';
import { HeroSection } from './components/HeroSection';
import { ProblemSolutionStep1 } from './components/ProblemSolutionStep1';
import { EvidenceStrip } from './components/EvidenceStrip';
import { GhostScrollytelling } from './components/GhostScrollytelling';
import { CaseStudySite074 } from './components/CaseStudySite074';
import { AuditPlanner } from './components/AuditPlanner';
import { CsvDropzone } from './components/CsvDropzone';
import { MethodologyFooter } from './components/MethodologyFooter';
import {
  VERIFIED_AUDIT_SITES,
  VERIFIED_SITE074_SPECIES,
  VERIFIED_SUMMARY,
  WAVE_DIAGNOSTICS,
} from './data/verifiedResults';
import type { ParsedCsvPayload } from './utils/csvParser';

export default function App() {
  const [loadedPayloads, setLoadedPayloads] = useState<
    Partial<Record<ParsedCsvPayload['kind'], ParsedCsvPayload>>
  >({});

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.0,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    const handleAnchorClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest('a[href^="#"]');
      if (!target) return;
      const href = target.getAttribute('href');
      if (!href || href === '#') return;
      const el = document.querySelector(href);
      if (el instanceof HTMLElement) {
        e.preventDefault();
        lenis.scrollTo(el, { offset: -72 });
      }
    };

    document.addEventListener('click', handleAnchorClick);

    return () => {
      document.removeEventListener('click', handleAnchorClick);
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  const handleCsvParsed = (payload: ParsedCsvPayload) => {
    setLoadedPayloads((prev) => ({
      ...prev,
      [payload.kind]: payload,
    }));
  };

  const handleResetAll = () => {
    setLoadedPayloads({});
  };

  const summary = useMemo(() => {
    const auditOverride = loadedPayloads.audit_site_plan?.auditSummary;
    const trendOverride = loadedPayloads.ecological_trends?.trendsSummary;
    const occOverride =
      loadedPayloads.occupancy_predictions?.occupancyStats ??
      loadedPayloads.reference_occupancy?.occupancyStats;
    const camOverride =
      loadedPayloads.camera_trap_quality?.cameraTrapOverride;

    return {
      ...VERIFIED_SUMMARY,
      dataset: {
        ...VERIFIED_SUMMARY.dataset,
        totalObservations:
          occOverride?.totalObservations ??
          VERIFIED_SUMMARY.dataset.totalObservations,
        calLabelled:
          occOverride?.calLabelled ?? VERIFIED_SUMMARY.dataset.calLabelled,
        blindUnlabelled:
          occOverride?.blindUnlabelled ??
          VERIFIED_SUMMARY.dataset.blindUnlabelled,
        totalPairs:
          trendOverride?.totalPairs ?? VERIFIED_SUMMARY.dataset.totalPairs,
      },
      trends: trendOverride
        ? {
            STABLE_OR_UNCERTAIN: trendOverride.STABLE_OR_UNCERTAIN,
            GENUINE_GAIN: trendOverride.GENUINE_GAIN,
            GENUINE_LOSS: trendOverride.GENUINE_LOSS,
          }
        : VERIFIED_SUMMARY.trends,
      audit: auditOverride
        ? {
            ...VERIFIED_SUMMARY.audit,
            budgetUsed: auditOverride.budgetUsed,
            sitesSelected: auditOverride.sitesSelected,
            regions: auditOverride.regions,
          }
        : VERIFIED_SUMMARY.audit,
      cameraTrapValidation: camOverride
        ? {
            ...VERIFIED_SUMMARY.cameraTrapValidation,
            imagesStreamed: camOverride.imagesStreamed,
            clustersFound:
              camOverride.clustersFound ??
              VERIFIED_SUMMARY.cameraTrapValidation.clustersFound,
            lowQualityFlagged: camOverride.lowQualityFlagged,
          }
        : VERIFIED_SUMMARY.cameraTrapValidation,
    };
  }, [loadedPayloads]);

  const auditSites =
    loadedPayloads.audit_site_plan?.auditSites ??
    loadedPayloads.sites?.auditSites ??
    VERIFIED_AUDIT_SITES;

  const site074Species =
    loadedPayloads.ecological_trends?.site074Species ??
    VERIFIED_SITE074_SPECIES;

  const waveDiagnostics = useMemo(() => {
    const occWaves = loadedPayloads.occupancy_predictions?.waveDiagnostics;
    const surveyWaves = loadedPayloads.surveys?.waveDiagnostics;
    if (!occWaves && !surveyWaves) return WAVE_DIAGNOSTICS;
    return WAVE_DIAGNOSTICS.map((base, idx) => ({
      ...base,
      ...(surveyWaves?.[idx]
        ? {
            surveys: surveyWaves[idx].surveys,
            zeroActiveSurveys: surveyWaves[idx].zeroActiveSurveys,
            meanRain: surveyWaves[idx].meanRain,
            meanNoise: surveyWaves[idx].meanNoise,
            meanObstruction: surveyWaves[idx].meanObstruction,
          }
        : {}),
      ...(occWaves?.[idx]
        ? {
            rawDetRate: occWaves[idx].rawDetRate,
            meanOccProb: occWaves[idx].meanOccProb,
            meanUncertainty: occWaves[idx].meanUncertainty,
            meanObsWeight: occWaves[idx].meanObsWeight,
          }
        : {}),
    }));
  }, [loadedPayloads]);

  const activeCsvLabel = useMemo(() => {
    const names = Object.values(loadedPayloads)
      .filter((p): p is ParsedCsvPayload => Boolean(p))
      .map((p) => p.fileName);
    if (names.length === 0) return null;
    return names.length === 1 ? names[0] : `${names.length} CSVs loaded`;
  }, [loadedPayloads]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="field-grain relative min-h-screen bg-[#0B0E0C] text-[#B6BCB7]">
        <ReadingProgressBar
          activeCsvLabel={activeCsvLabel}
          onResetCsv={handleResetAll}
        />

        <main>
          <HeroSection
            datasetStats={summary.dataset}
            cameraTrapStats={summary.cameraTrapValidation}
          />
          <ProblemSolutionStep1 summary={summary} />
          <EvidenceStrip summary={summary} />
          <GhostScrollytelling
            waves={waveDiagnostics}
            trends={summary.trends}
            totalPairs={summary.dataset.totalPairs}
          />
          <CaseStudySite074 speciesTrends={site074Species} />
          <AuditPlanner
            sites={auditSites}
            budgetLimit={summary.audit.budgetLimit}
            budgetUsed={summary.audit.budgetUsed}
            sitesSelected={summary.audit.sitesSelected}
            regionsCount={summary.audit.regions}
          />
          <CsvDropzone
            loadedPayloads={loadedPayloads}
            onCsvParsed={handleCsvParsed}
            onResetAll={handleResetAll}
          />
        </main>

        <MethodologyFooter summary={summary} />
      </div>
    </MotionConfig>
  );
}
