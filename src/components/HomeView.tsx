import React from 'react';
import {
  ArrowRight,
  Clapperboard,
  Cloud,
  FolderKanban,
  HardDrive,
  UserCircle2,
  Wrench,
} from 'lucide-react';
import type { DriveSyncConfig, VideoProject, WorkspaceTab } from '../types/studio';
import { formatEnglishDuration } from '../utils/banglaFormat';

interface HomeViewProps {
  activeProject: VideoProject;
  projectCount: number;
  totalSfxCount: number;
  referenceVideoCount: number;
  driveConnected: boolean;
  driveConfig: DriveSyncConfig;
  onNavigateTab: (tab: WorkspaceTab) => void;
  onOpenIntegrations: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  activeProject,
  projectCount,
  totalSfxCount,
  referenceVideoCount,
  driveConnected,
  driveConfig,
  onNavigateTab,
  onOpenIntegrations,
}) => {
  return (
    <div className="flex-1 overflow-y-auto bg-[#F7F9FB] text-slate-900">
      <div className="max-w-5xl mx-auto px-4 sm:px-8 py-6 sm:py-10 pb-24 lg:pb-12 space-y-8">
        {/* Hero / Studio Overview */}
        <section className="rounded-3xl bg-white border border-slate-200/80 p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="text-xs font-medium text-emerald-700">
                Reel · Motion Studio · Motion &amp; Audio Production
              </div>
              <h1 className="font-display font-bold text-2xl sm:text-4xl text-slate-900 leading-tight [text-wrap:balance]">
                9:16 Motion Graphics, Sound Design &amp; Canvas Rendering Studio
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Voiceover sync, timestamped scripts, custom SFX folders, and 1080×1920
                vertical HTML5 canvas editing—all organized in one reusable workspace.
                Projects auto-save in browser storage and optionally sync to Google Drive.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigateTab('content')}
                  data-testid="home-open-studio-btn"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-5 py-3 text-sm transition cursor-pointer whitespace-nowrap"
                >
                  <Clapperboard className="w-4 h-4" />
                  Open Content Studio
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('projects')}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 font-medium px-4 py-3 text-sm transition cursor-pointer whitespace-nowrap"
                >
                  <FolderKanban className="w-4 h-4 text-slate-600" />
                  View Projects ({projectCount})
                </button>
              </div>
            </div>

            {/* Active Project Snapshot */}
            <div className="lg:w-[300px] shrink-0 rounded-2xl bg-[#F3F6F9] border border-slate-200/80 p-5 space-y-3">
              <div className="text-xs font-semibold text-slate-500">Active Project</div>
              <div className="font-display font-bold text-lg text-slate-900 leading-snug">
                {activeProject.title}
              </div>
              <div className="text-xs text-slate-600 space-y-1 tabular-nums">
                <div>
                  Duration: {formatEnglishDuration(activeProject.duration)} · Scenes:{' '}
                  {activeProject.scenes.length}
                </div>
                <div>
                  SFX Cues: {activeProject.sfxCues.length} · Voice:{' '}
                  <span className="truncate inline-block max-w-[160px] align-bottom">
                    {activeProject.voiceoverName}
                  </span>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs">
                <span className="text-slate-600 flex items-center gap-1.5">
                  <HardDrive className="w-3.5 h-3.5 text-emerald-700" />
                  Local Storage Active
                </span>
                <button
                  type="button"
                  onClick={onOpenIntegrations}
                  className="text-emerald-700 hover:text-emerald-800 font-medium cursor-pointer"
                >
                  {driveConnected ? 'Drive Connected' : 'Drive Setup'}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Quick-Jump Workspace Directory Cards */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-slate-900">
              Workspace Sections
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {totalSfxCount} SFX · {referenceVideoCount} Reference Videos
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => onNavigateTab('projects')}
              className="text-left rounded-2xl bg-white border border-slate-200/80 hover:border-emerald-500/50 p-5 space-y-3 transition cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
                <FolderKanban className="w-5 h-5" />
              </div>
              <div>
                <div className="font-display font-bold text-base text-slate-900">
                  My Projects
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Manage {projectCount} video projects or generate a new motion reel.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('tools')}
              className="text-left rounded-2xl bg-white border border-slate-200/80 hover:border-emerald-500/50 p-5 space-y-3 transition cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Wrench className="w-5 h-5" />
              </div>
              <div>
                <div className="font-display font-bold text-base text-slate-900">
                  Tools &amp; Folders
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Browse Assets, SFX, Videos, create custom folders, and export backups.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('content')}
              className="text-left rounded-2xl bg-white border border-slate-200/80 hover:border-emerald-500/50 p-5 space-y-3 transition cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                <Clapperboard className="w-5 h-5" />
              </div>
              <div>
                <div className="font-display font-bold text-base text-slate-900">
                  Content Rendering
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Full ReelForge 1080×1920 canvas preview, timeline, audio mixer, and 720p60 recording.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('profile')}
              className="text-left rounded-2xl bg-white border border-slate-200/80 hover:border-emerald-500/50 p-5 space-y-3 transition cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                <UserCircle2 className="w-5 h-5" />
              </div>
              <div>
                <div className="font-display font-bold text-base text-slate-900">
                  Profile &amp; Storage
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Editable editor profile, optional Gemini API key, and Cloud Backup &amp; Sync.
                </p>
              </div>
            </button>
          </div>
        </section>

        {/* Cloud & Storage Snapshot */}
        <section className="rounded-2xl bg-white border border-slate-200/80 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <div className="font-display font-semibold text-sm text-slate-900">
                Cloud Sync &amp; Storage Status
              </div>
              <div className="text-xs text-slate-600 mt-0.5">
                {driveConnected
                  ? `Google Drive connected · Folder: ${driveConfig.folderName}`
                  : 'Browser local storage active · Connect Google Drive or export a .json backup anytime.'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenIntegrations}
            className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-800 cursor-pointer whitespace-nowrap"
          >
            {driveConnected ? 'Manage Settings' : 'Connect Drive'}
          </button>
        </section>
      </div>
    </div>
  );
};
