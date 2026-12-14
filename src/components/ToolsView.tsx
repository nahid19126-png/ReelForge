import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  Cloud,
  CloudUpload,
  Download,
  FileAudio,
  FileCode2,
  FileJson,
  Film,
  Folder,
  FolderPlus,
  HardDriveUpload,
  Music2,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import {
  REFERENCE_HTML_FILENAME,
  REFERENCE_VIDEOS,
} from '../data/learnedReference';
import type {
  CustomFolder,
  DriveSyncConfig,
  FolderColorTone,
  ReferenceVideoAsset,
  SfxCatalogItem,
  VideoProject,
} from '../types/studio';
import { validateCustomFolderNameEn } from '../utils/banglaFormat';
import {
  downloadDriveFileBlob,
  listDriveAudioFiles,
  type DriveAudioFileItem,
} from '../utils/googleDriveSync';
import { AddFolderDashedCard, FolderTileCard } from './FolderTileCard';

type OpenFolderId = null | 'assets' | 'sfx' | 'videos' | string;

interface ToolsViewProps {
  projects: VideoProject[];
  catalog: SfxCatalogItem[];
  readySfxCount: number;
  customFolders: CustomFolder[];
  driveToken: string | null;
  driveConfig: DriveSyncConfig;
  onCreateFolder: (name: string, colorTone: FolderColorTone) => void;
  onDeleteCustomFolder: (folderId: string) => void;
  onToggleSfxInCustomFolder: (folderId: string, sfxKey: string) => void;
  onPreviewSfx: (sfxKey: string, volume?: number) => void;
  onUploadLocalSfx: (files: FileList) => Promise<void>;
  onImportDriveSfxBlob: (filename: string, blob: Blob) => Promise<void>;
  onOpenReferenceHtml: () => void;
  onOpenReferenceCatalog: () => void;
  onOpenReferenceVideo: (video: ReferenceVideoAsset) => void;
  onOpenDriveSettings: () => void;
  onGoogleSignIn: () => Promise<void>;
  onSyncNowToDrive: () => void;
  onExportBackupJson: () => void;
  onImportBackupJson: (file: File) => void;
  onNotify: (msg: string) => void;
}

const COLOR_OPTIONS: Array<{ id: FolderColorTone; label: string; swatch: string }> = [
  { id: 'mint', label: 'Mint', swatch: 'bg-[#C2E6D2]' },
  { id: 'sky', label: 'Sky', swatch: 'bg-[#B6DFFF]' },
  { id: 'lavender', label: 'Lavender', swatch: 'bg-[#DEC3FA]' },
  { id: 'periwinkle', label: 'Periwinkle', swatch: 'bg-[#C2D0FF]' },
  { id: 'amber', label: 'Amber', swatch: 'bg-[#F7D783]' },
];

