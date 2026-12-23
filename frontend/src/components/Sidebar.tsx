import {
  Activity,
  ArrowLeft,
  AudioLines,
  BarChart3,
  Camera,
  FolderUp,
  GitMerge,
  LayoutDashboard,
  Map as MapIcon,
  Microscope,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import type { PlatformRoute } from '../types/platform';

const NAV_ITEMS: Array<{
  id: PlatformRoute;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview Dashboard', icon: LayoutDashboard },
  { id: 'audio', label: 'Audio Intelligence', icon: AudioLines },
  { id: 'image', label: 'Image Intelligence', icon: Camera },
  { id: 'unknown', label: 'Unknown Discovery', icon: Sparkles },
  { id: 'fusion', label: 'Multimodal Fusion', icon: GitMerge },
  { id: 'map', label: 'Biodiversity Map', icon: MapIcon },
  { id: 'evaluation', label: 'Model Evaluation', icon: BarChart3 },
  { id: 'workspace', label: 'Research Workspace', icon: Microscope },
  { id: 'datasets', label: 'Dataset Management', icon: FolderUp },
  { id: 'settings', label: 'System Settings', icon: Settings },
];

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const { route, setRoute, dataset, audioItems, imageItems, combinedClusters } =
    useDataset();

  const unknownBadge = combinedClusters.reduce((s, c) => s + c.count, 0);

  const navContent = (
    <div className="flex h-full flex-col justify-between overflow-y-auto bg-[#0B0E0C] px-4 py-5">
      <div>
        <div className="flex items-start justify-between gap-2 border-b border-[#252E29] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#4E8C6E]/45 bg-[#131815] text-[#4E8C6E]">
              <Activity className="h-4 w-4" />
            </span>
            <div>
              <div className="font-display text-[16px] font-semibold tracking-tight text-[#F2EFE9] leading-tight">
                BEYOND THE CANOPY
              </div>
              <div className="mt-0.5 font-mono text-[10px] tracking-wider text-[#8E9791] uppercase">
                BIODIVERSITY INTELLIGENCE PLATFORM
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="cursor-pointer rounded-md p-1 text-[#B4BBB6] hover:bg-[#131815] lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <a
          href="/"
          className="mt-3.5 flex items-center gap-2 rounded-lg border border-[#252E29] bg-[#131815] px-3 py-2 text-[13px] font-medium text-[#B4BBB6] transition-colors hover:border-[#4E8C6E]/60 hover:text-[#F2EFE9]"
        >
          <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-[#4E8C6E]" />
          <span>Back to Landing Page</span>
        </a>

        <div className="mt-5 px-2 font-mono text-[10px] tracking-widest text-[#8E9791] uppercase">
          Intelligence Modules
        </div>

        <nav aria-label="Platform navigation" className="mt-2 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            const badge =
              item.id === 'audio' && audioItems.length > 0
                ? audioItems.length
                : item.id === 'image' && imageItems.length > 0
                  ? imageItems.length
                  : item.id === 'unknown' && unknownBadge > 0
                    ? unknownBadge
                    : item.id === 'workspace' && (dataset?.investigationItems.length ?? 0) > 0
                      ? dataset!.investigationItems.length
                      : null;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setRoute(item.id);
                  onCloseMobile();
                }}
                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border-l-2 px-3 py-2.5 text-left text-[14px] font-medium transition-colors ${
                  active
                    ? 'border-[#4E8C6E] bg-[#131815] text-[#F2EFE9] ring-1 ring-inset ring-[#252E29]'
                    : 'border-transparent text-[#B4BBB6] hover:bg-[#131815]/70 hover:text-[#F2EFE9]'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? 'text-[#4E8C6E]' : 'text-[#8E9791]'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {badge !== null && (
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[11px] ${
                      item.id === 'unknown'
                        ? 'bg-[#C84B31]/20 text-[#C84B31]'
                        : 'bg-[#252E29] text-[#F2EFE9]'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="mt-6 border-t border-[#252E29] pt-4 text-[12px] text-[#8E9791]">
        <div className="truncate font-mono text-[#F2EFE9]">
          {dataset ? dataset.datasetName : 'No active upload'}
        </div>
        <div className="mt-0.5">OOTY HACKS 2026 · PS2 + Mission 02</div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-[#252E29] lg:block">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-72 border-r border-[#252E29] bg-[#0B0E0C]">
            {navContent}
          </div>
          <div
            className="flex-1 bg-black/65 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden
          />
        </div>
      )}
    </>
  );
}
