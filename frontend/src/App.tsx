import { useEffect, useState } from 'react';
import Lenis from 'lenis';
import { MotionConfig } from 'framer-motion';
import { FolderOpen, RotateCcw } from 'lucide-react';
import {
  ReadingProgressBar,
  type WorkspaceView,
} from './components/ReadingProgressBar';
import { HeroSection } from './components/HeroSection';
import { ProblemSolutionStep1 } from './components/ProblemSolutionStep1';
import { EvidenceStrip } from './components/EvidenceStrip';
import { ModelBenchmarkView } from './components/ModelBenchmarkView';
import { GhostScrollytelling } from './components/GhostScrollytelling';
import { CaseStudySite074 } from './components/CaseStudySite074';
import { AuditPlanner } from './components/AuditPlanner';
import { DatasetWorkspaceManager } from './components/DatasetWorkspaceManager';
import { MethodologyFooter } from './components/MethodologyFooter';
import {
  VERIFIED_AUDIT_SITES,
  VERIFIED_SITE074_SPECIES,
  VERIFIED_SUMMARY,
  WAVE_DIAGNOSTICS,
} from './data/verifiedResults';
import { MODEL_LEADERBOARD } from './data/modelBenchmark';
import type { IsolatedDatasetWorkspace } from './utils/isolatedDatasetSolver';

const BASELINE_WORKSPACE: IsolatedDatasetWorkspace = {
  id: 'baseline-official',
  slug: 'ghost_population',
  datasetName: 'Verified Baseline (Mission 02)',
  folderPath: '~/ooty_hack/outputs/ghost_population/',
  sourceMode: 'baseline',
  trainingSource:
    'Verified offline outputs (0.9161 baseline / 0.9645 normalized GroupKFold)',
  createdAt: 'Offline Verified',
  inputFiles: [
    'sites.csv',
    'species.csv',
    'surveys.csv',
    'detector_outputs.csv',
    'habitat_by_wave.csv',
    'reference_occupancy.csv',
  ],
  leaderboard: MODEL_LEADERBOARD,
  summary: VERIFIED_SUMMARY,
  auditSites: VERIFIED_AUDIT_SITES,
  hotspotSite: VERIFIED_AUDIT_SITES[0],
  hotspotSpecies: VERIFIED_SITE074_SPECIES,
  waveDiagnostics: WAVE_DIAGNOSTICS,
};

