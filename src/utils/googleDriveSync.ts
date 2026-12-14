import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import type { AntigravityConfig, VideoProject } from '../types/studio';
import { parseDriveErrorPayload, type DriveErrorKind } from './driveErrors';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

export const GOOGLE_DRIVE_SCOPES = ['https://www.googleapis.com/auth/drive.file'];
export const DRIVE_PROJECT_ID = firebaseConfig.projectId;

let isSigningIn = false;
// Access token is cached strictly in memory (never localStorage/sessionStorage)
let cachedAccessToken: string | null = null;

export class DriveApiError extends Error {
  public readonly kind: DriveErrorKind;
  public readonly status: number;

  constructor(message: string, kind: DriveErrorKind, status: number) {
    super(message);
    this.name = 'DriveApiError';
    this.kind = kind;
    this.status = status;
  }
}

async function throwDriveResponseError(res: Response, action: string): Promise<never> {
  const body = await res.text().catch(() => '');
  const parsed = parseDriveErrorPayload(res.status, body, action, DRIVE_PROJECT_ID);
  throw new DriveApiError(parsed.userMessage, parsed.kind, parsed.status);
}

function buildDriveProvider(forceConsent = false): GoogleAuthProvider {
  const p = new GoogleAuthProvider();
  GOOGLE_DRIVE_SCOPES.forEach((scope) => p.addScope(scope));
  p.setCustomParameters({
    include_granted_scopes: 'true',
    ...(forceConsent ? { prompt: 'consent select_account' } : { prompt: 'consent' }),
  });
  return p;
}

export function initGoogleAuth(
  onAuthReady?: (user: User, token: string) => void,
  onAuthMissing?: (user: User | null) => void
) {
  return onAuthStateChanged(auth, (user) => {
    if (user && cachedAccessToken) {
      onAuthReady?.(user, cachedAccessToken);
    } else if (!isSigningIn) {
      if (!user) cachedAccessToken = null;
      onAuthMissing?.(user);
    }
  });
}

export async function signInWithGoogleDrive(forceConsent = false): Promise<{
  user: User;
  accessToken: string;
}> {
  isSigningIn = true;
  try {
    const result = await signInWithPopup(auth, buildDriveProvider(forceConsent));
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Google Drive access token was not returned. Please grant Drive permission.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export async function signOutGoogleDrive(): Promise<void> {
  await auth.signOut();
  cachedAccessToken = null;
}

export function clearCachedDriveToken(): void {
  cachedAccessToken = null;
}

export function getCachedDriveToken(): string | null {
  return cachedAccessToken;
}

export interface DriveFolderItem {
  id: string;
  name: string;
}

export async function listDriveAppFolders(accessToken: string): Promise<DriveFolderItem[]> {
  const q = encodeURIComponent(
    "mimeType='application/vnd.google-apps.folder' and trashed=false"
  );
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)&pageSize=30`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    await throwDriveResponseError(res, 'List Drive folders');
  }
  const data = (await res.json()) as { files?: DriveFolderItem[] };
  return data.files || [];
}

export interface DriveAudioFileItem {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
}

export async function listDriveAudioFiles(accessToken: string): Promise<DriveAudioFileItem[]> {
  const q = encodeURIComponent(
    "trashed=false and (mimeType contains 'audio/' or name contains '.mp3' or name contains '.wav' or name contains '.ogg' or name contains '.m4a')"
  );
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,mimeType,size)&pageSize=40`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    await throwDriveResponseError(res, 'List Drive SFX audio');
  }
  const data = (await res.json()) as { files?: DriveAudioFileItem[] };
  return data.files || [];
}

export async function downloadDriveFileBlob(
  accessToken: string,
  fileId: string,
  fileName: string
): Promise<Blob> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    await throwDriveResponseError(res, `Download "${fileName}"`);
  }
  return res.blob();
}

