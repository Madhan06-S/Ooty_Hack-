import { motion, useScroll, useSpring } from 'framer-motion';
import { FolderOpen, Leaf } from 'lucide-react';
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
    <header className="fixed top-0 left-0 right-0 z-[100] border-b border-[#DCE5DD] bg-white/85 backdrop-blur-xl">
      <motion.div
        style={{ scaleX }}
        className="h-[3px] w-full origin-left bg-gradient-to-r from-[#16795A] via-[#3CA67E] to-[#D98218]"
      />
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => {
            onSelectView('overview');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="group flex shrink-0 cursor-pointer items-center gap-3 text-left"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-[#16795A] to-[#23966F] text-white shadow-[0_6px_16px_-6px_rgba(22,121,90,0.55)] transition-transform group-hover:scale-105">
            <Leaf className="h-4.5 w-4.5" />
          </span>
          <div>
            <div className="font-display text-base font-bold text-[#12261D] leading-tight">
              Beyond the Canopy
            </div>
            <div className="text-[11px] font-medium text-[#556B60]">
              Ooty Hacks 2026 · Field Atlas
            </div>
          </div>
        </button>

        {/* Clean Pill Navigation */}
        <nav
          aria-label="Primary workspace navigation"
          className="hidden items-center gap-1 rounded-2xl border border-[#DCE5DD] bg-[#F1F5F1] p-1 md:flex"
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
                className={`relative cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'text-[#12261D]'
                    : 'text-[#556B60] hover:text-[#12261D]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="workspace-nav-pill"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-white shadow-sm ring-1 ring-[#DCE5DD]"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Active Dataset Folder Selector */}
        <div className="flex shrink-0 items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-2xl border border-[#DCE5DD] bg-[#F6F9F6] px-3 py-1.5 transition-colors hover:border-[#9CC7B3]">
            <FolderOpen className="h-3.5 w-3.5 text-[#16795A]" />
            <select
              aria-label="Active dataset folder"
              value={activeWorkspaceId}
              onChange={(e) => onSelectWorkspace(e.target.value)}
              className="max-w-[165px] cursor-pointer bg-transparent text-xs font-semibold text-[#12261D] focus:outline-none"
            >
              {workspaces.map((ws) => (
                <option
                  key={ws.id}
                  value={ws.id}
                  className="bg-white text-[#12261D]"
                >
                  {ws.datasetName}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Mobile Tab Bar */}
      <div className="flex gap-1.5 overflow-x-auto border-t border-[#DCE5DD] bg-[#F4F7F4] px-4 py-2 md:hidden">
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
              className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-white text-[#12261D] shadow-sm ring-1 ring-[#DCE5DD]'
                  : 'text-[#556B60] hover:text-[#12261D]'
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