export default function App() {
  const [workspaces, setWorkspaces] = useState<IsolatedDatasetWorkspace[]>([
    BASELINE_WORKSPACE,
  ]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>(
    BASELINE_WORKSPACE.id
  );
  const [activeView, setActiveView] = useState<WorkspaceView>('all');

  useEffect(() => {
    const lenis = new Lenis({
      duration: 0.95,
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
        lenis.scrollTo(el, { offset: -76 });
      }
    };

    document.addEventListener('click', handleAnchorClick);

    // Sync any persisted isolated dataset folders from backend if FastAPI server is running
    fetch('/api/datasets')
      .then((r) => (r.ok ? r.json() : null))
      .then(async (data) => {
        if (!data?.datasets?.length) return;
        const loaded: IsolatedDatasetWorkspace[] = [];
        for (const item of data.datasets) {
          const detailResp = await fetch(`/api/datasets/${item.slug}`);
          if (!detailResp.ok) continue;
          const detail = await detailResp.json();
          loaded.push({
            id: item.slug,
            slug: item.slug,
            datasetName: detail.datasetName ?? item.datasetName,
            folderPath: detail.folderPath,
            sourceMode: 'backend',
            trainingSource: detail.trainingSource,
            createdAt: 'Saved on disk',
            inputFiles: [],
            leaderboard: detail.leaderboard ?? MODEL_LEADERBOARD,
            summary: {
              ...detail.summary,
              cameraTrapValidation: VERIFIED_SUMMARY.cameraTrapValidation,
            },
            auditSites: detail.auditSites,
            hotspotSite: detail.hotspotSite,
            hotspotSpecies: detail.hotspotSpecies,
            waveDiagnostics: detail.waveDiagnostics,
          });
        }
        if (loaded.length > 0) {
          setWorkspaces([BASELINE_WORKSPACE, ...loaded]);
        }
      })
      .catch(() => {
        // Standalone frontend mode (backend not started) — completely normal
      });

    return () => {
      document.removeEventListener('click', handleAnchorClick);
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  const activeWs =
    workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0];

  const handleAddWorkspace = (ws: IsolatedDatasetWorkspace) => {
    setWorkspaces((prev) => [
      prev[0],
      ws,
      ...prev.slice(1).filter((p) => p.id !== ws.id),
    ]);
    setActiveWorkspaceId(ws.id);
  };

  const handleDeleteWorkspace = (id: string) => {
    const target = workspaces.find((w) => w.id === id);
    if (target?.sourceMode === 'backend') {
      void fetch(`/api/datasets/${target.slug}`, { method: 'DELETE' }).catch(
        () => {}
      );
    }
    setWorkspaces((prev) => prev.filter((w) => w.id !== id));
    if (activeWorkspaceId === id) {
      setActiveWorkspaceId(BASELINE_WORKSPACE.id);
    }
  };

  const show = (section: WorkspaceView) =>
    activeView === 'all' || activeView === section;

  return (
    <MotionConfig reducedMotion="user">
      <div className="field-grain relative min-h-screen bg-[#0B0E0C] text-[#B6BCB7]">
        <ReadingProgressBar
          workspaces={workspaces}
          activeWorkspaceId={activeWorkspaceId}
          onSelectWorkspace={setActiveWorkspaceId}
          activeView={activeView}
          onSelectView={setActiveView}
        />

        {/* Isolated Active Dataset Banner */}
        <div className="border-b border-[#252E29] bg-[#131815] pt-16">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs">
              <FolderOpen className="h-3.5 w-3.5 text-[#4E8C6E]" />
              <span className="text-[#9DA39E]">Active Folder:</span>
              <span className="font-semibold text-[#F2EFE9]">
                {activeWs.folderPath}
              </span>
              <span className="border border-[#4E8C6E]/40 bg-[#4E8C6E]/10 px-2 py-0.5 text-[11px] text-[#4E8C6E]">
                {activeWs.auditSites.length} sites ·{' '}
                {activeWs.summary.audit.sitesSelected} selected ·{' '}
                {activeWs.summary.trends.GENUINE_LOSS} losses (isolated)
              </span>
            </div>

            <div className="flex items-center gap-2">
              {activeWorkspaceId !== BASELINE_WORKSPACE.id && (
                <button
                  type="button"
                  onClick={() => setActiveWorkspaceId(BASELINE_WORKSPACE.id)}
                  className="inline-flex cursor-pointer items-center gap-1.5 border border-[#C89B3C]/60 bg-[#C89B3C]/10 px-2.5 py-1 font-mono text-[11px] text-[#F2EFE9] hover:border-[#C89B3C]"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Restore Verified Pipeline Outputs</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setActiveView('solver');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="cursor-pointer border border-[#252E29] bg-[#0B0E0C] px-2.5 py-1 font-mono text-[11px] text-[#B6BCB7] hover:border-[#4E8C6E] hover:text-[#F2EFE9]"
              >
                + Upload New Dataset Folder
              </button>
            </div>
          </div>
        </div>

        <main>
          {show('overview') && (
            <>
              <HeroSection
                datasetStats={activeWs.summary.dataset}
                cameraTrapStats={activeWs.summary.cameraTrapValidation}
              />
              <ProblemSolutionStep1 summary={activeWs.summary} />
              <EvidenceStrip summary={activeWs.summary} />
            </>
          )}

          {show('models') && (
            <div className="border-b border-[#252E29]">
              <ModelBenchmarkView
                leaderboard={activeWs.leaderboard}
                cameraTrapStats={activeWs.summary.cameraTrapValidation}
                trainingSource={activeWs.trainingSource}
              />
            </div>
          )}

          {show('trends') && (
            <>
              <GhostScrollytelling
                waves={activeWs.waveDiagnostics}
                trends={activeWs.summary.trends}
                totalPairs={activeWs.summary.dataset.totalPairs}
              />
              <CaseStudySite074
                hotspotSite={activeWs.hotspotSite}
                speciesTrends={activeWs.hotspotSpecies}
              />
            </>
          )}

          {show('audit') && (
            <AuditPlanner
              sites={activeWs.auditSites}
              budgetLimit={activeWs.summary.audit.budgetLimit}
              budgetUsed={activeWs.summary.audit.budgetUsed}
              sitesSelected={activeWs.summary.audit.sitesSelected}
              regionsCount={activeWs.summary.audit.regions}
            />
          )}

          {show('solver') && (
            <DatasetWorkspaceManager
              workspaces={workspaces}
              activeWorkspaceId={activeWorkspaceId}
              onSelectWorkspace={setActiveWorkspaceId}
              onAddWorkspace={handleAddWorkspace}
              onDeleteWorkspace={handleDeleteWorkspace}
            />
          )}
        </main>

        <MethodologyFooter summary={activeWs.summary} />
      </div>
    </MotionConfig>
  );
}
