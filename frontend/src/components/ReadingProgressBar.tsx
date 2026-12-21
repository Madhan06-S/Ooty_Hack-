import { motion, useScroll, useSpring } from 'framer-motion';
import { FolderOpen } from 'lucide-react';
import type { IsolatedDatasetWorkspace } from '../utils/isolatedDatasetSolver';

export type WorkspaceView =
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
  { id: 'overview', label: 'Overview' },
  { id: 'models', label: 'Models & Accuracy' },
  { id: 'trends', label: 'Trends & SITE-074' },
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
    <header className="fixed top-0 left-0 right-0 z-[100] border-b border-[#222C36] bg-[#0D1117]/95 backdrop-blur-md">
      <motion.div
        style={{ scaleX }}
        className="h-[2px] w-full origin-left bg-[#2EA073]"
      />
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => {
            onSelectView('overview');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex shrink-0 cursor-pointer items-center gap-2.5 text-left"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2EA073]/15 ring-1 ring-[#2EA073]/40">
            <span className="h-2 w-2 rounded-full bg-[#2EA073]" />
          </span>
          <div>
            <div className="font-display text-sm font-semibold text-[#F3F5F7]">
              Beyond the Canopy
            </div>
            <div className="text-[11px] text-[#7D8996]">Ooty Hacks 2026</div>
          </div>
        </button>

        {/* Clean Workspace Tabs */}
        <nav
          aria-label="Primary workspace navigation"
          className="hidden items-center gap-1 rounded-lg border border-[#222C36] bg-[#141B22] p-1 md:flex"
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
                className={`relative cursor-pointer rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'text-[#F3F5F7]'
                    : 'text-[#8B97A4] hover:text-[#F3F5F7]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="workspace-nav-pill"
                    transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                    className="absolute inset-0 rounded-md bg-[#1F2A35] ring-1 ring-[#2EA073]/40"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Active Dataset Folder Selector */}
        <div className="flex shrink-0 items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-lg border border-[#222C36] bg-[#141B22] px-3 py-1.5">
            <FolderOpen className="h-3.5 w-3.5 text-[#2EA073]" />
            <select
              aria-label="Active dataset folder"
              value={activeWorkspaceId}
              onChange={(e) => onSelectWorkspace(e.target.value)}
              className="max-w-[165px] cursor-pointer bg-transparent text-xs font-medium text-[#F3F5F7] focus:outline-none"
            >
              {workspaces.map((ws) => (
                <option
                  key={ws.id}
                  value={ws.id}
                  className="bg-[#141B22] text-[#F3F5F7]"
                >
                  {ws.datasetName}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Mobile Tab Bar */}
      <div className="flex gap-1 overflow-x-auto border-t border-[#222C36] bg-[#0D1117] px-4 py-2 md:hidden">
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
              className={`shrink-0 rounded-md px-3 py-1 text-xs font-medium ${
                active
                  ? 'bg-[#1F2A35] text-[#F3F5F7] ring-1 ring-[#2EA073]/40'
                  : 'text-[#8B97A4]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
