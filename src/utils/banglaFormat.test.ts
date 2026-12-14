import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeWorkspaceMetrics,
  formatBanglaDuration,
  toBanglaDigits,
  validateCustomFolderName,
} from './banglaFormat';
import type { CustomFolder, SfxCatalogItem, VideoProject } from '../types/studio';

test('toBanglaDigits converts ASCII numbers cleanly', () => {
  assert.equal(toBanglaDigits(1), '১');
  assert.equal(toBanglaDigits('68.2s'), '৬৮.২s');
  assert.equal(toBanglaDigits('01:08'), '০১:০৮');
});

test('formatBanglaDuration formats seconds into Bangla min:sec.tenths', () => {
  assert.equal(formatBanglaDuration(68.16), '১:০৮.১');
  assert.equal(formatBanglaDuration(0), '০:০০.০');
});

test('validateCustomFolderName blocks empty, duplicate, and reserved names', () => {
  assert.equal(validateCustomFolderName('ক', []).ok, false);
  assert.equal(validateCustomFolderName('এসএফএক্স', []).ok, false);
  assert.equal(validateCustomFolderName('B-Roll Clips', ['b-roll clips']).ok, false);
  assert.deepEqual(validateCustomFolderName('  ইসলামিক ব্যাকগ্রাউন্ড  ', ['অন্য ফোল্ডার']), {
    ok: true,
    name: 'ইসলামিক ব্যাকগ্রাউন্ড',
  });
});

test('computeWorkspaceMetrics aggregates project, SFX, and asset counts accurately', () => {
  const sampleProjects: VideoProject[] = [
    {
      id: 'p1',
      folderName: 'video-01_tawba',
      title: 'তওবা',
      prompt: '',
      rawScript: '',
      stylePreset: 'glass-grid',
      createdAt: '',
      updatedAt: '',
      duration: 68.16,
      voiceoverName: 'vo.wav',
      voiceoverSourceType: 'url',
      scenes: new Array(6).fill(null).map((_, i) => ({
        id: `s${i}`,
        index: i,
        title: `Scene ${i + 1}`,
        start: i * 10,
        end: (i + 1) * 10,
        scriptText: '',
        stylePreset: 'glass-grid',
        beats: [],
      })),
      defaultSceneStarts: [0],
      sfxCues: new Array(29).fill(null).map((_, i) => ({
        id: `c${i}`,
        sfxKey: 'Pop.mp3',
        timestamp: i,
        volume: 0.8,
        sceneId: 's0',
        tagReason: '',
        scriptExcerpt: '',
        autoAssigned: true,
      })),
      recordedOutputs: [
        {
          id: 'out1',
          filename: 'reel.webm',
          mimeType: 'video/webm',
          createdAt: '',
          duration: 68,
          width: 720,
          height: 1280,
          fps: 60,
          sizeBytes: 2048,
        },
      ],
    },
  ];
  const sampleCatalog: SfxCatalogItem[] = [
    {
      key: 'Whoosh.mp3',
      label: 'Whoosh',
      category: 'transition',
      description: '',
      typicalUsage: '',
      defaultVolume: 0.9,
      source: 'learned-html',
    },
  ];
  const sampleFolders: CustomFolder[] = [
    {
      id: 'f1',
      name: 'Voiceovers',
      colorTone: 'amber',
      createdAt: '',
      sfxKeys: [],
    },
  ];

  const metrics = computeWorkspaceMetrics(sampleProjects, sampleCatalog, sampleFolders, 10);
  assert.equal(metrics.projectCount, 1);
  assert.equal(metrics.totalScenes, 6);
  assert.equal(metrics.totalSfxCatalog, 1);
  assert.equal(metrics.totalSfxCues, 29);
  assert.equal(metrics.totalRecordedOutputs, 1);
  assert.equal(metrics.totalRecordedBytes, 2048);
  assert.equal(metrics.customFolderCount, 1);
  assert.equal(metrics.assetsCount, 4);
});
