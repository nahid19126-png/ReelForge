import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Cloud,
  Cpu,
  Disc,
  FolderTree,
  Plus,
  Sparkles,
  Square,
} from 'lucide-react';
import { AddVideoModal } from './components/AddVideoModal';
import { AudioMixerBar } from './components/AudioMixerBar';
import { FileManagerSidebar } from './components/FileManagerSidebar';
import { HomeView } from './components/HomeView';
import { IntegrationsModal } from './components/IntegrationsModal';
import { ProfileView } from './components/ProfileView';
import { ProjectsView } from './components/ProjectsView';
import { ReferenceViewerModal } from './components/ReferenceViewerModal';
import { SfxPlacementPad } from './components/SfxPlacementPad';
import { StagePlayer } from './components/StagePlayer';
import { ToolsView } from './components/ToolsView';
import { WorkspaceNav } from './components/WorkspaceNav';
import {
  createInitialLucidDreamProject,
  createInitialTawbaProject,
  LEARNED_SFX_CATALOG,
  loadReferenceHtmlBundle,
  REFERENCE_VIDEOS,
  TAWBA_VOICEOVER_FILENAME,
  TAWBA_VOICEOVER_URL,
} from './data/learnedReference';
import { generateVideoPlanStandalone } from './utils/aiVideoGenerator';
import { generateSingleHtmlExport } from './utils/htmlExporter';
import { StudioAudioEngine } from './engine/audioEngine';
import { renderStageFrame, STAGE_H, STAGE_W } from './engine/canvasRenderer';
import {
  start720p60Recording,
  type ActiveRecordingSession,
} from './engine/videoRecorder';
import type {
  AntigravityConfig,
  AudioMixState,
  BgMode,
  CustomFolder,
  DriveSyncConfig,
  EditorProfileMeta,
  FolderColorTone,
  RecordedOutput,
  ReferenceVideoAsset,
  SfxCatalogItem,
  SfxCue,
  VideoProject,
  WorkspaceTab,
} from './types/studio';
import {
  clearCachedDriveToken,
  DriveApiError,
  ensureDriveFolder,
  initGoogleAuth,
  listDriveAppFolders,
  signInWithGoogleDrive,
  signOutGoogleDrive,
  syncProjectFolderToDrive,
  testAntigravityEndpoint,
  uploadMultipartToDrive,
  type DriveFolderItem,
} from './utils/googleDriveSync';
import {
  loadActiveProjectId,
  loadAntigravityConfig,
  loadBlobAsset,
  loadCustomCatalog,
  loadCustomFolders,
  loadDriveConfig,
  loadProfileMeta,
  loadProjects,
  saveActiveProjectId,
  saveAntigravityConfig,
  saveBlobAsset,
  saveCustomCatalog,
  saveCustomFolders,
  saveDriveConfig,
  saveProfileMeta,
  saveProjects,
} from './utils/indexedDbStorage';
import { parseTimestampedScriptAndMapSfx } from './utils/scriptSfxMapper';
import {
  clamp,
  getSceneIndexAtTime,
  relinkScenesToDuration,
  shiftCueTimestamp,
  slugifyFolderName,
  updateSceneBoundary,
} from './utils/timelineMath';

const DEFAULT_DRIVE_CONFIG: DriveSyncConfig = {
  folderName: 'ReelForge Studio Projects',
  folderId: '',
  clientIdOptional: '',
  autoSaveProjectJson: true,
  autoSaveRecordedVideo: true,
  lastSyncedAt: null,
  lastSyncStatus: 'idle',
  lastSyncError: null,
};

const DEFAULT_AG_CONFIG: AntigravityConfig = {
  enabled: false,
  endpointUrl: '',
  workspaceId: 'reelforge-studio',
  apiToken: '',
  status: 'disconnected',
  lastCheckedAt: null,
  lastMessage: null,
};

const DEFAULT_PROFILE_META: EditorProfileMeta = {
  displayName: 'Mohammad Nahid Mia',
  shortName: 'Nahid',
  roleTitle: 'Video Editor',
  bio: 'Motion graphics, 9:16 vertical reels, sound design, and timeline audio-visual production.',
};

