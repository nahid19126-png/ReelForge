import React from 'react';
import {
  Clapperboard,
  CloudUpload,
  FolderOpen,
  Layers,
  Plus,
  Sparkles,
} from 'lucide-react';
import type { VideoProject } from '../types/studio';
import { formatEnglishDuration } from '../utils/banglaFormat';

interface ProjectsViewProps {
  projects: VideoProject[];
  activeProjectId: string;
  driveConnected: boolean;
  onOpenProjectInStudio: (projectId: string) => void;
  onInspectProjectAssets: (projectId: string) => void;
  onOpenAddVideo: () => void;
  onSyncProjectToDrive: (project: VideoProject) => void;
}

export const ProjectsView: React.FC<ProjectsViewProps> = ({
  projects,
  activeProjectId,
  driveConnected,
  onOpenProjectInStudio,
  onInspectProjectAssets,
  onOpenAddVideo,
  onSyncProjectToDrive,
}) => {
  return (
    <div className="flex-1 overflow-y-auto bg-[#F7F9FB] text-slate-900">
      <div className="max-w-5xl mx-auto px-4 sm:px-8 py-6 sm:py-10 pb-24 lg:pb-12 space-y-6">
        {/* Header Row */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900">
              My Projects
            </h1>
            <p className="text-sm text-slate-600 mt-1 tabular-nums">
              {projects.length} video {projects.length === 1 ? 'project' : 'projects'} · New videos and manual edits stay preserved automatically
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenAddVideo}
            data-testid="projects-add-new-btn"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 py-2.5 text-sm shadow-sm transition cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            New Video Project
          </button>
        </div>

        {/* Dynamic Project Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4" data-testid="projects-list">
          {projects.map((proj, index) => {
            const isActive = proj.id === activeProjectId;
            const updatedLabel = new Date(proj.updatedAt).toLocaleDateString('en-US', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            });

            return (
              <article
                key={proj.id}
                data-testid={`project-card-${proj.id}`}
                className={`rounded-2xl bg-white border p-5 sm:p-6 flex flex-col justify-between gap-5 transition ${
                  isActive
                    ? 'border-emerald-600/60 ring-2 ring-emerald-500/15'
                    : 'border-slate-200/90 hover:border-slate-300'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-display font-bold text-sm shrink-0 tabular-nums">
                        {String(index + 1).padStart(2, '0')}
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-display font-bold text-lg text-slate-900 truncate">
                          {proj.title}
                        </h2>
                        <div className="text-xs font-mono text-slate-500 truncate">
                          videos/{proj.folderName}/
                        </div>
                      </div>
                    </div>

                    {isActive && (
                      <span className="text-xs font-semibold text-emerald-700 shrink-0">
                        Active
                      </span>
                    )}
                  </div>

                  {/* Clean zero-pill metadata line */}
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 tabular-nums">
                    <span>{formatEnglishDuration(proj.duration)} duration</span>
                    <span aria-hidden="true">·</span>
                    <span>{proj.scenes.length} scenes</span>
                    <span aria-hidden="true">·</span>
                    <span>{proj.sfxCues.length} SFX cues</span>
                    <span aria-hidden="true">·</span>
                    <span>Updated: {updatedLabel}</span>
                  </div>

                  <div className="text-xs text-slate-500 truncate">
                    Voiceover: {proj.voiceoverName} · Exports: {proj.recordedOutputs.length}
                  </div>
                </div>

                {/* Action Row */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenProjectInStudio(proj.id)}
                    data-testid={`open-in-studio-${proj.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-medium px-3.5 py-2 text-xs transition cursor-pointer whitespace-nowrap"
                  >
                    <Clapperboard className="w-3.5 h-3.5" />
                    Open in Studio
                  </button>

                  <button
                    type="button"
                    onClick={() => onInspectProjectAssets(proj.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-medium px-3 py-2 text-xs transition cursor-pointer whitespace-nowrap"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    Script &amp; Assets
                  </button>

                  <button
                    type="button"
                    onClick={() => onSyncProjectToDrive(proj)}
                    title={driveConnected ? 'Sync to Google Drive' : 'Connect Google Drive'}
                    className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium px-3 py-2 text-xs transition cursor-pointer whitespace-nowrap"
                  >
                    <CloudUpload className="w-3.5 h-3.5 text-sky-600" />
                    Sync Drive
                  </button>
                </div>
              </article>
            );
          })}

          {/* Dashed card to append a new project anytime */}
          <button
            type="button"
            onClick={onOpenAddVideo}
            className="rounded-2xl border-2 border-dashed border-emerald-600/35 bg-white/70 hover:bg-emerald-50/40 hover:border-emerald-600/60 p-6 flex flex-col items-center justify-center text-center gap-2.5 min-h-[190px] transition cursor-pointer"
          >
            <span className="w-11 h-11 rounded-full bg-emerald-600 text-white flex items-center justify-center">
              <Plus className="w-5 h-5" />
            </span>
            <div className="font-display font-semibold text-base text-slate-900">
              Add Another Video Project
            </div>
            <p className="text-xs text-slate-500 max-w-xs">
              Drop in your voiceover and timestamped script—SFX cues and visual scenes auto-generate from your learned library.
            </p>
          </button>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 p-4 flex items-center gap-3 text-xs text-slate-600">
          <FolderOpen className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>
            Previously created projects, custom folders, and manual timeline edits stay preserved whenever you add a new video.
          </span>
          <Sparkles className="w-4 h-4 text-amber-500 shrink-0 ml-auto hidden sm:block" />
        </div>
      </div>
    </div>
  );
};
