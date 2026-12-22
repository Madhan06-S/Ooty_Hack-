import { BookOpen, FolderOpen, RotateCcw, Upload } from 'lucide-react';
import type { IsolatedDatasetWorkspace } from '../utils/isolatedDatasetSolver';
import { Button } from './ui/Button';

interface TopBarProps {
  workspaces: IsolatedDatasetWorkspace[];
  activeWorkspaceId: string;
  onSelectWorkspace: (id: string) => void;
  onOpenUpload: () => void;
  onOpenStoryMode: () => void;
}

export function TopBar({
  workspaces,
  activeWorkspaceId,
  onSelectWorkspace,
  onOpenUpload,
  onOpenStoryMode,
}: TopBarProps) {
  const activeWs =
    workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0];

  return (
    <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-4 border-b border-[#24322B] bg-[#0A0F0C]/95 px-6 backdrop-blur-md lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex items-center gap-2 rounded-xl border border-[#24322B] bg-[#111915] px-3 py-1.5">
          <FolderOpen className="h-4 w-4 shrink-0 text-[#2EAD78]" />
          <select
            aria-label="Active dataset folder"
            value={activeWorkspaceId}
            onChange={(e) => onSelectWorkspace(e.target.value)}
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

        <span className="hidden truncate font-mono text-[13px] text-[#8E9B93] xl:inline">
          {activeWs.folderPath}
        </span>

        {activeWorkspaceId !== workspaces[0].id && (
          <Button
            variant="ghost"
            onClick={() => onSelectWorkspace(workspaces[0].id)}
            className="px-2.5 py-1 text-[13px]"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#E09F3E]" />
            <span className="hidden sm:inline">Baseline</span>
          </Button>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Button
          variant="secondary"
          onClick={onOpenStoryMode}
          className="px-3 py-1.5 text-[13px]"
        >
          <BookOpen className="h-3.5 w-3.5 text-[#E09F3E]" />
          <span>Story Mode</span>
        </Button>

        <Button
          variant="primary"
          onClick={onOpenUpload}
          className="px-3 py-1.5 text-[13px]"
        >
          <Upload className="h-3.5 w-3.5" />
          <span>Upload Dataset</span>
        </Button>
      </div>
    </header>
  );
}