function getInitialWorkspaceTab(): WorkspaceTab {
  if (typeof window === 'undefined') return 'home';
  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1' || params.get('view') === 'content') {
    return 'content';
  }
  const v = params.get('view');
  if (v === 'projects' || v === 'tools' || v === 'profile' || v === 'home') {
    return v;
  }
  return 'home';
}

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(getInitialWorkspaceTab);
  const [projects, setProjects] = useState<VideoProject[]>(() => [
    createInitialTawbaProject(),
    createInitialLucidDreamProject(),
  ]);
  const [activeProjectId, setActiveProjectId] = useState<string>('video-01-tawba-reel');
  const [customCatalog, setCustomCatalog] = useState<SfxCatalogItem[]>([]);
  const [customFolders, setCustomFolders] = useState<CustomFolder[]>([]);
  const [profileMeta, setProfileMeta] = useState<EditorProfileMeta>(DEFAULT_PROFILE_META);
  const [hydrated, setHydrated] = useState(false);

  // Playback & Stage State
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [bgMode, setBgMode] = useState<BgMode>('scene');
  const [fullscreenStage, setFullscreenStage] = useState(false);
  const [readySfxCount, setReadySfxCount] = useState(0);

  // Audio Mix
  const [mix, setMix] = useState<AudioMixState>({
    masterMuted: false,
    masterVolume: 1,
    voiceMuted: false,
    voiceVolume: 1,
    sfxMuted: false,
    sfxVolume: 0.78,
  });

  // UI Navigation / Modals
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [inspectorTab, setInspectorTab] = useState<'pad' | 'script' | 'outputs'>('pad');
  const [addVideoOpen, setAddVideoOpen] = useState(false);
  const [integrationsOpen, setIntegrationsOpen] = useState(false);
  const [integrationsTab, setIntegrationsTab] = useState<'drive' | 'antigravity'>('drive');
  const [refViewerOpen, setRefViewerOpen] = useState(false);
  const [refViewerTab, setRefViewerTab] = useState<'html' | 'catalog' | 'video'>('catalog');
  const [selectedRefVideo, setSelectedRefVideo] = useState<ReferenceVideoAsset | null>(null);

  // Recording State (720p @ 60fps)
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const recorderRef = useRef<ActiveRecordingSession | null>(null);

  // Google Drive & Antigravity State
  const [driveUser, setDriveUser] = useState<User | null>(null);
  const [driveToken, setDriveToken] = useState<string | null>(null);
  const [driveConfig, setDriveConfig] = useState<DriveSyncConfig>(DEFAULT_DRIVE_CONFIG);
  const [driveFolders, setDriveFolders] = useState<DriveFolderItem[]>([]);
  const [antigravityConfig, setAntigravityConfig] = useState<AntigravityConfig>(DEFAULT_AG_CONFIG);

  // Confirmation Dialog for Drive Write/Sync (mandatory per workspace-integration)
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    detail: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  const [toast, setToast] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<StudioAudioEngine | null>(null);
  const refVoSrcRef = useRef<string | null>(null);

  // Playback mutable refs for glitch-free 60fps RAF loop
  const timeRef = useRef(0);
  const playingRef = useRef(false);
  const speedRef = useRef(1);
  const bgModeRef = useRef<BgMode>('scene');
  const cuePtrRef = useRef(0);
  const isRecordingRef = useRef(false);

  const fullCatalog = useMemo(
    () => [...LEARNED_SFX_CATALOG, ...customCatalog],
    [customCatalog]
  );

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? projects[0],
    [projects, activeProjectId]
  );

  const activeProjectRef = useRef(activeProject);
  activeProjectRef.current = activeProject;
  speedRef.current = speed;
  bgModeRef.current = bgMode;
  isRecordingRef.current = isRecording;

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 4200);
  }, []);

  const resetCuePointer = useCallback((t: number, cues: SfxCue[]) => {
    const idx = cues.findIndex((c) => c.timestamp >= t - 0.005);
    cuePtrRef.current = idx < 0 ? cues.length : idx;
  }, []);

  const updateProject = useCallback(
    (projectId: string, updater: (prev: VideoProject) => VideoProject) => {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId
            ? { ...updater(p), updatedAt: new Date().toISOString() }
            : p
        )
      );
    },
    []
  );

  // 1. Initialize AudioEngine, Load Reference HTML (VO + 17 SFX), and Hydrate IndexedDB
  useEffect(() => {
    const engine = new StudioAudioEngine();
    audioRef.current = engine;

    const unsubscribeAuth = initGoogleAuth(
      (user, token) => {
        setDriveUser(user);
        setDriveToken(token);
      },
      (user) => {
        setDriveUser(user);
        if (!user) setDriveToken(null);
      }
    );

    let alive = true;
    (async () => {
      const [
        savedProjects,
        savedActiveId,
        savedCustomCat,
        savedDrive,
        savedAg,
        savedFolders,
        savedProfile,
        htmlBundle,
      ] = await Promise.all([
        loadProjects(),
        loadActiveProjectId(),
        loadCustomCatalog(),
        loadDriveConfig(),
        loadAntigravityConfig(),
        loadCustomFolders(),
        loadProfileMeta(),
        loadReferenceHtmlBundle(),
      ]);

      if (!alive) return;

      refVoSrcRef.current = htmlBundle.voSrc;
      engine.registerCatalogAliases(LEARNED_SFX_CATALOG);
      await engine.loadSfxFromDataMap(htmlBundle.sfxData);
      setReadySfxCount(engine.getReadySfxCount());

      // Preload URL-backed SFX pack asynchronously while keeping initial UI instant
      void engine.loadSfxFromUrls(LEARNED_SFX_CATALOG, (count) => {
        if (alive) setReadySfxCount(count);
      });

      if (savedCustomCat && savedCustomCat.length > 0) {
        setCustomCatalog(savedCustomCat);
        engine.registerCatalogAliases(savedCustomCat);
        for (const item of savedCustomCat) {
          const blob = await loadBlobAsset(`sfx_${item.key}`);
          if (blob) await engine.loadCustomSfxBlob(item.key, blob);
        }
        setReadySfxCount(engine.getReadySfxCount());
      }

      if (savedProjects && savedProjects.length > 0) {
        const upgradedProjects = savedProjects.map((p) =>
          p.id === 'video-01-tawba-reel' && p.voiceoverSourceType === 'reference-html'
            ? {
                ...p,
                voiceoverName: TAWBA_VOICEOVER_FILENAME,
                voiceoverSourceType: 'url' as const,
                voiceoverUrl: TAWBA_VOICEOVER_URL,
              }
            : p
        );
        if (!upgradedProjects.some((p) => p.id === 'video-02-lucid-dream')) {
          upgradedProjects.push(createInitialLucidDreamProject());
        }
        setProjects(upgradedProjects);
        const targetId =
          savedActiveId && upgradedProjects.some((p) => p.id === savedActiveId)
            ? savedActiveId
            : upgradedProjects[0].id;
        setActiveProjectId(targetId);
      }

      if (savedDrive) setDriveConfig(savedDrive);
      if (savedAg) setAntigravityConfig(savedAg);
      if (savedFolders && savedFolders.length > 0) setCustomFolders(savedFolders);
      if (savedProfile) {
        const isLegacyUntranslatedDefault =
          savedProfile.displayName === 'মোহাম্মদ নাহিদ মিয়া' &&
          savedProfile.shortName === 'নাহিদ' &&
          savedProfile.roleTitle === 'ভিডিও এডিটর';
        setProfileMeta(isLegacyUntranslatedDefault ? DEFAULT_PROFILE_META : savedProfile);
      }

      setHydrated(true);
    })();

    return () => {
      alive = false;
      unsubscribeAuth();
      engine.pause();
    };
  }, []);

  // Persist projects and configs to IndexedDB automatically
  useEffect(() => {
    if (!hydrated) return;
    void saveProjects(projects);
  }, [projects, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    void saveActiveProjectId(activeProjectId);
  }, [activeProjectId, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    void saveDriveConfig(driveConfig);
  }, [driveConfig, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    void saveAntigravityConfig(antigravityConfig);
  }, [antigravityConfig, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    void saveCustomFolders(customFolders);
  }, [customFolders, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    void saveProfileMeta(profileMeta);
  }, [profileMeta, hydrated]);

  // Keep audio engine mix synced
  useEffect(() => {
    audioRef.current?.setMixState(mix);
  }, [mix]);

  // Load active project's voiceover whenever activeProjectId changes or hydration finishes
  useEffect(() => {
    if (!hydrated) return;
    const engine = audioRef.current;
    if (!engine || !activeProject) return;

    playingRef.current = false;
    setPlaying(false);
    timeRef.current = 0;
    setCurrentTime(0);
    resetCuePointer(0, activeProject.sfxCues);

    engine.setCallbacks(
      (detectedDur) => {
        const proj = activeProjectRef.current;
        if (Math.abs(detectedDur - proj.duration) > 0.4) {
          updateProject(proj.id, (p) => ({
            ...p,
            duration: Number(detectedDur.toFixed(2)),
            scenes: relinkScenesToDuration(p.scenes, detectedDur),
          }));
        }
      },
      () => {
        if (isRecordingRef.current && recorderRef.current) {
          setTimeout(() => recorderRef.current?.stop(), 350);
        }
      }
    );

    let cancelled = false;
    (async () => {
      if (activeProject.voiceoverSourceType === 'uploaded-blob') {
        const blob = await loadBlobAsset(`vo_${activeProject.id}`);
        if (!cancelled && blob) {
          engine.setVoiceoverSource(URL.createObjectURL(blob), true);
          return;
        }
      }
      if (activeProject.voiceoverSourceType === 'url' && activeProject.voiceoverUrl) {
        engine.setVoiceoverSource(activeProject.voiceoverUrl, false);
        return;
      }
      if (activeProject.voiceoverSourceType === 'reference-html' && refVoSrcRef.current) {
        engine.setVoiceoverSource(refVoSrcRef.current, false);
      } else {
        engine.setVoiceoverSource(null, false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeProjectId, hydrated, resetCuePointer, updateProject]);

  // Seek helper
  const handleSeek = useCallback(
    (targetTime: number) => {
      const proj = activeProjectRef.current;
      const clamped = clamp(targetTime, 0, Math.max(0.1, proj.duration - 0.01));
      timeRef.current = clamped;
      setCurrentTime(clamped);
      audioRef.current?.seek(clamped);
      resetCuePointer(clamped, proj.sfxCues);
    },
    [resetCuePointer]
  );

  const handlePlay = useCallback(async () => {
    const proj = activeProjectRef.current;
    if (timeRef.current >= proj.duration - 0.05) {
      handleSeek(0);
    }
    playingRef.current = true;
    setPlaying(true);
    await audioRef.current?.play(speedRef.current, timeRef.current);
  }, [handleSeek]);

  const handlePause = useCallback(() => {
    playingRef.current = false;
    setPlaying(false);
    audioRef.current?.pause();
  }, []);

  const handleTogglePlay = useCallback(() => {
    if (playingRef.current) handlePause();
    else void handlePlay();
  }, [handlePause, handlePlay]);

  // Render current canvas frame whenever paused state/time/scenes/bgMode/activeTab changes
  useEffect(() => {
    if (activeTab !== 'content') return;
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const targetW = isRecording ? 720 : STAGE_W;
    const targetH = isRecording ? 1280 : STAGE_H;
    if (cv.width !== targetW || cv.height !== targetH) {
      cv.width = targetW;
      cv.height = targetH;
    }
    ctx.setTransform(targetW / STAGE_W, 0, 0, targetH / STAGE_H, 0, 0);
    const renderTime =
      !playing && !isRecording && currentTime === 0
        ? Math.min(1.9, Math.max(0.25, activeProject.duration * 0.08))
        : currentTime;
    renderStageFrame(ctx, activeProject.scenes, renderTime, bgMode);
  }, [activeTab, activeProject, currentTime, bgMode, playing, isRecording]);

  // Master 60fps Animation + Audio Sync Loop (active only during playback or recording)
  useEffect(() => {
    if (!playing && !isRecording) return;

    let rafId = 0;
    let lastTs = performance.now();
    const recStartTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000 || 0);
      lastTs = now;
      const proj = activeProjectRef.current;

      if (playingRef.current) {
        const voTime = audioRef.current?.getSynchronizedTime();
        if (voTime !== null && voTime !== undefined) {
          timeRef.current = voTime;
        } else {
          timeRef.current += dt * speedRef.current;
        }

        const cues = proj.sfxCues;
        while (
          cuePtrRef.current < cues.length &&
          cues[cuePtrRef.current].timestamp <= timeRef.current
        ) {
          const cue = cues[cuePtrRef.current];
          if (timeRef.current - cue.timestamp < 0.35) {
            audioRef.current?.triggerSfx(cue.sfxKey, cue.volume);
          }
          cuePtrRef.current++;
        }

        if (timeRef.current >= proj.duration) {
          timeRef.current = Math.max(0, proj.duration - 0.01);
          playingRef.current = false;
          setPlaying(false);
          audioRef.current?.pause();
          if (isRecordingRef.current && recorderRef.current) {
            setTimeout(() => recorderRef.current?.stop(), 350);
          }
        }
        setCurrentTime(timeRef.current);
      }

      if (isRecordingRef.current) {
        setRecordingSeconds((now - recStartTs) / 1000);
      }

      const cv = canvasRef.current;
      if (cv) {
        const ctx = cv.getContext('2d');
        if (ctx) {
          const targetW = isRecordingRef.current ? 720 : STAGE_W;
          const targetH = isRecordingRef.current ? 1280 : STAGE_H;
          if (cv.width !== targetW || cv.height !== targetH) {
            cv.width = targetW;
            cv.height = targetH;
          }
          ctx.setTransform(targetW / STAGE_W, 0, 0, targetH / STAGE_H, 0, 0);
          renderStageFrame(ctx, proj.scenes, timeRef.current, bgModeRef.current);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing, isRecording]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && fullscreenStage) {
        setFullscreenStage(false);
      }
      if (
        e.code === 'Space' &&
        !/INPUT|TEXTAREA|SELECT|BUTTON/.test((e.target as HTMLElement)?.tagName || '')
      ) {
        e.preventDefault();
        handleTogglePlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullscreenStage, handleTogglePlay]);

  // Google Drive Upload / Sync Helpers (with explicit user confirmation)
  const executeDriveProjectSync = useCallback(
    async (proj: VideoProject) => {
      if (!driveToken) {
        setIntegrationsTab('drive');
        setIntegrationsOpen(true);
        notify('Sign in with Google first to sync to Google Drive.');
        return;
      }
      setDriveConfig((c) => ({ ...c, lastSyncStatus: 'syncing', lastSyncError: null }));
      try {
        let rootId = driveConfig.folderId;
        if (!rootId) {
          const root = await ensureDriveFolder(driveToken, driveConfig.folderName);
          rootId = root.id;
          setDriveConfig((c) => ({ ...c, folderId: root.id, folderName: root.name }));
        }
        const voBlob =
          proj.voiceoverSourceType === 'uploaded-blob'
            ? await loadBlobAsset(`vo_${proj.id}`)
            : null;
        const { uploadedCount } = await syncProjectFolderToDrive(
          driveToken,
          rootId,
          proj,
          voBlob
        );
        setDriveConfig((c) => ({
          ...c,
          lastSyncStatus: 'synced',
          lastSyncedAt: new Date().toISOString(),
        }));
        notify(`Synced ${uploadedCount} files from ${proj.folderName}/ to Google Drive.`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Drive sync failed.';
        if (err instanceof DriveApiError && (err.kind === 'unauthorized' || err.kind === 'insufficient_scope')) {
          clearCachedDriveToken();
          setDriveToken(null);
        }
        setDriveConfig((c) => ({ ...c, lastSyncStatus: 'error', lastSyncError: msg }));
        notify(msg);
      }
    },
    [driveConfig.folderId, driveConfig.folderName, driveToken, notify]
  );

  const executeDriveVideoUpload = useCallback(
    async (proj: VideoProject, output: RecordedOutput) => {
      if (!driveToken) {
        setIntegrationsTab('drive');
        setIntegrationsOpen(true);
        notify('Sign in with Google to save recorded videos to Drive.');
        return;
      }
      const blob = await loadBlobAsset(`rec_${output.id}`);
      if (!blob) {
        notify('Recorded video file not found locally.');
        return;
      }
      setDriveConfig((c) => ({ ...c, lastSyncStatus: 'syncing', lastSyncError: null }));
      try {
        let rootId = driveConfig.folderId;
        if (!rootId) {
          const root = await ensureDriveFolder(driveToken, driveConfig.folderName);
          rootId = root.id;
          setDriveConfig((c) => ({ ...c, folderId: root.id }));
        }
        const projFolder = await ensureDriveFolder(driveToken, proj.folderName, rootId);
        const uploaded = await uploadMultipartToDrive(
          driveToken,
          projFolder.id,
          output.filename,
          blob,
          output.mimeType
        );
        updateProject(proj.id, (p) => ({
          ...p,
          recordedOutputs: p.recordedOutputs.map((o) =>
            o.id === output.id
              ? { ...o, driveFileId: uploaded.id, driveSyncedAt: new Date().toISOString() }
              : o
          ),
        }));
        setDriveConfig((c) => ({
          ...c,
          lastSyncStatus: 'synced',
          lastSyncedAt: new Date().toISOString(),
        }));
        notify(`Saved ${output.filename} to Google Drive.`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Video upload failed.';
        if (err instanceof DriveApiError && (err.kind === 'unauthorized' || err.kind === 'insufficient_scope')) {
          clearCachedDriveToken();
          setDriveToken(null);
        }
        setDriveConfig((c) => ({ ...c, lastSyncStatus: 'error', lastSyncError: msg }));
        notify(msg);
      }
    },
    [driveConfig.folderId, driveConfig.folderName, driveToken, notify, updateProject]
  );

  // 720p @ 60fps Recorder Trigger
  const handleToggleRecording = async () => {
    if (isRecording && recorderRef.current) {
      recorderRef.current.stop();
      return;
    }
    const cv = canvasRef.current;
    const engine = audioRef.current;
    if (!cv || !engine) return;

    await engine.resume();
    handleSeek(0);
    setRecordingSeconds(0);

    const session = start720p60Recording({
      canvas: cv,
      audioTracks: engine.getRecordingAudioTracks(),
      onDataReady: async (blob, mimeType, extension) => {
        setIsRecording(false);
        recorderRef.current = null;
        handlePause();

        const proj = activeProjectRef.current;
        const outputId = `out-${Date.now()}`;
        const filename = `${proj.folderName}_720p60.${extension}`;
        await saveBlobAsset(`rec_${outputId}`, blob);

        const newOutput: RecordedOutput = {
          id: outputId,
          filename,
          mimeType,
          createdAt: new Date().toISOString(),
          duration: proj.duration,
          width: 720,
          height: 1280,
          fps: 60,
          sizeBytes: blob.size,
        };

        updateProject(proj.id, (p) => ({
          ...p,
          recordedOutputs: [newOutput, ...p.recordedOutputs],
        }));
        setInspectorTab('outputs');

        // Instant local download
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);

        notify(`720p 60fps export complete: ${filename}`);

        if (driveToken && driveConfig.autoSaveRecordedVideo) {
          setConfirmDialog({
            title: 'Save Rendered 720p60 Video to Google Drive?',
            detail: `Upload "${filename}" (${(blob.size / (1024 * 1024)).toFixed(2)} MB) to Google Drive folder "${driveConfig.folderName}/${proj.folderName}"?`,
            onConfirm: async () => {
              await executeDriveVideoUpload(proj, newOutput);
            },
          });
        }
      },
      onError: (msg) => {
        setIsRecording(false);
        recorderRef.current = null;
        handlePause();
        notify(msg);
      },
    });

    if (session) {
      recorderRef.current = session;
      setIsRecording(true);
      void handlePlay();
    }
  };

  // Add New Video Handler (standalone Gemini AI + Built-In Rule-Based Engine!)
  const handleCreateNewVideo = async (payload: {
    title: string;
    prompt: string;
    script: string;
    voiceoverFile: File | null;
    detectedDuration?: number;
  }) => {
    const parsed = await generateVideoPlanStandalone({
      title: payload.title,
      prompt: payload.prompt,
      script: payload.script,
      durationOverride: payload.detectedDuration,
      catalog: fullCatalog,
    });

    const newId = `video-${Date.now()}`;
    const folderName = slugifyFolderName(projects.length + 1, payload.title);

    if (payload.voiceoverFile) {
      await saveBlobAsset(`vo_${newId}`, payload.voiceoverFile);
    }

    const newProject: VideoProject = {
      id: newId,
      folderName,
      title: payload.title,
      prompt: payload.prompt,
      rawScript: payload.script + '\n\n--- Auto-Tagged SFX Map ---\n' + parsed.taggedScript,
      stylePreset: parsed.stylePreset,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      duration: parsed.duration,
      voiceoverName: payload.voiceoverFile ? payload.voiceoverFile.name : 'no-voiceover-yet.mp3',
      voiceoverSourceType: payload.voiceoverFile ? 'uploaded-blob' : 'none',
      scenes: parsed.scenes,
      defaultSceneStarts: parsed.scenes.map((s) => s.start),
      sfxCues: parsed.sfxCues,
      recordedOutputs: [],
    };

    setProjects((prev) => [...prev, newProject]);
    setActiveProjectId(newId);
    setInspectorTab('pad');
    setActiveTab('content');
    const engineLabel = parsed.engineMode === 'gemini' ? 'Gemini AI' : 'Rule-Based Engine';
    notify(
      parsed.warning ||
        `Created ${folderName}/ via ${engineLabel} (${parsed.scenes.length} scenes, ${parsed.sfxCues.length} SFX cues).`
    );
  };

  const handleUploadVoiceoverForActive = async (file: File) => {
    const proj = activeProjectRef.current;
    await saveBlobAsset(`vo_${proj.id}`, file);
    updateProject(proj.id, (p) => ({
      ...p,
      voiceoverName: file.name,
      voiceoverSourceType: 'uploaded-blob',
    }));
    audioRef.current?.setVoiceoverSource(URL.createObjectURL(file), true);
    notify(`Loaded voiceover: ${file.name}`);
  };

  const handleUploadCustomSfx = async (files: FileList) => {
    const engine = audioRef.current;
    if (!engine) return;
    const added: SfxCatalogItem[] = [];
    for (const file of Array.from(files)) {
      const key = file.name;
      await saveBlobAsset(`sfx_${key}`, file);
      const ok = await engine.loadCustomSfxBlob(key, file);
      if (ok && !fullCatalog.some((c) => c.key === key)) {
        added.push({
          key,
          label: key.replace(/\.[^.]+$/, ''),
          category: 'accent',
          description: 'User custom uploaded SFX',
          typicalUsage: 'Custom timeline accent',
          defaultVolume: 0.85,
          source: 'custom',
        });
      }
    }
    if (added.length > 0) {
      const next = [...customCatalog, ...added];
      setCustomCatalog(next);
      void saveCustomCatalog(next);
      setReadySfxCount(engine.getReadySfxCount());
      notify(`Added ${added.length} custom SFX file(s) to learned library.`);
    }
  };

  const handleImportDriveSfxBlob = async (filename: string, blob: Blob) => {
    const engine = audioRef.current;
    if (!engine) return;
    await saveBlobAsset(`sfx_${filename}`, blob);
    const ok = await engine.loadCustomSfxBlob(filename, blob);
    if (ok && !fullCatalog.some((c) => c.key === filename)) {
      const next: SfxCatalogItem[] = [
        ...customCatalog,
        {
          key: filename,
          label: filename.replace(/\.[^.]+$/, ''),
          category: 'accent',
          description: 'Imported from Google Cloud Drive',
          typicalUsage: 'Cloud Drive synced SFX cue',
          defaultVolume: 0.85,
          source: 'custom',
        },
      ];
      setCustomCatalog(next);
      void saveCustomCatalog(next);
      setReadySfxCount(engine.getReadySfxCount());
    }
  };

  const handleGoogleSignInAction = async (forceConsent = false) => {
    const { user, accessToken } = await signInWithGoogleDrive(forceConsent);
    setDriveUser(user);
    setDriveToken(accessToken);
    setDriveConfig((c) => ({ ...c, lastSyncStatus: 'idle', lastSyncError: null }));
    try {
      const folders = await listDriveAppFolders(accessToken);
      setDriveFolders(folders);
      notify(`Signed in to Google Drive as ${user.email || 'user'}.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not access Google Drive.';
      if (err instanceof DriveApiError && err.kind === 'insufficient_scope') {
        clearCachedDriveToken();
        setDriveToken(null);
      }
      setDriveConfig((c) => ({ ...c, lastSyncStatus: 'error', lastSyncError: msg }));
      notify(msg);
    }
  };

  const handleSwitchWorkspaceTab = useCallback(
    (tab: WorkspaceTab) => {
      if (tab !== 'content' && playingRef.current && !isRecordingRef.current) {
        handlePause();
      }
      setActiveTab(tab);
    },
    [handlePause]
  );

  const handleCreateCustomFolder = useCallback(
    (name: string, colorTone: FolderColorTone) => {
      const created: CustomFolder = {
        id: `folder-${Date.now()}`,
        name,
        colorTone,
        createdAt: new Date().toISOString(),
        sfxKeys: [],
      };
      setCustomFolders((prev) => [...prev, created]);
      notify(`New folder "${name}" created.`);
    },
    [notify]
  );

  const handleExportBackupJson = useCallback(() => {
    const payload = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        projects,
        customCatalog,
        customFolders,
        profileMeta,
      },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reelforge-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    notify('Exported full studio backup (.json).');
  }, [projects, customCatalog, customFolders, profileMeta, notify]);

  const handleImportBackupJson = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const parsed = JSON.parse(text) as {
          projects?: VideoProject[];
          customCatalog?: SfxCatalogItem[];
          customFolders?: CustomFolder[];
          profileMeta?: EditorProfileMeta;
        };
        if (Array.isArray(parsed.projects) && parsed.projects.length > 0) {
          setProjects(parsed.projects);
          setActiveProjectId(parsed.projects[0].id);
          if (Array.isArray(parsed.customCatalog)) {
            setCustomCatalog(parsed.customCatalog);
            void saveCustomCatalog(parsed.customCatalog);
          }
          if (Array.isArray(parsed.customFolders)) {
            setCustomFolders(parsed.customFolders);
          }
          if (parsed.profileMeta) {
            setProfileMeta(parsed.profileMeta);
          }
          notify(`Restored ${parsed.projects.length} project(s) from backup.`);
        } else {
          notify('No projects found in backup file.');
        }
      } catch {
        notify('Invalid backup JSON file.');
      }
    },
    [notify]
  );

  const handleSyncActiveProjectWithConfirm = useCallback(() => {
    if (!driveToken) {
      setIntegrationsTab('drive');
      setIntegrationsOpen(true);
      notify('Please sign in with Google first.');
      return;
    }
    setConfirmDialog({
      title: `Sync "${activeProject.folderName}" to Google Drive?`,
      detail: `This will create or upload project-state.json, script-timestamps-sfx.txt, and voiceover audio inside "${driveConfig.folderName}/${activeProject.folderName}".`,
      onConfirm: async () => {
        await executeDriveProjectSync(activeProject);
      },
    });
  }, [activeProject, driveConfig.folderName, driveToken, executeDriveProjectSync, notify]);

  const handleExportSingleHtml = useCallback(() => {
    const proj = activeProjectRef.current;
    const html = generateSingleHtmlExport({
      project: proj,
      catalog: fullCatalog,
      originBaseUrl: typeof window !== 'undefined' ? window.location.origin : '',
    });
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${proj.folderName}_player.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    notify(`Exported standalone player: ${proj.folderName}_player.html`);
  }, [fullCatalog, notify]);

  const activeSceneIdx = getSceneIndexAtTime(activeProject.scenes, currentTime);

  return (
    <div
      className={`h-screen w-screen flex flex-col lg:flex-row overflow-hidden ${
        activeTab === 'content'
          ? 'bg-[#0B0E14] text-[#F4F6FA]'
          : 'bg-[#F7F9FB] text-slate-900'
      }`}
    >
      {/* Unified Bottom (Mobile) / Left Rail (Desktop) Workspace Navigation */}
      <WorkspaceNav
        activeTab={activeTab}
        onSelectTab={handleSwitchWorkspaceTab}
        driveConnected={Boolean(driveToken)}
        onOpenDriveSettings={() => {
          setIntegrationsTab('drive');
          setIntegrationsOpen(true);
        }}
        projectCount={projects.length}
      />

      {/* Active Workspace Viewport */}
      <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden pb-16 lg:pb-0">
        {activeTab === 'home' && (
          <HomeView
            activeProject={activeProject}
            projectCount={projects.length}
            totalSfxCount={fullCatalog.length}
            referenceVideoCount={REFERENCE_VIDEOS.length}
            driveConnected={Boolean(driveToken)}
            driveConfig={driveConfig}
            onNavigateTab={handleSwitchWorkspaceTab}
            onOpenIntegrations={() => {
              setIntegrationsTab('drive');
              setIntegrationsOpen(true);
            }}
          />
        )}

        {activeTab === 'projects' && (
          <ProjectsView
            projects={projects}
            activeProjectId={activeProject.id}
            driveConnected={Boolean(driveToken)}
            onOpenProjectInStudio={(projId) => {
              handlePause();
              setActiveProjectId(projId);
              setActiveTab('content');
            }}
            onInspectProjectAssets={(projId) => {
              handlePause();
              setActiveProjectId(projId);
              setInspectorTab('script');
              setActiveTab('content');
            }}
            onOpenAddVideo={() => setAddVideoOpen(true)}
            onSyncProjectToDrive={(proj) => {
              if (!driveToken) {
                setIntegrationsTab('drive');
                setIntegrationsOpen(true);
                return;
              }
              setConfirmDialog({
                title: `Sync "${proj.folderName}" to Google Drive?`,
                detail: `This will create or upload project-state.json, script-timestamps-sfx.txt, and voiceover audio inside "${driveConfig.folderName}/${proj.folderName}".`,
                onConfirm: async () => {
                  await executeDriveProjectSync(proj);
                },
              });
            }}
          />
        )}

        {activeTab === 'tools' && (
          <ToolsView
            projects={projects}
            catalog={fullCatalog}
            readySfxCount={readySfxCount}
            customFolders={customFolders}
            driveToken={driveToken}
            driveConfig={driveConfig}
            onCreateFolder={handleCreateCustomFolder}
            onDeleteCustomFolder={(folderId) => {
              setCustomFolders((prev) => prev.filter((f) => f.id !== folderId));
              notify('Custom folder deleted.');
            }}
            onToggleSfxInCustomFolder={(folderId, sfxKey) => {
              setCustomFolders((prev) =>
                prev.map((f) => {
                  if (f.id !== folderId) return f;
                  const exists = f.sfxKeys.includes(sfxKey);
                  return {
                    ...f,
                    sfxKeys: exists
                      ? f.sfxKeys.filter((k) => k !== sfxKey)
                      : [...f.sfxKeys, sfxKey],
                  };
                })
              );
            }}
            onPreviewSfx={(key, vol) => {
              void audioRef.current?.resume();
              audioRef.current?.triggerSfx(key, vol ?? 0.85);
            }}
            onUploadLocalSfx={handleUploadCustomSfx}
            onImportDriveSfxBlob={handleImportDriveSfxBlob}
            onOpenReferenceHtml={() => {
              setRefViewerTab('html');
              setRefViewerOpen(true);
            }}
            onOpenReferenceCatalog={() => {
              setRefViewerTab('catalog');
              setRefViewerOpen(true);
            }}
            onOpenReferenceVideo={(vid) => {
              setSelectedRefVideo(vid);
              setRefViewerTab('video');
              setRefViewerOpen(true);
            }}
            onOpenDriveSettings={() => {
              setIntegrationsTab('drive');
              setIntegrationsOpen(true);
            }}
            onGoogleSignIn={() => handleGoogleSignInAction(false)}
            onSyncNowToDrive={handleSyncActiveProjectWithConfirm}
            onExportBackupJson={handleExportBackupJson}
            onImportBackupJson={handleImportBackupJson}
            onNotify={notify}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            profile={profileMeta}
            onUpdateProfile={(next) => {
              setProfileMeta(next);
              notify('Profile saved.');
            }}
            projects={projects}
            catalog={fullCatalog}
            customFolders={customFolders}
            referenceVideoCount={REFERENCE_VIDEOS.length}
            driveUser={driveUser}
            driveToken={driveToken}
            driveConfig={driveConfig}
            antigravityConfig={antigravityConfig}
            onOpenIntegrations={(tab) => {
              setIntegrationsTab(tab);
              setIntegrationsOpen(true);
            }}
            onSyncNowToDrive={handleSyncActiveProjectWithConfirm}
            onExportBackupJson={handleExportBackupJson}
            onImportBackupJson={handleImportBackupJson}
            onNotify={notify}
          />
        )}

        {/* Content Rendering Page: Existing ReelForge Studio Unchanged */}
        {activeTab === 'content' && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-[#0B0E14] text-[#F4F6FA]">
            {/* Top Studio Header Bar */}
            <header className="h-12 shrink-0 border-b border-[#22293A] bg-[#10141D] px-3 sm:px-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(true)}
                  aria-label="Open Project Explorer"
                  className="lg:hidden p-1.5 rounded border border-[#283146] bg-[#181D29] text-slate-300 cursor-pointer"
                >
                  <FolderTree className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="w-6 h-6 rounded-md bg-indigo-600 flex items-center justify-center font-display font-bold text-xs text-white">
                    RF
                  </div>
                  <span className="font-display font-bold text-sm tracking-tight text-white hidden sm:inline">
                    ReelForge Studio
                  </span>
                  <span className="font-display font-bold text-sm tracking-tight text-white sm:hidden">
                    ReelForge
                  </span>
                </div>

                <span className="hidden sm:inline text-slate-600">/</span>
                <span
                  data-testid="active-folder-breadcrumb"
                  className="hidden md:inline font-mono text-xs text-slate-300 truncate"
                >
                  videos/{activeProject.folderName}
                </span>
              </div>

              <nav className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setRefViewerTab('catalog');
                    setRefViewerOpen(true);
                  }}
                  data-testid="open-reference-btn"
                  className="hidden md:inline-flex items-center gap-1.5 rounded-md border border-[#283146] bg-[#161B26] hover:bg-[#1E2536] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  Reference ({fullCatalog.length} SFX)
                </button>

                <button
                  type="button"
                  onClick={() => setAddVideoOpen(true)}
                  data-testid="top-add-video-btn"
                  className="inline-flex items-center gap-1 rounded-md border border-[#283146] bg-[#161B26] hover:bg-[#1E2536] px-2 sm:px-2.5 py-1.5 text-xs font-medium text-slate-200 transition whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-indigo-400" />
                  <span className="hidden sm:inline">Add New Video</span>
                  <span className="sm:hidden">New</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIntegrationsTab('drive');
                    setIntegrationsOpen(true);
                  }}
                  data-testid="open-integrations-btn"
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#283146] bg-[#161B26] hover:bg-[#1E2536] px-2 sm:px-2.5 py-1.5 text-xs font-medium text-slate-200 transition whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Cloud
                    className={`w-3.5 h-3.5 ${
                      driveToken ? 'text-emerald-400' : 'text-sky-400'
                    }`}
                  />
                  <span className="hidden sm:inline">
                    {driveToken ? 'Drive Connected' : 'Drive & Antigravity'}
                  </span>
                  <Cpu
                    className={`w-3 h-3 hidden lg:inline ${
                      antigravityConfig.status === 'connected'
                        ? 'text-emerald-400'
                        : 'text-slate-500'
                    }`}
                  />
                </button>

                <button
                  type="button"
                  onClick={handleToggleRecording}
                  data-testid="record-720p-btn"
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-white transition whitespace-nowrap shrink-0 cursor-pointer ${
                    isRecording
                      ? 'bg-rose-600 hover:bg-rose-500'
                      : 'bg-indigo-600 hover:bg-indigo-500'
                  }`}
                >
                  {isRecording ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" />
                      Stop Rec
                    </>
                  ) : (
                    <>
                      <Disc className="w-3.5 h-3.5 text-rose-300" />
                      <span className="hidden sm:inline">Record 720p60</span>
                      <span className="sm:hidden">Rec 720p</span>
                    </>
                  )}
                </button>
              </nav>
            </header>

            {/* Main 3-Pane Studio Workspace */}
            <main className="flex-1 min-h-0 flex flex-col xl:flex-row overflow-y-auto xl:overflow-hidden">
              <FileManagerSidebar
                projects={projects}
                activeProjectId={activeProject.id}
                catalog={fullCatalog}
                mobileOpen={mobileSidebarOpen}
                onCloseMobile={() => setMobileSidebarOpen(false)}
                onSelectProject={(id) => {
                  handlePause();
                  setActiveProjectId(id);
                }}
                onOpenAddVideo={() => setAddVideoOpen(true)}
                onOpenReferenceHtml={() => {
                  setRefViewerTab('html');
                  setRefViewerOpen(true);
                }}
                onOpenReferenceCatalog={() => {
                  setRefViewerTab('catalog');
                  setRefViewerOpen(true);
                }}
                onOpenReferenceVideo={(vid) => {
                  setSelectedRefVideo(vid);
                  setRefViewerTab('video');
                  setRefViewerOpen(true);
                }}
                onFocusInspectorTab={(tab) => setInspectorTab(tab)}
              />

              {/* Center: 9:16 Stage + Synchronized Transport + 3-Track Audio Mixer */}
              <div className="shrink-0 xl:shrink xl:flex-1 min-w-0 xl:min-h-0 flex flex-col">
                <StagePlayer
                  canvasRef={canvasRef}
                  scenes={activeProject.scenes}
                  activeSceneIdx={activeSceneIdx}
                  currentTime={currentTime}
                  totalDuration={activeProject.duration}
                  playing={playing}
                  speed={speed}
                  bgMode={bgMode}
                  isRecording={isRecording}
                  recordingSeconds={recordingSeconds}
                  fullscreenStage={fullscreenStage}
                  onTogglePlay={handleTogglePlay}
                  onReset={() => handleSeek(0)}
                  onSeek={handleSeek}
                  onChangeSpeed={(s) => {
                    setSpeed(s);
                    audioRef.current?.setSpeed(s);
                  }}
                  onChangeBgMode={setBgMode}
                  onToggleFullscreenStage={() => setFullscreenStage((v) => !v)}
                  onUpdateSceneBoundary={(sceneIdx, field, val) => {
                    updateProject(activeProject.id, (p) => ({
                      ...p,
                      scenes: updateSceneBoundary(p.scenes, sceneIdx, field, val, p.duration),
                    }));
                  }}
                  onResetSceneTimings={() => {
                    updateProject(activeProject.id, (p) => {
                      const reset = p.scenes.map((sc, i) => {
                        const start = p.defaultSceneStarts[i] ?? sc.start;
                        const end =
                          i < p.scenes.length - 1
                            ? p.defaultSceneStarts[i + 1] ?? sc.end
                            : p.duration;
                        return { ...sc, start, end };
                      });
                      return { ...p, scenes: reset };
                    });
                  }}
                />

                <AudioMixerBar
                  mix={mix}
                  voiceoverName={activeProject.voiceoverName}
                  readySfxCount={readySfxCount}
                  totalSfxCount={fullCatalog.length}
                  onChangeMix={setMix}
                  onUploadVoiceover={handleUploadVoiceoverForActive}
                  onUploadSfxFiles={handleUploadCustomSfx}
                />
              </div>

              {/* Right/Bottom: Interactive SFX Placement Pad & Script/Outputs */}
              <SfxPlacementPad
                activeTab={inspectorTab}
                onChangeTab={setInspectorTab}
                scenes={activeProject.scenes}
                sfxCues={activeProject.sfxCues}
                catalog={fullCatalog}
                currentTime={currentTime}
                totalDuration={activeProject.duration}
                rawScript={activeProject.rawScript}
                recordedOutputs={activeProject.recordedOutputs}
                driveConnected={Boolean(driveToken)}
                onSeek={handleSeek}
                onShiftCue={(cueId, newTime) => {
                  updateProject(activeProject.id, (p) => {
                    const nextCues = shiftCueTimestamp(
                      p.sfxCues,
                      cueId,
                      newTime,
                      p.duration,
                      p.scenes
                    );
                    resetCuePointer(timeRef.current, nextCues);
                    return { ...p, sfxCues: nextCues };
                  });
                }}
                onUpdateCue={(cueId, patch) => {
                  updateProject(activeProject.id, (p) => ({
                    ...p,
                    sfxCues: p.sfxCues.map((c) => (c.id === cueId ? { ...c, ...patch } : c)),
                  }));
                }}
                onDeleteCue={(cueId) => {
                  updateProject(activeProject.id, (p) => ({
                    ...p,
                    sfxCues: p.sfxCues.filter((c) => c.id !== cueId),
                  }));
                  notify('Removed SFX marker.');
                }}
                onAddCue={(sfxKey, timestamp) => {
                  const scIdx = getSceneIndexAtTime(activeProject.scenes, timestamp);
                  const sc = activeProject.scenes[scIdx];
                  const newCue: SfxCue = {
                    id: `cue-${Date.now()}`,
                    sfxKey,
                    timestamp: Number(timestamp.toFixed(2)),
                    volume: 0.85,
                    sceneId: sc?.id || 'scene-1',
                    tagReason: 'Manual timeline placement',
                    scriptExcerpt: sc?.title || activeProject.title,
                    autoAssigned: false,
                  };
                  updateProject(activeProject.id, (p) => {
                    const nextCues = [...p.sfxCues, newCue].sort((a, b) => a.timestamp - b.timestamp);
                    resetCuePointer(timeRef.current, nextCues);
                    return { ...p, sfxCues: nextCues };
                  });
                  audioRef.current?.triggerSfx(sfxKey, 0.85);
                }}
                onPreviewSfx={(key, vol) => {
                  void audioRef.current?.resume();
                  audioRef.current?.triggerSfx(key, vol ?? 0.85);
                }}
                onReapplyScriptAutoMap={(updatedScript) => {
                  const cleanBase = updatedScript.split('--- Auto-Tagged SFX Map ---')[0].trim();
                  const parsed = parseTimestampedScriptAndMapSfx({
                    title: activeProject.title,
                    prompt: activeProject.prompt,
                    script: cleanBase,
                    durationOverride: activeProject.duration,
                    catalog: fullCatalog,
                  });
                  updateProject(activeProject.id, (p) => ({
                    ...p,
                    rawScript: cleanBase + '\n\n--- Auto-Tagged SFX Map ---\n' + parsed.taggedScript,
                    scenes: parsed.scenes,
                    sfxCues: parsed.sfxCues,
                  }));
                  notify(`Re-mapped ${parsed.sfxCues.length} SFX cues from updated script.`);
                }}
                onDownloadOutput={async (out) => {
                  const blob = await loadBlobAsset(`rec_${out.id}`);
                  if (!blob) {
                    notify('Video blob unavailable in local cache.');
                    return;
                  }
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = out.filename;
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(url), 5000);
                }}
                onUploadOutputToDrive={(out) => {
                  if (!driveToken) {
                    setIntegrationsTab('drive');
                    setIntegrationsOpen(true);
                    return;
                  }
                  setConfirmDialog({
                    title: 'Upload Video to Google Drive?',
                    detail: `Upload "${out.filename}" to Google Drive folder "${driveConfig.folderName}/${activeProject.folderName}"?`,
                    onConfirm: async () => {
                      await executeDriveVideoUpload(activeProject, out);
                    },
                  });
                }}
                onExportSingleHtml={handleExportSingleHtml}
              />
            </main>
          </div>
        )}
      </div>

      {/* Modals */}
      <AddVideoModal
        open={addVideoOpen}
        catalog={fullCatalog}
        nextOrderNumber={projects.length + 1}
        onClose={() => setAddVideoOpen(false)}
        onCreateVideo={handleCreateNewVideo}
        onOpenGeminiSettings={() => {
          setAddVideoOpen(false);
          setActiveTab('profile');
        }}
      />

      <IntegrationsModal
        open={integrationsOpen}
        initialTab={integrationsTab}
        driveUser={driveUser}
        driveToken={driveToken}
        driveConfig={driveConfig}
        driveFolders={driveFolders}
        antigravityConfig={antigravityConfig}
        onClose={() => setIntegrationsOpen(false)}
        onGoogleSignIn={handleGoogleSignInAction}
        onGoogleSignOut={async () => {
          await signOutGoogleDrive();
          setDriveUser(null);
          setDriveToken(null);
          setDriveFolders([]);
          setDriveConfig((c) => ({ ...c, lastSyncStatus: 'idle', lastSyncError: null }));
          notify('Signed out of Google Drive.');
        }}
        onUpdateDriveConfig={(patch) => setDriveConfig((c) => ({ ...c, ...patch }))}
        onEnsureDriveFolder={async (folderName) => {
          if (!driveToken) return;
          setDriveConfig((c) => ({ ...c, lastSyncStatus: 'syncing', lastSyncError: null }));
          try {
            const folder = await ensureDriveFolder(driveToken, folderName);
            const folders = await listDriveAppFolders(driveToken).catch(() => [folder]);
            setDriveFolders(folders);
            setDriveConfig((c) => ({
              ...c,
              folderId: folder.id,
              folderName: folder.name,
              lastSyncStatus: 'synced',
              lastSyncError: null,
            }));
            notify(`Drive folder ready: ${folder.name}`);
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'Unable to create Drive folder.';
            if (err instanceof DriveApiError && (err.kind === 'unauthorized' || err.kind === 'insufficient_scope')) {
              clearCachedDriveToken();
              setDriveToken(null);
            }
            setDriveConfig((c) => ({ ...c, lastSyncStatus: 'error', lastSyncError: msg }));
            notify(msg);
          }
        }}
        onSyncNowToDrive={handleSyncActiveProjectWithConfirm}
        onExportBackupJson={handleExportBackupJson}
        onImportBackupJson={handleImportBackupJson}
        onUpdateAntigravityConfig={(patch) => setAntigravityConfig((c) => ({ ...c, ...patch }))}
        onTestAntigravity={async () => {
          const res = await testAntigravityEndpoint(antigravityConfig);
          setAntigravityConfig((c) => ({
            ...c,
            status: res.ok ? 'connected' : 'error',
            lastCheckedAt: new Date().toISOString(),
            lastMessage: res.message,
          }));
        }}
      />

      <ReferenceViewerModal
        open={refViewerOpen}
        initialTab={refViewerTab}
        selectedVideo={selectedRefVideo}
        catalog={fullCatalog}
        onClose={() => setRefViewerOpen(false)}
        onSelectVideo={setSelectedRefVideo}
        onPreviewSfx={(key) => {
          void audioRef.current?.resume();
          audioRef.current?.triggerSfx(key, 0.85);
        }}
        onUploadCustomSfx={handleUploadCustomSfx}
      />

      {/* Explicit Confirmation Modal for Google Drive Mutations */}
      {confirmDialog && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-xl border border-[#2D364D] bg-[#141925] p-5 space-y-4 shadow-2xl">
            <h3 className="font-display text-sm font-bold text-white">{confirmDialog.title}</h3>
            <p className="text-xs text-slate-300 leading-relaxed">{confirmDialog.detail}</p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="rounded-md border border-[#2E3850] bg-[#1A2132] px-3 py-1.5 text-xs text-slate-300 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const fn = confirmDialog.onConfirm;
                  setConfirmDialog(null);
                  await fn();
                }}
                className="rounded-md bg-indigo-600 hover:bg-indigo-500 px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                Confirm &amp; Upload
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Non-intrusive Studio Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-[70] max-w-sm rounded-xl border border-[#2E3850] bg-[#161C2B] px-3.5 py-2.5 text-xs text-white shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