export const ToolsView: React.FC<ToolsViewProps> = ({
  projects,
  catalog,
  readySfxCount,
  customFolders,
  driveToken,
  driveConfig,
  onCreateFolder,
  onDeleteCustomFolder,
  onToggleSfxInCustomFolder,
  onPreviewSfx,
  onUploadLocalSfx,
  onImportDriveSfxBlob,
  onOpenReferenceHtml,
  onOpenReferenceCatalog,
  onOpenReferenceVideo,
  onOpenDriveSettings,
  onGoogleSignIn,
  onSyncNowToDrive,
  onExportBackupJson,
  onImportBackupJson,
  onNotify,
}) => {
  const [openFolder, setOpenFolder] = useState<OpenFolderId>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sfxCategoryFilter, setSfxCategoryFilter] = useState<string>('all');

  // Create folder dialog state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderTone, setNewFolderTone] = useState<FolderColorTone>('amber');
  const [folderError, setFolderError] = useState<string | null>(null);

  // Add SFX modal state (Cloud Drive sync + Local upload fallback)
  const [addSfxModalOpen, setAddSfxModalOpen] = useState(false);
  const [loadingDriveSfx, setLoadingDriveSfx] = useState(false);
  const [importingDriveFileId, setImportingDriveFileId] = useState<string | null>(null);
  const [driveAudioFiles, setDriveAudioFiles] = useState<DriveAudioFileItem[]>([]);
  const [driveAudioError, setDriveAudioError] = useState<string | null>(null);

  const localSfxInputRef = useRef<HTMLInputElement | null>(null);

  const assetItems = useMemo(() => {
    const voiceovers = projects.map((p) => ({
      id: `vo-${p.id}`,
      name: p.voiceoverName,
      subtitle: `${p.title} · Voiceover`,
      kind: 'audio' as const,
    }));
    const recordings = projects.flatMap((p) =>
      p.recordedOutputs.map((o) => ({
        id: o.id,
        name: o.filename,
        subtitle: `${p.title} · ${o.width}×${o.height} · ${(o.sizeBytes / (1024 * 1024)).toFixed(2)} MB`,
        kind: 'video' as const,
      }))
    );
    return { voiceovers, recordings };
  }, [projects]);

  const totalAssetsCount =
    assetItems.voiceovers.length + assetItems.recordings.length + 2;

  const activeCustomFolder = useMemo(
    () =>
      openFolder && !['assets', 'sfx', 'videos'].includes(openFolder)
        ? customFolders.find((f) => f.id === openFolder) ?? null
        : null,
    [openFolder, customFolders]
  );

  const filteredSfx = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalog.filter((item) => {
      if (sfxCategoryFilter !== 'all' && item.category !== sfxCategoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        item.key.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [catalog, searchQuery, sfxCategoryFilter]);

  const handleSubmitCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateCustomFolderNameEn(
      newFolderName,
      customFolders.map((f) => f.name)
    );
    if (!res.ok) {
      setFolderError(res.error);
      return;
    }
    onCreateFolder(res.name, newFolderTone);
    setNewFolderName('');
    setFolderError(null);
    setCreateModalOpen(false);
  };

  const handleFetchDriveAudio = async () => {
    if (!driveToken) return;
    setLoadingDriveSfx(true);
    setDriveAudioError(null);
    try {
      const files = await listDriveAudioFiles(driveToken);
      setDriveAudioFiles(files);
      if (files.length === 0) {
        setDriveAudioError(
          'No audio (.mp3/.wav) files found in your Drive app folder. You can upload local files below.'
        );
      }
    } catch (err) {
      setDriveAudioError(
        err instanceof Error ? err.message : 'Could not list SFX files from Google Drive.'
      );
    } finally {
      setLoadingDriveSfx(false);
    }
  };

  const handleOpenAddSfxModal = () => {
    setAddSfxModalOpen(true);
    setDriveAudioError(null);
    if (driveToken) {
      void handleFetchDriveAudio();
    }
  };

  const handleImportSingleDriveSfx = async (item: DriveAudioFileItem) => {
    if (!driveToken) return;
    setImportingDriveFileId(item.id);
    try {
      const blob = await downloadDriveFileBlob(driveToken, item.id, item.name);
      await onImportDriveSfxBlob(item.name, blob);
      onNotify(`Imported "${item.name}" SFX from Cloud Drive.`);
    } catch (err) {
      setDriveAudioError(
        err instanceof Error ? err.message : `Could not download "${item.name}".`
      );
    } finally {
      setImportingDriveFileId(null);
    }
  };

  const currentFolderTitle =
    openFolder === 'assets'
      ? 'Assets'
      : openFolder === 'sfx'
      ? 'SFX'
      : openFolder === 'videos'
      ? 'Videos'
      : activeCustomFolder?.name || 'Tools & Folder Manager';

  return (
    <div className="flex-1 overflow-y-auto bg-[#F7F9FB] text-slate-900">
      <div className="max-w-5xl mx-auto px-4 sm:px-8 py-6 sm:py-10 pb-24 lg:pb-12 space-y-6">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {openFolder && (
              <button
                type="button"
                onClick={() => {
                  setOpenFolder(null);
                  setSearchQuery('');
                }}
                data-testid="tools-back-btn"
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2 text-xs font-semibold text-emerald-700 cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
                Back
              </button>
            )}
            <div className="min-w-0">
              <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 truncate">
                {currentFolderTitle}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                {openFolder
                  ? 'Inspect folder files or add new sound effects and project assets'
                  : 'Manage Assets, SFX, Videos, custom folders, and full studio backups'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {openFolder === 'sfx' ? (
              <button
                type="button"
                onClick={handleOpenAddSfxModal}
                data-testid="tools-add-sfx-btn"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 py-2.5 text-xs sm:text-sm shadow-sm transition cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Add SFX
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setFolderError(null);
                  setCreateModalOpen(true);
                }}
                data-testid="tools-create-folder-btn"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 py-2.5 text-xs sm:text-sm shadow-sm transition cursor-pointer whitespace-nowrap"
              >
                <FolderPlus className="w-4 h-4" />
                Create Folder
              </button>
            )}
          </div>
        </div>

        {/* Cloud Drive Status Strip */}
        <div className="rounded-2xl bg-white border border-slate-200/80 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-slate-700">
            <Cloud
              className={`w-4 h-4 shrink-0 ${
                driveToken ? 'text-emerald-600' : 'text-sky-600'
              }`}
            />
            <span>
              {driveToken
                ? `Cloud Drive Sync Active · Folder: ${driveConfig.folderName}`
                : 'Cloud Drive disconnected — connect Drive or upload local SFX files anytime'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleOpenAddSfxModal}
              data-testid="tools-quick-add-sfx-btn"
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-600/30 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-800 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add SFX
            </button>
            <button
              type="button"
              onClick={onOpenDriveSettings}
              className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap"
            >
              {driveToken ? 'Drive Settings' : 'Connect Drive'}
            </button>
          </div>
        </div>

        {/* Root Folder Grid View */}
        {openFolder === null && (
          <div className="space-y-6">
            <div
              data-testid="tools-folder-grid"
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5"
            >
              {/* Dashed + Create Folder Card */}
              <AddFolderDashedCard
                title="Create Folder"
                hint="Tap to create a custom SFX folder"
                testId="tools-dashed-create-folder"
                onClick={() => {
                  setFolderError(null);
                  setCreateModalOpen(true);
                }}
              />

              {/* Assets Folder */}
              <FolderTileCard
                title="Assets"
                subtitle="Voiceovers, HTML & Exports"
                fileCount={totalAssetsCount}
                tone="mint"
                icon={<Sparkles className="w-5 h-5" />}
                testId="folder-card-assets"
                onClick={() => setOpenFolder('assets')}
              />

              {/* SFX Folder with quick + Add SFX button */}
              <FolderTileCard
                title="SFX"
                subtitle={`${readySfxCount} ready sounds`}
                fileCount={catalog.length}
                tone="lavender"
                icon={<Music2 className="w-5 h-5" />}
                testId="folder-card-sfx"
                onClick={() => setOpenFolder('sfx')}
                actionButton={
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenAddSfxModal();
                    }}
                    aria-label="Add new SFX"
                    data-testid="folder-sfx-plus-btn"
                    className="w-9 h-9 rounded-full bg-white/95 hover:bg-emerald-600 text-emerald-700 hover:text-white shadow-sm flex items-center justify-center transition cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                }
              />

              {/* Videos Folder */}
              <FolderTileCard
                title="Videos"
                subtitle="Reference Reel Clips"
                fileCount={REFERENCE_VIDEOS.length}
                tone="sky"
                icon={<Video className="w-5 h-5" />}
                testId="folder-card-videos"
                onClick={() => setOpenFolder('videos')}
              />

              {/* User-Created Custom Folders */}
              {customFolders.map((folder) => (
                <FolderTileCard
                  key={folder.id}
                  title={folder.name}
                  subtitle="Custom Folder"
                  fileCount={folder.sfxKeys.length}
                  tone={folder.colorTone}
                  icon={<Folder className="w-5 h-5" />}
                  testId={`folder-card-custom-${folder.id}`}
                  onClick={() => setOpenFolder(folder.id)}
                />
              ))}
            </div>

            {/* Cloud Backup & Sync Panel */}
            <section
              data-testid="tools-backup-sync-card"
              className="rounded-2xl bg-white border border-slate-200/80 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h2 className="font-display font-bold text-base text-slate-900">
                    Cloud Backup &amp; Sync
                  </h2>
                  <span
                    className={`text-xs font-semibold ${
                      driveToken ? 'text-emerald-700' : 'text-slate-500'
                    }`}
                  >
                    {driveConfig.lastSyncStatus === 'syncing'
                      ? 'Syncing…'
                      : driveToken
                      ? 'Connected'
                      : 'Local Auto-Save Active'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  All projects, custom folders, SFX cues, and profile settings persist automatically in localStorage &amp; IndexedDB. Export or import a full studio backup (.json) or sync to Google Drive anytime.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onExportBackupJson}
                  data-testid="tools-export-backup-btn"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-800 cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-700" />
                  Export Backup (.json)
                </button>

                <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-800 cursor-pointer whitespace-nowrap">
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

                <button
                  type="button"
                  onClick={driveToken ? onSyncNowToDrive : onOpenDriveSettings}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                >
                  <CloudUpload className="w-3.5 h-3.5 text-sky-400" />
                  {driveToken ? 'Google Drive Sync' : 'Connect Drive'}
                </button>
              </div>
            </section>
          </div>
        )}

        {/* Drilldown: Assets Folder */}
        {openFolder === 'assets' && (
          <div className="space-y-4" data-testid="folder-detail-assets">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onOpenReferenceHtml}
                className="flex items-center gap-3.5 rounded-2xl bg-white border border-slate-200 hover:border-emerald-500/50 p-4 text-left transition cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
                  <FileCode2 className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-sm text-slate-900 truncate">
                    {REFERENCE_HTML_FILENAME}
                  </div>
                  <div className="text-xs text-slate-500">
                    Reference HTML &amp; canvas source bundle
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={onOpenReferenceCatalog}
                className="flex items-center gap-3.5 rounded-2xl bg-white border border-slate-200 hover:border-emerald-500/50 p-4 text-left transition cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <FileJson className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-sm text-slate-900 truncate">
                    learned-sfx-catalog.json
                  </div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    {catalog.length} cataloged SFX items
                  </div>
                </div>
              </button>

              {assetItems.voiceovers.map((vo) => (
                <div
                  key={vo.id}
                  className="flex items-center gap-3.5 rounded-2xl bg-white border border-slate-200 p-4"
                >
                  <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                    <FileAudio className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-sm text-slate-900 truncate">
                      {vo.name}
                    </div>
                    <div className="text-xs text-slate-500 truncate">{vo.subtitle}</div>
                  </div>
                </div>
              ))}

              {assetItems.recordings.map((rec) => (
                <div
                  key={rec.id}
                  className="flex items-center gap-3.5 rounded-2xl bg-white border border-slate-200 p-4"
                >
                  <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
                    <Video className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-sm text-slate-900 truncate">
                      {rec.name}
                    </div>
                    <div className="text-xs text-slate-500 truncate">{rec.subtitle}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Drilldown: SFX Folder */}
        {openFolder === 'sfx' && (
          <div className="space-y-4" data-testid="folder-detail-sfx">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search SFX by name or category…"
                  className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-200/70">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'transition', label: 'Whoosh' },
                  { id: 'pop', label: 'Pop' },
                  { id: 'click', label: 'Click' },
                  { id: 'riser', label: 'Riser' },
                  { id: 'accent', label: 'Accent' },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSfxCategoryFilter(cat.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                      sfxCategoryFilter === cat.id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredSfx.map((item) => (
                <div
                  key={item.key}
                  className="rounded-2xl bg-white border border-slate-200/90 p-4 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-slate-900 truncate">
                      {item.label}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 truncate mt-0.5">
                      {item.key}
                    </div>
                    <div className="text-xs text-slate-600 mt-1 line-clamp-2">
                      {item.description}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPreviewSfx(item.key, item.defaultVolume)}
                    aria-label={`Preview ${item.label}`}
                    className="w-10 h-10 rounded-xl bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white flex items-center justify-center shrink-0 transition cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Drilldown: Videos Folder */}
        {openFolder === 'videos' && (
          <div
            className="grid grid-cols-1 sm:grid-cols-2 gap-4"
            data-testid="folder-detail-videos"
          >
            {REFERENCE_VIDEOS.map((vid) => (
              <button
                key={vid.id}
                type="button"
                onClick={() => onOpenReferenceVideo(vid)}
                className="text-left rounded-2xl bg-white border border-slate-200/90 hover:border-sky-500/60 p-4 flex items-start gap-3.5 transition cursor-pointer"
              >
                <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
                  <Film className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-display font-bold text-sm text-slate-900 truncate">
                    {vid.title}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 truncate mt-0.5">
                    {vid.filename}
                  </div>
                  <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">
                    {vid.pacingSummary}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Drilldown: Custom Folder */}
        {activeCustomFolder && (
          <div className="space-y-4" data-testid="folder-detail-custom">
            <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm text-slate-700">
                SFX items in this folder:{' '}
                <strong className="tabular-nums">{activeCustomFolder.sfxKeys.length}</strong>
              </div>
              <button
                type="button"
                onClick={() => {
                  onDeleteCustomFolder(activeCustomFolder.id);
                  setOpenFolder(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 text-xs font-semibold text-rose-700 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Folder
              </button>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
              <div className="font-semibold text-sm text-slate-900">
                Select SFX from catalog to include in this folder
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[380px] overflow-y-auto pr-1">
                {catalog.map((item) => {
                  const selected = activeCustomFolder.sfxKeys.includes(item.key);
                  return (
                    <div
                      key={item.key}
                      className={`rounded-xl border p-3 flex items-center justify-between gap-2 ${
                        selected
                          ? 'border-emerald-500 bg-emerald-50/70'
                          : 'border-slate-200 bg-slate-50/50'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          onToggleSfxInCustomFolder(activeCustomFolder.id, item.key)
                        }
                        className="text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {item.label}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 truncate">
                          {selected ? 'Included' : 'Tap to add'}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onPreviewSfx(item.key, item.defaultVolume)}
                        aria-label={`Preview ${item.label}`}
                        className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:text-emerald-700 cursor-pointer shrink-0"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Create Custom Folder Modal */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <form
            onSubmit={handleSubmitCreateFolder}
            className="w-full max-w-md rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg text-slate-900">
                Create Custom Folder
              </h2>
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                aria-label="Close modal"
                className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label
                htmlFor="custom-folder-name"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Folder Name
              </label>
              <input
                id="custom-folder-name"
                type="text"
                value={newFolderName}
                onChange={(e) => {
                  setNewFolderName(e.target.value);
                  setFolderError(null);
                }}
                placeholder="e.g., Neon Transitions"
                autoFocus
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600"
              />
              {folderError && (
                <p className="text-xs text-rose-600 mt-1.5">{folderError}</p>
              )}
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-700 mb-2">
                Choose Folder Color
              </div>
              <div className="flex flex-wrap gap-2">
                {COLOR_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setNewFolderTone(opt.id)}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                      newFolderTone === opt.id
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    <span className={`w-3.5 h-3.5 rounded-full ${opt.swatch}`} />
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                data-testid="confirm-create-folder-btn"
                className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Create Folder
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add SFX Modal (Cloud Drive Sync + Local Upload Fallback) */}
      {addSfxModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-lg text-slate-900">
                  Add New SFX
                </h2>
                <p className="text-xs text-slate-500">
                  Import directly from Cloud Drive or upload audio files from your device
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddSfxModalOpen(false)}
                aria-label="Close modal"
                className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Section 1: Cloud Drive Sync */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Cloud className="w-4 h-4 text-sky-600" />
                  SFX from Cloud Drive
                </div>
                {driveToken && (
                  <button
                    type="button"
                    onClick={handleFetchDriveAudio}
                    disabled={loadingDriveSfx}
                    className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                  >
                    {loadingDriveSfx ? 'Loading…' : 'Refresh'}
                  </button>
                )}
              </div>

              {!driveToken ? (
                <div className="space-y-2.5">
                  <p className="text-xs text-slate-600">
                    Sign in with Google to browse and import audio files stored in your Google Drive.
                  </p>
                  <button
                    type="button"
                    onClick={async () => {
                      await onGoogleSignIn();
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    <Cloud className="w-3.5 h-3.5" />
                    Connect Google Drive
                  </button>
                </div>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {driveAudioError && (
                    <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                      {driveAudioError}
                    </div>
                  )}
                  {driveAudioFiles.map((file) => (
                    <div
                      key={file.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-white border border-slate-200 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {file.name}
                        </div>
                        <div className="text-[11px] text-slate-500">{file.mimeType}</div>
                      </div>
                      <button
                        type="button"
                        disabled={importingDriveFileId === file.id}
                        onClick={() => handleImportSingleDriveSfx(file)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer shrink-0 disabled:opacity-60"
                      >
                        <Download className="w-3 h-3" />
                        {importingDriveFileId === file.id ? 'Importing…' : 'Import'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Section 2: Offline / Local File Fallback */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-slate-900">
                  Offline / Device File Upload
                </div>
                <div className="text-xs text-slate-500">
                  MP3, WAV, or OGG files are saved directly to your IndexedDB library
                </div>
              </div>

              <input
                ref={localSfxInputRef}
                type="file"
                accept="audio/*"
                multiple
                className="hidden"
                onChange={async (e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    await onUploadLocalSfx(e.target.files);
                    e.target.value = '';
                    setAddSfxModalOpen(false);
                  }
                }}
              />
              <button
                type="button"
                onClick={() => localSfxInputRef.current?.click()}
                data-testid="tools-local-sfx-upload-btn"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-800 cursor-pointer whitespace-nowrap"
              >
                <HardDriveUpload className="w-4 h-4 text-emerald-700" />
                Choose Audio Files
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
