import assert from 'node:assert/strict';
import test from 'node:test';
import { LEARNED_SFX_CATALOG } from './learnedReference';
import { createInitialPinterestProject } from './pinterestProject';
import { generateSingleHtmlExport } from '../utils/htmlExporter';

test('createInitialPinterestProject builds 7 scenes with valid presets, timestamps, and catalog SFX cues', () => {
  const proj = createInitialPinterestProject();
  assert.equal(proj.id, 'video-03-pinterest-visual-idea-studio');
  assert.equal(proj.title, 'Pinterest · Visual Idea Studio');
  assert.equal(proj.scenes.length, 7);
  assert.equal(proj.duration, 71.44);
  assert.equal(proj.voiceoverSourceType, 'url');
  assert.ok(proj.voiceoverUrl?.includes('cartesia_2026-12-14T05_26_34Z_Nahid_sonic-3.5_bn-IN_7086bb25.wav'));

  proj.scenes.forEach((sc, idx) => {
    assert.equal(sc.presetId, `pinterest-s${idx + 1}`);
    assert.ok(sc.end > sc.start, `Scene ${idx + 1} end must exceed start`);
    assert.ok(sc.customPalette, `Scene ${idx + 1} must define customPalette`);
    assert.ok(sc.captionChunks && sc.captionChunks.length > 0, `Scene ${idx + 1} must have captionChunks`);
  });

  const catalogKeys = new Set(LEARNED_SFX_CATALOG.map((item) => item.key));
  assert.ok(proj.sfxCues.length >= 14, 'Expected at least 14 SFX cues');
  for (const cue of proj.sfxCues) {
    assert.ok(catalogKeys.has(cue.sfxKey), `SFX key "${cue.sfxKey}" must exist in LEARNED_SFX_CATALOG`);
    assert.ok(cue.timestamp >= 0 && cue.timestamp <= proj.duration);
  }

  const html = generateSingleHtmlExport({
    project: proj,
    catalog: LEARNED_SFX_CATALOG,
    originBaseUrl: 'http://localhost:3000',
  });
  assert.ok(html.includes('Pinterest · Visual Idea Studio'));
  assert.ok(html.includes('cartesia_2026-12-14T05_26_34Z_Nahid_sonic-3.5_bn-IN'));
});
