import type { CustomFolder, SfxCatalogItem, VideoProject } from '../types/studio';

const BANGLA_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBanglaDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => BANGLA_DIGITS[Number(d)] ?? d);
}

export function formatBanglaDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '০:০০.০';
  const mins = Math.floor(seconds / 60);
  const rem = seconds - mins * 60;
  const wholeSecs = Math.floor(rem);
  const tenths = Math.floor((rem - wholeSecs) * 10);
  const paddedSecs = String(wholeSecs).padStart(2, '0');
  return toBanglaDigits(`${mins}:${paddedSecs}.${tenths}`);
}

export function validateCustomFolderName(
  rawName: string,
  existingNames: string[]
): { ok: true; name: string } | { ok: false; error: string } {
  const trimmed = rawName.trim();
  if (trimmed.length < 2) {
    return { ok: false, error: 'ফোল্ডারের নাম অন্তত ২ অক্ষরের হতে হবে।' };
  }
  if (trimmed.length > 42) {
    return { ok: false, error: 'ফোল্ডারের নাম সর্বোচ্চ ৪২ অক্ষরের মধ্যে রাখুন।' };
  }
  const normalized = trimmed.toLowerCase();
  const reserved = ['অ্যাসেট', 'assets', 'এসএফএক্স', 'sfx', 'ভিডিও', 'videos'];
  if (reserved.includes(normalized)) {
    return { ok: false, error: 'এই নামের একটি মূল ফোল্ডার আগে থেকেই রয়েছে।' };
  }
  if (existingNames.some((n) => n.trim().toLowerCase() === normalized)) {
    return { ok: false, error: 'এই নামে আরেকটি ফোল্ডার ইতিমধ্যে তৈরি করা আছে।' };
  }
  return { ok: true, name: trimmed };
}

export function formatEnglishDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const totalSecs = Math.round(seconds);
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function validateCustomFolderNameEn(
  rawName: string,
  existingNames: string[]
): { ok: true; name: string } | { ok: false; error: string } {
  const trimmed = rawName.trim();
  if (trimmed.length < 2) {
    return { ok: false, error: 'Folder name must be at least 2 characters.' };
  }
  if (trimmed.length > 42) {
    return { ok: false, error: 'Folder name must be 42 characters or fewer.' };
  }
  const normalized = trimmed.toLowerCase();
  const reserved = ['অ্যাসেট', 'assets', 'এসএফএক্স', 'sfx', 'ভিডিও', 'videos'];
  if (reserved.includes(normalized)) {
    return { ok: false, error: 'A system folder with this name already exists.' };
  }
  if (existingNames.some((n) => n.trim().toLowerCase() === normalized)) {
    return { ok: false, error: 'A custom folder with this name already exists.' };
  }
  return { ok: true, name: trimmed };
}

export interface WorkspaceMetrics {
  projectCount: number;
  totalScenes: number;
  totalSfxCatalog: number;
  totalSfxCues: number;
  totalRecordedOutputs: number;
  totalRecordedBytes: number;
  customFolderCount: number;
  assetsCount: number;
}

export function computeWorkspaceMetrics(
  projects: VideoProject[],
  catalog: SfxCatalogItem[],
  customFolders: CustomFolder[],
  referenceVideoCount: number
): WorkspaceMetrics {
  const totalScenes = projects.reduce((acc, p) => acc + p.scenes.length, 0);
  const totalSfxCues = projects.reduce((acc, p) => acc + p.sfxCues.length, 0);
  const totalRecordedOutputs = projects.reduce((acc, p) => acc + p.recordedOutputs.length, 0);
  const totalRecordedBytes = projects.reduce(
    (acc, p) => acc + p.recordedOutputs.reduce((s, o) => s + (o.sizeBytes || 0), 0),
    0
  );
  // Assets include project voiceovers + reference HTML + learned SFX JSON + recorded exports
  const voiceoverCount = projects.filter((p) => p.voiceoverSourceType !== 'none').length;
  const assetsCount = voiceoverCount + 2 + totalRecordedOutputs;

  return {
    projectCount: projects.length,
    totalScenes,
    totalSfxCatalog: catalog.length,
    totalSfxCues,
    totalRecordedOutputs,
    totalRecordedBytes,
    customFolderCount: customFolders.length,
    assetsCount: assetsCount + (referenceVideoCount > 0 ? 0 : 0),
  };
}
