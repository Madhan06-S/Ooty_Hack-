import { motion, useScroll, useSpring } from 'framer-motion';
import { FolderOpen } from 'lucide-react';
import type { IsolatedDatasetWorkspace } from '../utils/isolatedDatasetSolver';

export type WorkspaceView =
  | 'all'
  | 'overview'
  | 'models'
  | 'trends'
  | 'audit'
  | 'solver';

interface ReadingProgressBarProps {
  workspaces: IsolatedDatasetWorkspace[];
  activeWorkspaceId: string;
  onSelectWorkspace: (id: string) => void;
  activeView: WorkspaceView;
  onSelectView: (view: WorkspaceView) => void;
}

const VIEW_TABS: Array<{ id: WorkspaceView; label: string }> = [
  { id: 'all', label: 'All Brief' },
  { id: 'overview', label: 'Overview' },
  { id: 'models', label: 'Models & Accuracy' },
  { id: 'trends', label: 'Bias & Hotspot' },
  { id: 'audit', label: 'Audit Plan' },
  { id: 'solver', label: 'Dataset Solver' },
];

export function ReadingProgressBar({
  workspaces,
  activeWorkspaceId,
  onSelectWorkspace,
  activeView,
  onSelectView,
}: ReadingProgressBarProps) {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <header className="fixed top-0 left-0 right-0 z-[100] border-b border-[#252E29] bg-[#0B0E0C] shadow-[0_10px_28px_rgba(0,0,0,0.8)]">
      <motion.div
        style={{ scaleX }}
        className="h-[2px] w-full origin-left bg-[#4E8C6E]"
      />
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <a
          href="#top"
          onClick={() => onSelectView('all')}
          className="flex shrink-0 items-center gap-2.5 text-xs tracking-widest text-[#F2EFE9] uppercase"
        >
          <span className="inline-block h-2 w-2 rounded-full bg-[#C84B31]" />
          <span className="font-mono font-semibold">Beyond the Canopy</span>
        </a>

        {/* Workspace View Switcher */}
        <nav
          aria-label="Workspace view switcher"
          className="hidden items-center gap-1 border border-[#252E29] bg-[#131815] p-1 lg:flex"
        >
          {VIEW_TABS.map((tab) => {
            const active = activeView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  onSelectView(tab.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`relative cursor-pointer px-3 py-1 font-mono text-[11px] tracking-wider uppercase transition-colors ${
                  active
                    ? 'text-[#F2EFE9]'
                    : 'text-[#9DA39E] hover:text-[#F2EFE9]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="workspace-nav-pill"
                    transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                    className="absolute inset-0 border border-[#4E8C6E]/60 bg-[#181F1B]"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Active Dataset Folder Selector + Provenance Badge */}
        <div className="flex shrink-0 items-center gap-2.5">
          <div className="flex items-center gap-1.5 border border-[#252E29] bg-[#131815] px-2.5 py-1">
            <FolderOpen className="h-3.5 w-3.5 text-[#4E8C6E]" />
            <select
              aria-label="Active dataset folder"
              value={activeWorkspaceId}
              onChange={(e) => onSelectWorkspace(e.target.value)}
              className="max-w-[155px] cursor-pointer bg-transparent font-mono text-[11px] text-[#F2EFE9] focus:outline-none"
            >
              {workspaces.map((ws) => (
                <option
                  key={ws.id}
                  value={ws.id}
                  className="bg-[#131815] text-[#F2EFE9]"
                >
                  {ws.datasetName}
                </option>
              ))}
            </select>
          </div>

          <span className="hidden border border-[#4E8C6E]/40 bg-[#131815] px-2.5 py-1 font-mono text-[11px] tracking-wider text-[#4E8C6E] sm:inline-block">
            REAL DATA · OFFLINE VERIFIED
          </span>
        </div>
      </div>
    </header>
  );
}
