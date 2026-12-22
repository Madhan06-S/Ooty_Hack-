import {
  BarChart3,
  FolderUp,
  LayoutDashboard,
  Map,
  PanelLeftClose,
  PanelLeftOpen,
  TrendingDown,
} from 'lucide-react';
import type { WorkspaceView } from './ReadingProgressBar';

interface SidebarNavProps {
  activeView: WorkspaceView;
  onSelectView: (view: WorkspaceView) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

const NAV_ITEMS: Array<{
  id: WorkspaceView;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'models', label: 'Models & Accuracy', icon: BarChart3 },
  { id: 'trends', label: 'Trends & SITE-074', icon: TrendingDown },
  { id: 'audit', label: 'Audit Plan', icon: Map },
  { id: 'solver', label: 'Dataset Solver', icon: FolderUp },
];

export function SidebarNav({
  activeView,
  onSelectView,
  collapsed,
  onToggleCollapse,
}: SidebarNavProps) {
  return (
    <>
      {/* Desktop Collapsible Sidebar */}
      <aside
        aria-label="Primary navigation"
        className={`sticky top-0 hidden h-screen shrink-0 flex-col justify-between border-r border-[#24322B] bg-[#0D1410] transition-[width] duration-200 lg:flex ${
          collapsed ? 'w-[72px]' : 'w-60'
        }`}
      >
        <div>
          <div className="flex h-14 items-center justify-between border-b border-[#24322B] px-4">
            {!collapsed && (
              <div className="flex items-center gap-2.5 overflow-hidden">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#2EAD78]/15 ring-1 ring-[#2EAD78]/40">
                  <span className="h-2 w-2 rounded-full bg-[#2EAD78]" />
                </span>
                <div className="truncate">
                  <div className="font-display truncate text-[14px] font-semibold text-[#F2F6F3]">
                    Beyond Canopy
                  </div>
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={onToggleCollapse}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="mx-auto flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#8E9B93] transition-colors hover:bg-[#18231D] hover:text-[#F2F6F3]"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          </div>

          <nav className="space-y-1 p-3">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={collapsed ? item.label : undefined}
                  onClick={() => onSelectView(item.id)}
                  className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-colors ${
                    active
                      ? 'bg-[#18231D] text-[#F2F6F3] ring-1 ring-[#2EAD78]/40'
                      : 'text-[#8E9B93] hover:bg-[#111915] hover:text-[#F2F6F3]'
                  } ${collapsed ? 'justify-center px-0' : ''}`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? 'text-[#2EAD78]' : 'text-[#8E9B93]'
                    }`}
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        {!collapsed && (
          <div className="border-t border-[#24322B] p-4 text-[13px] text-[#8E9B93]">
            <div className="font-medium text-[#F2F6F3]">Ooty Hacks 2026</div>
            <div className="mt-0.5 text-[13px]">PS2 + Mission 02 · Offline</div>
          </div>
        )}
      </aside>

      {/* Mobile Bottom/Top Strip */}
      <nav
        aria-label="Mobile navigation"
        className="flex gap-1 overflow-x-auto border-b border-[#24322B] bg-[#0D1410] px-4 py-2 lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 text-[13px] font-medium ${
                active
                  ? 'bg-[#18231D] text-[#F2F6F3] ring-1 ring-[#2EAD78]/40'
                  : 'text-[#8E9B93]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
