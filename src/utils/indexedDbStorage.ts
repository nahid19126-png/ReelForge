import type {
  AntigravityConfig,
  CustomFolder,
  DriveSyncConfig,
  EditorProfileMeta,
  SfxCatalogItem,
  VideoProject,
} from '../types/studio';

const DB_NAME = 'reelforge_studio_db';
const DB_VERSION = 1;

const STORE_META = 'meta';
const STORE_BLOBS = 'blobs';

function openStudioDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META);
      }
      if (!db.objectStoreNames.contains(STORE_BLOBS)) {
        db.createObjectStore(STORE_BLOBS);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function putMeta<T>(key: string, value: T): Promise<void> {
  try {
    localStorage.setItem(`rf_${key}`, JSON.stringify(value));
  } catch {
    // Ignore localStorage quota limits for large metadata
  }
  try {
    const db = await openStudioDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_META, 'readwrite');
      tx.objectStore(STORE_META).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // IndexedDB fallback handled by localStorage write above
  }
}

async function getMeta<T>(key: string): Promise<T | null> {
  try {
    const db = await openStudioDb();
    const res = await new Promise<T | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_META, 'readonly');
      const req = tx.objectStore(STORE_META).get(key);
      req.onsuccess = () => resolve(req.result as T | undefined);
      req.onerror = () => reject(req.error);
    });
    if (res !== undefined) return res;
  } catch {
    // Fallback check below
  }
  try {
    const raw = localStorage.getItem(`rf_${key}`);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export async function saveBlobAsset(key: string, blob: Blob): Promise<void> {
  const db = await openStudioDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_BLOBS, 'readwrite');
    tx.objectStore(STORE_BLOBS).put(blob, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadBlobAsset(key: string): Promise<Blob | null> {
  try {
    const db = await openStudioDb();
    const res = await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_BLOBS, 'readonly');
      const req = tx.objectStore(STORE_BLOBS).get(key);
      req.onsuccess = () => resolve(req.result as Blob | undefined);
      req.onerror = () => reject(req.error);
    });
    return res ?? null;
  } catch {
    return null;
  }
}

export async function saveProjects(projects: VideoProject[]): Promise<void> {
  await putMeta('projects', projects);
}

export async function loadProjects(): Promise<VideoProject[] | null> {
  return getMeta<VideoProject[]>('projects');
}

export async function saveActiveProjectId(id: string): Promise<void> {
  await putMeta('activeProjectId', id);
}

export async function loadActiveProjectId(): Promise<string | null> {
  return getMeta<string>('activeProjectId');
}

export async function saveCustomCatalog(items: SfxCatalogItem[]): Promise<void> {
  await putMeta('customSfxCatalog', items);
}

export async function loadCustomCatalog(): Promise<SfxCatalogItem[] | null> {
  return getMeta<SfxCatalogItem[]>('customSfxCatalog');
}

export async function saveDriveConfig(config: DriveSyncConfig): Promise<void> {
  await putMeta('driveConfig', config);
}

export async function loadDriveConfig(): Promise<DriveSyncConfig | null> {
  return getMeta<DriveSyncConfig>('driveConfig');
}

export async function saveAntigravityConfig(config: AntigravityConfig): Promise<void> {
  await putMeta('antigravityConfig', config);
}

export async function loadAntigravityConfig(): Promise<AntigravityConfig | null> {
  return getMeta<AntigravityConfig>('antigravityConfig');
}

export async function saveCustomFolders(folders: CustomFolder[]): Promise<void> {
  await putMeta('customFolders', folders);
}

export async function loadCustomFolders(): Promise<CustomFolder[] | null> {
  return getMeta<CustomFolder[]>('customFolders');
}

export async function saveProfileMeta(profile: EditorProfileMeta): Promise<void> {
  await putMeta('editorProfileMeta', profile);
}

export async function loadProfileMeta(): Promise<EditorProfileMeta | null> {
  return getMeta<EditorProfileMeta>('editorProfileMeta');
}
