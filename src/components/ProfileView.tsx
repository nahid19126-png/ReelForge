import React, { useState } from 'react';
import {
  Check,
  Database,
  Download,
  Edit3,
  HardDrive,
  Layers,
  ShieldCheck,
  Upload,
  UserCircle2,
} from 'lucide-react';
import type {
  CustomFolder,
  EditorProfileMeta,
  SfxCatalogItem,
  VideoProject,
} from '../types/studio';
import { computeWorkspaceMetrics } from '../utils/banglaFormat';

interface ProfileViewProps {
  profile: EditorProfileMeta;
  onUpdateProfile: (next: EditorProfileMeta) => void;
  projects: VideoProject[];
  catalog: SfxCatalogItem[];
  customFolders: CustomFolder[];
  referenceVideoCount: number;
  onExportBackupJson: () => void;
  onImportBackupJson: (file: File) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  onUpdateProfile,
  projects,
  catalog,
  customFolders,
  referenceVideoCount,
  onExportBackupJson,
  onImportBackupJson,
}) => {
  const [editingProfile, setEditingProfile] = useState(false);
  const [draftShortName, setDraftShortName] = useState(profile.shortName);
  const [draftDisplayName, setDraftDisplayName] = useState(profile.displayName);
  const [draftRoleTitle, setDraftRoleTitle] = useState(profile.roleTitle);
  const [draftBio, setDraftBio] = useState(profile.bio);

  const metrics = computeWorkspaceMetrics(
    projects,
    catalog,
    customFolders,
    referenceVideoCount
  );

  const recordedMb = (metrics.totalRecordedBytes / (1024 * 1024)).toFixed(2);

  const handleOpenEdit = () => {
    setDraftShortName(profile.shortName);
    setDraftDisplayName(profile.displayName);
    setDraftRoleTitle(profile.roleTitle);
    setDraftBio(profile.bio);
    setEditingProfile(true);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      shortName: draftShortName.trim() || profile.shortName,
      displayName: draftDisplayName.trim() || profile.displayName,
      roleTitle: draftRoleTitle.trim() || profile.roleTitle,
      bio: draftBio.trim() || profile.bio,
    });
    setEditingProfile(false);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#F7F9FB] text-slate-900">
      <div className="max-w-5xl mx-auto px-4 sm:px-8 py-6 sm:py-10 pb-24 lg:pb-12 space-y-6">
        {/* 1. Editor Identity Header (Editable for any visitor) */}
        <section className="rounded-3xl bg-white border border-slate-200/80 p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-start gap-5">
            <div className="w-20 h-20 rounded-2xl bg-emerald-600/10 border border-emerald-600/20 text-emerald-700 flex items-center justify-center shrink-0">
              <UserCircle2 className="w-11 h-11" />
            </div>

            <div className="flex-1 min-w-0 space-y-2">
              {editingProfile ? (
                <form onSubmit={handleSaveProfile} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Name
                      </label>
                      <input
                        type="text"
                        value={draftShortName}
                        onChange={(e) => setDraftShortName(e.target.value)}
                        data-testid="profile-input-shortname"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
                        placeholder="e.g., Nahid"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        value={draftDisplayName}
                        onChange={(e) => setDraftDisplayName(e.target.value)}
                        data-testid="profile-input-fullname"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
                        placeholder="e.g., Mohammad Nahid Mia"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Role
                      </label>
                      <input
                        type="text"
                        value={draftRoleTitle}
                        onChange={(e) => setDraftRoleTitle(e.target.value)}
                        data-testid="profile-input-role"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
                        placeholder="e.g., Video Editor"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Bio &amp; Production Focus
                    </label>
                    <textarea
                      value={draftBio}
                      onChange={(e) => setDraftBio(e.target.value)}
                      data-testid="profile-input-bio"
                      rows={3}
                      className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-800 outline-none focus:border-emerald-600"
                    />
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="submit"
                      data-testid="save-profile-btn"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Save Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingProfile(false)}
                      className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <h1
                          data-testid="profile-fullname-heading"
                          className="font-display font-bold text-2xl sm:text-3xl text-slate-900"
                        >
                          {profile.displayName}
                        </h1>
                        <span className="text-sm font-medium text-slate-500">
                          ({profile.shortName})
                        </span>
                      </div>

                      <div className="text-sm font-semibold text-emerald-700 mt-1">
                        Role: {profile.roleTitle}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleOpenEdit}
                      data-testid="edit-profile-btn"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-800 shrink-0 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-emerald-700" />
                      Edit Profile
                    </button>
                  </div>

                  <p className="text-sm text-slate-600 leading-relaxed max-w-2xl pt-1">
                    {profile.bio}
                  </p>
                </>
              )}
            </div>
          </div>
        </section>

        {/* 2. Local Backup & Studio Architecture */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Local Backup Card */}
          <section
            data-testid="profile-backup-sync-card"
            className="rounded-2xl bg-white border border-slate-200/80 p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <HardDrive className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-lg text-slate-900">
                    Local Backup &amp; Storage
                  </h2>
                  <p className="text-xs text-slate-500">
                    Browser IndexedDB + localStorage auto-save active
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold text-emerald-700 shrink-0">
                Active
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Download a full studio snapshot (.json) including all video projects, custom folders, SFX mappings, and profile edits, or restore a saved backup file anytime.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={onExportBackupJson}
                data-testid="profile-export-backup-btn"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-800 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-emerald-700" />
                Export Backup (.json)
              </button>

              <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-800 cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-indigo-600" />
                Import Backup (.json)
                <input
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onImportBackupJson(f);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          </section>

          {/* Website & Studio Structure */}
          <section className="rounded-2xl bg-white border border-slate-200/80 p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
                <Layers className="w-5 h-5" />
              </div>
              <h2 className="font-display font-bold text-lg text-slate-900">
                Studio Architecture
              </h2>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              Reel · Motion Studio is a reusable 9:16 vertical motion-graphics and audio production workspace. Add new voiceovers and timestamped scripts anytime—rule-based SFX placements and canvas rendering scale automatically.
            </p>

            <div className="border-t border-slate-100 pt-3 space-y-2 text-xs text-slate-600">
              <div className="flex justify-between gap-2">
                <span className="font-medium text-slate-800">Workspace Views</span>
                <span>Home · My Projects · Tools · Content · Profile</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-medium text-slate-800">Canvas &amp; Export</span>
                <span className="tabular-nums">1080×1920 Preview · 720p 60fps Recording</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-medium text-slate-800">Active Library</span>
                <span className="tabular-nums">
                  {metrics.projectCount} Projects · {metrics.totalSfxCatalog} SFX ·{' '}
                  {referenceVideoCount} References
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* 3. Browser Persistence & Local Security Architecture */}
        <section className="rounded-2xl bg-white border border-slate-200/80 p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg text-slate-900">
                Data Storage &amp; Browser Persistence
              </h2>
              <p className="text-xs text-slate-500">
                Self-contained storage for your voiceovers, scripts, SFX libraries, and rendered reels
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="rounded-xl bg-[#F7F9FB] border border-slate-200/80 p-4 space-y-1.5">
              <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-emerald-700" />
                Browser IndexedDB &amp; localStorage
              </div>
              <p className="text-slate-600 leading-relaxed">
                Projects, scripts, timeline cues, custom folders, profile settings, and uploaded audio/media stay saved locally in your browser across reloads. Recorded Cache: {recordedMb} MB.
              </p>
            </div>

            <div className="rounded-xl bg-[#F7F9FB] border border-slate-200/80 p-4 space-y-1.5">
              <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5 text-indigo-600" />
                Portable JSON &amp; Standalone HTML Export
              </div>
              <p className="text-slate-600 leading-relaxed">
                Everything runs locally inside your browser. Export full studio snapshots (.json) or standalone single-file HTML5 stage players anytime.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
