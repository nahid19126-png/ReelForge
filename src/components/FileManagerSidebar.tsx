import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FileAudio,
  FileCode2,
  FileJson,
  FileText,
  Film,
  Folder,
  FolderOpen,
  Plus,
  Sparkles,
  Video,
  X,
} from 'lucide-react';
import {
  REFERENCE_HTML_FILENAME,
  REFERENCE_VIDEOS,
} from '../data/learnedReference';
import type { ReferenceVideoAsset, SfxCatalogItem, VideoProject } from '../types/studio';
import { formatTime } from '../utils/timelineMath';

interface FileManagerSidebarProps {
  projects: VideoProject[];
  activeProjectId: string;
  catalog: SfxCatalogItem[];
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectProject: (projectId: string) => void;
  onOpenAddVideo: () => void;
  onOpenReferenceHtml: () => void;
  onOpenReferenceCatalog: () => void;
  onOpenReferenceVideo: (video: ReferenceVideoAsset) => void;
  onFocusInspectorTab: (tab: 'pad' | 'script' | 'outputs') => void;
}

export const FileManagerSidebar: React.FC<FileManagerSidebarProps> = ({
  projects,
  activeProjectId,
  catalog,
  mobileOpen,
  onCloseMobile,
  onSelectProject,
  onOpenAddVideo,
  onOpenReferenceHtml,
  onOpenReferenceCatalog,
  onOpenReferenceVideo,
  onFocusInspectorTab,
}) => {
  const [refExpanded, setRefExpanded] = useState(true);
  const [videosExpanded, setVideosExpanded] = useState(true);
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({
    [activeProjectId]: true,
  });

  const toggleProjectFolder = (id: string) => {
    setExpandedFolders((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const sidebarBody = (
    <div className="flex h-full flex-col bg-[#10141D] border-r border-[#22293A] select-none">
      <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-[#22293A]">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Project Explorer
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenAddVideo}
            data-testid="sidebar-new-video-btn"
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium bg-indigo-600 hover:bg-indigo-500 text-white transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New Video
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close Explorer"
            className="lg:hidden p-1 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-2.5 space-y-3 text-xs">
        {/* reference/ folder */}
        <div>
          <button
            type="button"
            onClick={() => setRefExpanded((v) => !v)}
            className="w-full flex items-center gap-1.5 px-1.5 py-1 rounded text-left text-slate-200 hover:bg-[#192030] transition cursor-pointer"
          >
            {refExpanded ? (
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            )}
            {refExpanded ? (
              <FolderOpen className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            ) : (
              <Folder className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            )}
            <span className="font-mono font-medium truncate">reference/</span>
            <span className="ml-auto text-[10px] font-mono text-slate-500 tabular-nums">
              {REFERENCE_VIDEOS.length + 2}
            </span>
          </button>

          {refExpanded && (
            <div className="mt-1 ml-3 pl-2.5 border-l border-[#22293A] space-y-0.5">
              <button
                type="button"
                onClick={onOpenReferenceHtml}
                className="w-full flex items-center gap-2 px-2 py-1.5 rounded text-left text-slate-300 hover:bg-[#192030] hover:text-white transition cursor-pointer"
              >
                <FileCode2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span className="truncate font-mono text-[11px]">{REFERENCE_HTML_FILENAME}</span>
              </button>

              <button
                type="button"
                onClick={onOpenReferenceCatalog}
                className="w-full flex items-center gap-2 px-2 py-1.5 rounded text-left text-slate-300 hover:bg-[#192030] hover:text-white transition cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="truncate font-mono text-[11px]">learned-sfx-catalog.json</span>
                <span className="ml-auto text-[10px] font-mono text-slate-500 tabular-nums">
                  {catalog.length}
                </span>
              </button>

              <div className="pt-1 pb-0.5 px-2 text-[10px] uppercase tracking-wider text-slate-500">
                Reference Videos
              </div>

              {REFERENCE_VIDEOS.map((vid) => (
                <button
                  key={vid.id}
                  type="button"
                  onClick={() => onOpenReferenceVideo(vid)}
                  title={vid.title}
                  className="w-full flex items-center gap-2 px-2 py-1 rounded text-left text-slate-400 hover:bg-[#192030] hover:text-slate-100 transition cursor-pointer"
                >
                  <Film className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span className="truncate text-[11px]">{vid.title}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* videos/ folder */}
        <div>
          <button
            type="button"
            onClick={() => setVideosExpanded((v) => !v)}
            className="w-full flex items-center gap-1.5 px-1.5 py-1 rounded text-left text-slate-200 hover:bg-[#192030] transition cursor-pointer"
          >
            {videosExpanded ? (
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            )}
            {videosExpanded ? (
              <FolderOpen className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            ) : (
              <Folder className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            )}
            <span className="font-mono font-medium truncate">videos/</span>
            <span className="ml-auto text-[10px] font-mono text-slate-500 tabular-nums">
              {projects.length}
            </span>
          </button>

          {videosExpanded && (
            <div className="mt-1 ml-3 pl-2 border-l border-[#22293A] space-y-1">
              {projects.map((proj) => {
                const isActive = proj.id === activeProjectId;
                const isOpen = expandedFolders[proj.id] ?? isActive;

                return (
                  <div key={proj.id}>
                    <div
                      className={`flex items-center gap-1 px-1.5 py-1.5 rounded transition ${
                        isActive
                          ? 'bg-indigo-600/20 text-white border border-indigo-500/40'
                          : 'text-slate-300 hover:bg-[#192030] border border-transparent'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleProjectFolder(proj.id)}
                        aria-label={`Toggle ${proj.folderName}`}
                        className="p-0.5 text-slate-400 hover:text-white cursor-pointer"
                      >
                        {isOpen ? (
                          <ChevronDown className="w-3 h-3" />
                        ) : (
                          <ChevronRight className="w-3 h-3" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectProject(proj.id);
                          setExpandedFolders((p) => ({ ...p, [proj.id]: true }));
                          onCloseMobile();
                        }}
                        className="flex-1 flex items-center gap-1.5 text-left min-w-0 cursor-pointer"
                      >
                        <Folder
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isActive ? 'text-indigo-400' : 'text-slate-400'
                          }`}
                        />
                        <span className="font-mono text-[11px] truncate">{proj.folderName}/</span>
                      </button>
                    </div>

                    {isOpen && (
                      <div className="mt-1 ml-3 pl-2.5 border-l border-[#22293A] space-y-0.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectProject(proj.id);
                            onFocusInspectorTab('pad');
                          }}
                          className="w-full flex items-center gap-2 px-2 py-1 rounded text-left text-slate-400 hover:bg-[#192030] hover:text-slate-200 cursor-pointer"
                        >
                          <FileAudio className="w-3 h-3 text-emerald-400 shrink-0" />
                          <span className="truncate">{proj.voiceoverName}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            onSelectProject(proj.id);
                            onFocusInspectorTab('script');
                          }}
                          className="w-full flex items-center gap-2 px-2 py-1 rounded text-left text-slate-400 hover:bg-[#192030] hover:text-slate-200 cursor-pointer"
                        >
                          <FileText className="w-3 h-3 text-sky-400 shrink-0" />
                          <span className="truncate font-mono">script-timestamps.txt</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            onSelectProject(proj.id);
                            onFocusInspectorTab('pad');
                          }}
                          className="w-full flex items-center gap-2 px-2 py-1 rounded text-left text-slate-400 hover:bg-[#192030] hover:text-slate-200 cursor-pointer"
                        >
                          <FileJson className="w-3 h-3 text-amber-400 shrink-0" />
                          <span className="truncate font-mono">sfx-placements.json</span>
                          <span className="ml-auto font-mono text-[10px] text-slate-500 tabular-nums">
                            {proj.sfxCues.length}
                          </span>
                        </button>

                        <div className="px-2 py-1 text-[10px] font-mono text-slate-500 tabular-nums">
                          {proj.scenes.length} scenes · {formatTime(proj.duration)}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            onSelectProject(proj.id);
                            onFocusInspectorTab('outputs');
                          }}
                          className="w-full flex items-center gap-2 px-2 py-1 rounded text-left text-slate-400 hover:bg-[#192030] hover:text-slate-200 cursor-pointer"
                        >
                          <Video className="w-3 h-3 text-rose-400 shrink-0" />
                          <span className="truncate font-mono">recorded-outputs/</span>
                          <span className="ml-auto font-mono text-[10px] text-slate-500 tabular-nums">
                            {proj.recordedOutputs.length}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop docked explorer */}
      <aside className="hidden lg:block w-[264px] shrink-0 h-full">{sidebarBody}</aside>

      {/* Mobile slide-over explorer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[280px] max-w-[85vw] h-full">{sidebarBody}</aside>
        </div>
      )}
    </>
  );
};
