import assert from 'node:assert/strict';
import test from 'node:test';
import type { SceneBlock, SfxCue } from '../types/studio';
import {
  formatTime,
  formatTimePrecise,
  getSceneIndexAtTime,
  parseTimestampToSeconds,
  pickPreferredRecorderMimeType,
  relinkScenesToDuration,
  shiftCueTimestamp,
  slugifyFolderName,
  updateSceneBoundary,
} from './timelineMath';

test('parseTimestampToSeconds handles MM:SS, HH:MM:SS, and seconds suffix', () => {
  assert.equal(parseTimestampToSeconds('[0:09.5]'), 9.5);
  assert.equal(parseTimestampToSeconds('01:12'), 72);
  assert.equal(parseTimestampToSeconds('00:01:05'), 65);
  assert.equal(parseTimestampToSeconds('14.2s'), 14.2);
  assert.equal(parseTimestampToSeconds('bad'), null);
});

test('formatTime and formatTimePrecise produce clean tabular strings', () => {
  assert.equal(formatTime(68.16), '1:08');
  assert.equal(formatTime(9.5, true), '0:09.5');
  assert.equal(formatTimePrecise(9.57), '0:09.57');
});

test('shiftCueTimestamp moves cue, updates sceneId, and maintains chronological sort', () => {
  const scenes: SceneBlock[] = [
    {
      id: 's1',
      index: 0,
      title: 'Intro',
      start: 0,
      end: 10,
      scriptText: 'Intro',
      stylePreset: 'glass-grid',
      beats: [],
    },
    {
      id: 's2',
      index: 1,
      title: 'Body',
      start: 10,
      end: 25,
      scriptText: 'Body',
      stylePreset: 'glass-grid',
      beats: [],
    },
  ];
  const cues: SfxCue[] = [
    {
      id: 'c1',
      sfxKey: 'Whoosh.mp3',
      timestamp: 0.5,
      volume: 0.9,
      sceneId: 's1',
      tagReason: 'Intro',
      scriptExcerpt: 'Intro',
      autoAssigned: true,
    },
    {
      id: 'c2',
      sfxKey: 'Pop.mp3',
      timestamp: 4.0,
      volume: 0.8,
      sceneId: 's1',
      tagReason: 'Beat',
      scriptExcerpt: 'Beat',
      autoAssigned: true,
    },
  ];

  const shifted = shiftCueTimestamp(cues, 'c1', 15.25, 25, scenes);
  assert.equal(shifted[0].id, 'c2');
  assert.equal(shifted[1].id, 'c1');
  assert.equal(shifted[1].timestamp, 15.25);
  assert.equal(shifted[1].sceneId, 's2');
});

test('updateSceneBoundary relinks adjacent scene boundaries safely', () => {
  const scenes: SceneBlock[] = [
    { id: 's1', index: 0, title: 'S1', start: 0, end: 10, scriptText: '', stylePreset: 'glass-grid', beats: [] },
    { id: 's2', index: 1, title: 'S2', start: 10, end: 20, scriptText: '', stylePreset: 'glass-grid', beats: [] },
    { id: 's3', index: 2, title: 'S3', start: 20, end: 30, scriptText: '', stylePreset: 'glass-grid', beats: [] },
  ];

  const updated = updateSceneBoundary(scenes, 1, 'start', 12.5, 30);
  assert.equal(updated[0].end, 12.5);
  assert.equal(updated[1].start, 12.5);
  assert.equal(getSceneIndexAtTime(updated, 11), 0);
  assert.equal(getSceneIndexAtTime(updated, 13), 1);

  const relinked = relinkScenesToDuration(updated, 60);
  assert.equal(relinked[2].end, 60);
});

test('slugifyFolderName and pickPreferredRecorderMimeType select valid values', () => {
  assert.equal(slugifyFolderName(2, 'Product Launch Reel!'), 'video-02_product-launch-reel');
  const mp4Pref = pickPreferredRecorderMimeType((m) => m.startsWith('video/mp4'));
  assert.equal(mp4Pref.extension, 'mp4');
  const webmFallback = pickPreferredRecorderMimeType((m) => m === 'video/webm;codecs=vp9,opus');
  assert.equal(webmFallback.extension, 'webm');
  assert.equal(webmFallback.mimeType, 'video/webm;codecs=vp9,opus');
});
