import { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import type { WorkspaceView } from './components/ReadingProgressBar';
import { SidebarNav } from './components/SidebarNav';
import { TopBar } from './components/TopBar';
import { StoryModeModal } from './components/StoryModeModal';
import { OverviewPanel } from './components/OverviewPanel';
import { ModelBenchmarkView } from './components/ModelBenchmarkView';
import { GhostScrollytelling } from './components/GhostScrollytelling';
import { CaseStudySite074 } from './components/CaseStudySite074';
import { AuditPlanner } from './components/AuditPlanner';
import { DatasetWorkspaceManager } from './components/DatasetWorkspaceManager';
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
    'Offline verified (0.9161 baseline / 0.9645 normalized GroupKFold)',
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

function initialViewFromUrl(): WorkspaceView {
  const tab = new URLSearchParams(window.location.search).get('tab');
  if (
    tab === 'overview' ||
    tab === 'models' ||
    tab === 'trends' ||
    tab === 'audit' ||
    tab === 'solver'
  ) {
    return tab;
  }
  return 'overview';
}

export default function App() {
  const [workspaces, setWorkspaces] = useState<IsolatedDatasetWorkspace[]>([
    BASELINE_WORKSPACE,
  ]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>(
    BASELINE_WORKSPACE.id
  );
  const [activeView, setActiveView] = useState<WorkspaceView>(initialViewFromUrl);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [storyOpen, setStoryOpen] = useState(false);

  const handleSelectView = (view: WorkspaceView) => {
    setActiveView(view);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', view);
    window.history.replaceState({}, '', url.toString());
  };

  useEffect(() => {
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
      .catch(() => {});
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

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen w-full flex-col bg-[#0A0F0C] text-[#C2CCC5] lg:flex-row">
        <SidebarNav
          activeView={activeView}
          onSelectView={handleSelectView}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar
            workspaces={workspaces}
            activeWorkspaceId={activeWorkspaceId}
            onSelectWorkspace={setActiveWorkspaceId}
            onOpenUpload={() => handleSelectView('solver')}
            onOpenStoryMode={() => setStoryOpen(true)}
          />

          <main className="w-full flex-1">
            <AnimatePresence mode="wait">
              {activeView === 'overview' && (
                <motion.div
                  key="view-overview"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                >
                  <OverviewPanel
                    workspace={activeWs}
                    onNavigate={handleSelectView}
                  />
                </motion.div>
              )}

              {activeView === 'models' && (
                <motion.div
                  key="view-models"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                >
                  <ModelBenchmarkView
                    leaderboard={activeWs.leaderboard}
                    cameraTrapStats={activeWs.summary.cameraTrapValidation}
                    trainingSource={activeWs.trainingSource}
                  />
                </motion.div>
              )}

              {activeView === 'trends' && (
                <motion.div
                  key="view-trends"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                >
                  <GhostScrollytelling
                    waves={activeWs.waveDiagnostics}
                    trends={activeWs.summary.trends}
                    totalPairs={activeWs.summary.dataset.totalPairs}
                  />
                  <CaseStudySite074
                    hotspotSite={activeWs.hotspotSite}
                    speciesTrends={activeWs.hotspotSpecies}
                  />
                </motion.div>
              )}

              {activeView === 'audit' && (
                <motion.div
                  key="view-audit"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                >
                  <AuditPlanner
                    sites={activeWs.auditSites}
                    budgetLimit={activeWs.summary.audit.budgetLimit}
                    budgetUsed={activeWs.summary.audit.budgetUsed}
                    sitesSelected={activeWs.summary.audit.sitesSelected}
                    regionsCount={activeWs.summary.audit.regions}
                  />
                </motion.div>
              )}

              {activeView === 'solver' && (
                <motion.div
                  key="view-solver"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                >
                  <DatasetWorkspaceManager
                    workspaces={workspaces}
                    activeWorkspaceId={activeWorkspaceId}
                    onSelectWorkspace={setActiveWorkspaceId}
                    onAddWorkspace={handleAddWorkspace}
                    onDeleteWorkspace={handleDeleteWorkspace}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </main>
        </div>

        <StoryModeModal
          open={storyOpen}
          onClose={() => setStoryOpen(false)}
          workspace={activeWs}
          onNavigate={handleSelectView}
        />
      </div>
    </MotionConfig>
  );
}
