import { motion, useScroll, useSpring } from 'framer-motion';
import { FolderOpen, Upload } from 'lucide-react';
import type { IsolatedDatasetWorkspace } from '../utils/isolatedDatasetSolver';
import { Button } from './ui/Button';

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

  const activeWs =
    workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0];

  return (
    <header className="fixed top-0 left-0 right-0 z-[100] border-b border-[#24322B] bg-[#0A0F0C]/95 backdrop-blur-md">
      <motion.div
        style={{ scaleX }}
        className="h-[2px] w-full origin-left bg-[#2EAD78]"
      />
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => {
            onSelectView('overview');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex shrink-0 cursor-pointer items-center gap-2.5 text-left"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#2EAD78]/15 ring-1 ring-[#2EAD78]/40">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2EAD78]" />
          </span>
          <div className="whitespace-nowrap">
            <div className="font-display text-[15px] font-semibold text-[#F2F6F3]">
              Beyond the Canopy
            </div>
            <div className="text-[13px] text-[#8E9B93]">Ooty Hacks 2026</div>
          </div>
        </button>

        {/* Primary Workspace Tabs */}
        <nav
          aria-label="Primary workspace navigation"
          className="hidden items-center gap-0.5 rounded-xl border border-[#24322B] bg-[#111915] p-1 xl:flex"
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
                className={`relative cursor-pointer whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors ${
                  active
                    ? 'text-[#F2F6F3]'
                    : 'text-[#8E9B93] hover:text-[#F2F6F3]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="workspace-nav-pill"
                    transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-[#18231D] ring-1 ring-[#2EAD78]/45"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Non-Truncated Dataset Selector + Single Upload Dataset CTA */}
        <div className="flex shrink-0 items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-[#24322B] bg-[#111915] px-2.5 py-1.5">
            <FolderOpen className="h-4 w-4 shrink-0 text-[#2EAD78]" />
            <select
              aria-label="Active dataset folder"
              value={activeWorkspaceId}
              onChange={(e) => onSelectWorkspace(e.target.value)}
              title={activeWs.datasetName}
              className="w-auto cursor-pointer bg-transparent pr-1 text-[13px] font-medium text-[#F2F6F3] focus:outline-none"
            >
              {workspaces.map((ws) => (
                <option
                  key={ws.id}
                  value={ws.id}
                  className="bg-[#111915] text-[#F2F6F3]"
                >
                  {ws.datasetName}
                </option>
              ))}
            </select>
          </div>

          <Button
            variant="secondary"
            onClick={() => {
              onSelectView('solver');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="hidden whitespace-nowrap px-3 py-1.5 text-[13px] sm:inline-flex"
          >
            <Upload className="h-3.5 w-3.5 text-[#2EAD78]" />
            <span>Upload Dataset</span>
          </Button>
        </div>
      </div>

      {/* Tablet/Mobile Tab Bar */}
      <div className="flex gap-1 overflow-x-auto border-t border-[#24322B] bg-[#0A0F0C] px-4 py-2 xl:hidden">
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
              className={`shrink-0 rounded-lg px-3 py-1 text-[13px] font-medium ${
                active
                  ? 'bg-[#18231D] text-[#F2F6F3] ring-1 ring-[#2EAD78]/45'
                  : 'text-[#8E9B93]'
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
