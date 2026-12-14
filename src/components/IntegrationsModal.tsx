import React, { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  CloudUpload,
  Cpu,
  Download,
  FolderOpen,
  LogOut,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AntigravityConfig, DriveSyncConfig } from '../types/studio';
import type { DriveFolderItem } from '../utils/googleDriveSync';

interface IntegrationsModalProps {
  open: boolean;
  initialTab?: 'drive' | 'antigravity';
  driveUser: User | null;
  driveToken: string | null;
  driveConfig: DriveSyncConfig;
  driveFolders: DriveFolderItem[];
  antigravityConfig: AntigravityConfig;
  onClose: () => void;
  onGoogleSignIn: (forceConsent?: boolean) => Promise<void>;
  onGoogleSignOut: () => Promise<void>;
  onUpdateDriveConfig: (patch: Partial<DriveSyncConfig>) => void;
  onEnsureDriveFolder: (folderName: string) => Promise<void>;
  onSyncNowToDrive: () => void;
  onExportBackupJson: () => void;
  onImportBackupJson: (file: File) => void;
  onUpdateAntigravityConfig: (patch: Partial<AntigravityConfig>) => void;
  onTestAntigravity: () => Promise<void>;
}

export const IntegrationsModal: React.FC<IntegrationsModalProps> = ({
  open,
  initialTab = 'drive',
  driveUser,
  driveToken,
  driveConfig,
  driveFolders,
  antigravityConfig,
  onClose,
  onGoogleSignIn,
  onGoogleSignOut,
  onUpdateDriveConfig,
  onEnsureDriveFolder,
  onSyncNowToDrive,
  onExportBackupJson,
  onImportBackupJson,
  onUpdateAntigravityConfig,
  onTestAntigravity,
}) => {
  const [tab, setTab] = useState<'drive' | 'antigravity'>(initialTab);
  const [signingIn, setSigningIn] = useState(false);
  const [ensuringFolder, setEnsuringFolder] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [testingAg, setTestingAg] = useState(false);

  if (!open) return null;

  const handleSignIn = async (forceConsent = false) => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await onGoogleSignIn(forceConsent);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleEnsureFolder = async () => {
    setEnsuringFolder(true);
    try {
      await onEnsureDriveFolder(driveConfig.folderName);
    } finally {
      setEnsuringFolder(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-xl border border-[#283146] bg-[#121620] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#22293A]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('drive')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                tab === 'drive'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-[#1B2232]'
              }`}
            >
              <Cloud className="w-3.5 h-3.5" />
              Google Drive Sync &amp; Auto-Save
            </button>
            <button
              type="button"
              onClick={() => setTab('antigravity')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                tab === 'antigravity'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-[#1B2232]'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              Antigravity Connection
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {tab === 'drive' && (
            <>
              {/* Google OAuth Sign-In Section */}
              <div className="rounded-lg border border-[#242C3F] bg-[#0C1018] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-sm text-white">
                      Google Drive Cloud Storage
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {driveUser && driveToken
                        ? `Connected as ${driveUser.email || driveUser.displayName}`
                        : 'Sign in with Google to auto-save video folders, scripts, SFX cues, and 720p60 exports.'}
                    </p>
                  </div>

                  {driveUser && driveToken ? (
                    <button
                      type="button"
                      onClick={onGoogleSignOut}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#2E3850] bg-[#181D29] hover:bg-[#232A3B] px-3 py-1.5 text-xs text-slate-200 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign out
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSignIn(false)}
                      disabled={signingIn}
                      data-testid="google-signin-btn"
                      className="inline-flex items-center gap-2.5 rounded bg-white hover:bg-slate-100 text-slate-900 font-medium px-3.5 py-2 text-xs shadow-sm transition cursor-pointer disabled:opacity-60"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 48 48"
                        className="w-4 h-4 shrink-0"
                      >
                        <path
                          fill="#EA4335"
                          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                        />
                        <path
                          fill="#4285F4"
                          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                        />
                        <path
                          fill="#34A853"
                          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                        />
                      </svg>
                      <span>{signingIn ? 'Connecting…' : 'Sign in with Google'}</span>
                    </button>
                  )}
                </div>

                {authError && (
                  <div className="rounded border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-300">
                    {authError}
                  </div>
                )}
              </div>

              {/* Drive Folder & Auto-Save Controls */}
              <div className="rounded-lg border border-[#242C3F] bg-[#0C1018] p-4 space-y-3">
                <div className="font-semibold text-white">Drive Folder &amp; Sync Settings</div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Target Drive Folder Name
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={driveConfig.folderName}
                        onChange={(e) => onUpdateDriveConfig({ folderName: e.target.value })}
                        className="flex-1 rounded border border-[#283146] bg-[#141925] px-2.5 py-1.5 text-xs text-white outline-none"
                      />
                      <button
                        type="button"
                        disabled={!driveToken || ensuringFolder}
                        onClick={handleEnsureFolder}
                        className="inline-flex items-center gap-1 rounded border border-[#2E3850] bg-[#181D29] hover:bg-[#232A3B] px-2.5 py-1.5 text-[11px] text-slate-200 disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        {ensuringFolder ? 'Working…' : 'Select/Create'}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Active Drive Folder ID
                    </label>
                    {driveFolders.length > 0 ? (
                      <select
                        value={driveConfig.folderId}
                        onChange={(e) => {
                          const found = driveFolders.find((f) => f.id === e.target.value);
                          onUpdateDriveConfig({
                            folderId: e.target.value,
                            ...(found ? { folderName: found.name } : {}),
                          });
                        }}
                        className="w-full rounded border border-[#283146] bg-[#141925] px-2.5 py-1.5 text-xs text-white outline-none"
                      >
                        <option value="">Select Drive folder…</option>
                        {driveFolders.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name} ({f.id.slice(0, 8)}…)
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={driveConfig.folderId}
                        onChange={(e) => onUpdateDriveConfig({ folderId: e.target.value })}
                        placeholder="Auto-created on first sync or paste Folder ID"
                        className="w-full rounded border border-[#283146] bg-[#141925] px-2.5 py-1.5 font-mono text-[11px] text-slate-300 outline-none"
                      />
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Custom OAuth Client ID (Optional Override — Built-in AI Studio OAuth Active)
                  </label>
                  <input
                    type="text"
                    value={driveConfig.clientIdOptional}
                    onChange={(e) => onUpdateDriveConfig({ clientIdOptional: e.target.value })}
                    placeholder="Uses provisioned Google Workspace OAuth automatically"
                    className="w-full rounded border border-[#283146] bg-[#141925] px-2.5 py-1.5 font-mono text-[11px] text-slate-300 outline-none"
                  />
                </div>

                <div className="flex flex-wrap gap-4 pt-1">
                  <label className="inline-flex items-center gap-2 text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={driveConfig.autoSaveProjectJson}
                      onChange={(e) =>
                        onUpdateDriveConfig({ autoSaveProjectJson: e.target.checked })
                      }
                      className="accent-indigo-500"
                    />
                    Auto-save project scripts &amp; SFX placements
                  </label>
                  <label className="inline-flex items-center gap-2 text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={driveConfig.autoSaveRecordedVideo}
                      onChange={(e) =>
                        onUpdateDriveConfig({ autoSaveRecordedVideo: e.target.checked })
                      }
                      className="accent-indigo-500"
                    />
                    Auto-upload 720p 60fps videos after recording
                  </label>
                </div>

                {driveConfig.lastSyncStatus === 'error' && driveConfig.lastSyncError && (
                  <div
                    role="alert"
                    className="rounded border border-rose-500/40 bg-rose-500/10 p-3 space-y-2 text-[11px] text-rose-200"
                  >
                    <div>{driveConfig.lastSyncError}</div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSignIn(true)}
                        disabled={signingIn}
                        className="rounded bg-rose-600 hover:bg-rose-500 px-2.5 py-1 text-[11px] font-medium text-white cursor-pointer"
                      >
                        Reconnect &amp; Grant Drive Access
                      </button>
                      {driveConfig.lastSyncError.includes('drive.googleapis.com') && (
                        <a
                          href="https://console.cloud.google.com/apis/library/drive.googleapis.com?project=gen-lang-client-0612711976"
                          target="_blank"
                          rel="noreferrer"
                          className="underline text-sky-300 hover:text-sky-200"
                        >
                          Enable Drive API in Cloud Console
                        </a>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1E2638]">
                  <span className="text-[11px] text-slate-400">
                    {driveConfig.lastSyncedAt
                      ? `Last synced: ${new Date(driveConfig.lastSyncedAt).toLocaleString()}`
                      : 'Local IndexedDB auto-backup is active continuously.'}
                  </span>
                  <button
                    type="button"
                    onClick={onSyncNowToDrive}
                    disabled={driveConfig.lastSyncStatus === 'syncing'}
                    data-testid="sync-drive-now-btn"
                    className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 text-xs font-medium text-white cursor-pointer disabled:opacity-50"
                  >
                    <CloudUpload className="w-3.5 h-3.5" />
                    {driveConfig.lastSyncStatus === 'syncing'
                      ? 'Syncing…'
                      : 'Sync Active Folder to Drive'}
                  </button>
                </div>
              </div>

              {/* Offline Zero-Data-Loss JSON Backup */}
              <div className="rounded-lg border border-[#242C3F] bg-[#0C1018] p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-white">Local Zero-Data-Loss Backup</div>
                  <p className="text-[11px] text-slate-400">
                    Export or restore all video folders, scenes, scripts, and SFX cues as JSON anytime.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onExportBackupJson}
                    className="inline-flex items-center gap-1.5 rounded border border-[#283146] bg-[#181D29] hover:bg-[#232A3B] px-3 py-1.5 text-xs text-slate-200 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export JSON
                  </button>
                  <label className="inline-flex items-center gap-1.5 rounded border border-[#283146] bg-[#181D29] hover:bg-[#232A3B] px-3 py-1.5 text-xs text-slate-200 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    Restore JSON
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
              </div>
            </>
          )}

          {tab === 'antigravity' && (
            <div className="rounded-lg border border-[#242C3F] bg-[#0C1018] p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-semibold text-sm text-white">
                    Antigravity Bridge &amp; Render Pipeline
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Connect an optional Antigravity workspace endpoint without interrupting local playback or recording.
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 font-mono text-[11px] ${
                    antigravityConfig.status === 'connected'
                      ? 'text-emerald-400'
                      : antigravityConfig.status === 'error'
                        ? 'text-amber-400'
                        : 'text-slate-400'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {antigravityConfig.status}
                </span>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Antigravity Endpoint URL
                  </label>
                  <input
                    type="url"
                    value={antigravityConfig.endpointUrl}
                    onChange={(e) =>
                      onUpdateAntigravityConfig({ endpointUrl: e.target.value })
                    }
                    placeholder="https://your-antigravity-bridge.example.com/api/health"
                    className="w-full rounded border border-[#283146] bg-[#141925] px-3 py-2 font-mono text-xs text-white outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Workspace ID</label>
                    <input
                      type="text"
                      value={antigravityConfig.workspaceId}
                      onChange={(e) =>
                        onUpdateAntigravityConfig({ workspaceId: e.target.value })
                      }
                      placeholder="default-reel-workspace"
                      className="w-full rounded border border-[#283146] bg-[#141925] px-3 py-2 font-mono text-xs text-white outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Bearer Token (Optional)
                    </label>
                    <input
                      type="password"
                      value={antigravityConfig.apiToken}
                      onChange={(e) =>
                        onUpdateAntigravityConfig({ apiToken: e.target.value })
                      }
                      placeholder="Optional bridge token"
                      className="w-full rounded border border-[#283146] bg-[#141925] px-3 py-2 font-mono text-xs text-white outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={antigravityConfig.enabled}
                    onChange={(e) => onUpdateAntigravityConfig({ enabled: e.target.checked })}
                    className="accent-indigo-500"
                  />
                  Enable Antigravity event webhook on new video &amp; 720p60 render completion
                </label>

                {antigravityConfig.lastMessage && (
                  <div className="rounded border border-[#283146] bg-[#141925] px-3 py-2 text-[11px] text-slate-300">
                    {antigravityConfig.lastMessage}
                  </div>
                )}

                <div className="rounded border border-[#22293A] bg-[#10141D] p-3 space-y-1 text-[11px] text-slate-400">
                  <div className="font-medium text-slate-200">Setup Steps:</div>
                  <div>1. Enter your Antigravity bridge endpoint URL and Workspace ID.</div>
                  <div>2. Add a bearer token if your bridge requires authentication.</div>
                  <div>3. Click Test Connection to verify reachability and persist config.</div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={testingAg}
                    onClick={async () => {
                      setTestingAg(true);
                      await onTestAntigravity();
                      setTestingAg(false);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 px-3.5 py-2 text-xs font-medium text-white cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${testingAg ? 'animate-spin' : ''}`} />
                    {testingAg ? 'Testing…' : 'Test & Save Connection'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