export async function ensureDriveFolder(
  accessToken: string,
  folderName: string,
  parentId?: string
): Promise<DriveFolderItem> {
  const trimmedName = folderName.trim() || 'ReelForge Studio Projects';
  const safeName = trimmedName.replace(/'/g, "\\'");
  const parentClause = parentId ? ` and '${parentId}' in parents` : '';
  const q = encodeURIComponent(
    `mimeType='application/vnd.google-apps.folder' and name='${safeName}' and trashed=false${parentClause}`
  );
  const searchRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (searchRes.ok) {
    const json = (await searchRes.json()) as { files?: DriveFolderItem[] };
    if (json.files && json.files.length > 0) {
      return json.files[0];
    }
  } else if (searchRes.status === 401 || searchRes.status === 403) {
    await throwDriveResponseError(searchRes, 'Check Drive folder');
  }

  const createRes = await fetch('https://www.googleapis.com/drive/v3/files?fields=id,name', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: trimmedName,
      mimeType: 'application/vnd.google-apps.folder',
      ...(parentId ? { parents: [parentId] } : {}),
    }),
  });
  if (!createRes.ok) {
    await throwDriveResponseError(createRes, 'Create Drive folder');
  }
  return (await createRes.json()) as DriveFolderItem;
}

export async function uploadMultipartToDrive(
  accessToken: string,
  folderId: string,
  filename: string,
  blob: Blob,
  mimeType: string
): Promise<{ id: string; name: string }> {
  const metadata = {
    name: filename,
    parents: [folderId],
    mimeType: mimeType || blob.type || 'application/octet-stream',
  };

  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  form.append('file', blob, filename);

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name',
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      body: form,
    }
  );
  if (!res.ok) {
    await throwDriveResponseError(res, `Upload "${filename}"`);
  }
  return (await res.json()) as { id: string; name: string };
}

export async function syncProjectFolderToDrive(
  accessToken: string,
  rootFolderId: string,
  project: VideoProject,
  voiceoverBlob: Blob | null
): Promise<{ projectFolderId: string; uploadedCount: number }> {
  const projectFolder = await ensureDriveFolder(accessToken, project.folderName, rootFolderId);
  let count = 0;

  // 1. Upload project manifest + scene timings + SFX placements JSON
  const manifestBlob = new Blob([JSON.stringify(project, null, 2)], {
    type: 'application/json',
  });
  await uploadMultipartToDrive(
    accessToken,
    projectFolder.id,
    'project-state.json',
    manifestBlob,
    'application/json'
  );
  count++;

  // 2. Upload timestamped script with SFX tags
  const scriptBlob = new Blob([project.rawScript], { type: 'text/plain;charset=utf-8' });
  await uploadMultipartToDrive(
    accessToken,
    projectFolder.id,
    'script-timestamps-sfx.txt',
    scriptBlob,
    'text/plain'
  );
  count++;

  // 3. Upload voiceover audio if uploaded blob exists
  if (voiceoverBlob) {
    await uploadMultipartToDrive(
      accessToken,
      projectFolder.id,
      project.voiceoverName || 'voiceover.mp3',
      voiceoverBlob,
      voiceoverBlob.type || 'audio/mpeg'
    );
    count++;
  }

  return { projectFolderId: projectFolder.id, uploadedCount: count };
}

export async function testAntigravityEndpoint(
  config: AntigravityConfig
): Promise<{ ok: boolean; message: string }> {
  const url = config.endpointUrl.trim();
  if (!url) {
    return { ok: false, message: 'Enter an Antigravity endpoint URL first.' };
  }
  try {
    const parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return { ok: false, message: 'Endpoint must use http:// or https://.' };
    }
  } catch {
    return { ok: false, message: 'Invalid endpoint URL format.' };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(url, {
      method: 'GET',
      headers: config.apiToken ? { Authorization: `Bearer ${config.apiToken}` } : undefined,
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      return { ok: true, message: `Connected (${res.status})` };
    }
    return { ok: false, message: `Server responded with HTTP ${res.status}` };
  } catch {
    return {
      ok: false,
      message: 'Could not reach endpoint (CORS or offline). Configuration saved locally.',
    };
  }
}
