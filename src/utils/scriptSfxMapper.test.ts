import assert from 'node:assert/strict';
import test from 'node:test';
import type { SfxCatalogItem } from '../types/studio';
import { inferStylePresetFromPrompt, parseTimestampedScriptAndMapSfx } from './scriptSfxMapper';

const MOCK_CATALOG: SfxCatalogItem[] = [
  { key: 'Whoosh.mp3', label: 'Whoosh', category: 'transition', description: '', typicalUsage: '', defaultVolume: 0.9, source: 'learned-html' },
  { key: 'Pop.mp3', label: 'Pop', category: 'pop', description: '', typicalUsage: '', defaultVolume: 0.8, source: 'learned-html' },
  { key: 'Mouse Clicks.wav', label: 'Mouse Click', category: 'click', description: '', typicalUsage: '', defaultVolume: 0.7, source: 'learned-html' },
  { key: 'Slash Sound sfx by apan', label: 'Slash', category: 'glitch', description: '', typicalUsage: '', defaultVolume: 0.9, source: 'learned-html' },
  { key: 'Digital TV Glitch 3.mp3', label: 'TV Glitch', category: 'glitch', description: '', typicalUsage: '', defaultVolume: 0.9, source: 'learned-html' },
  { key: 'Correct Sound sfx by apan', label: 'Correct Chime', category: 'success', description: '', typicalUsage: '', defaultVolume: 0.9, source: 'learned-html' },
  { key: 'Riser 1.wav', label: 'Riser 1', category: 'riser', description: '', typicalUsage: '', defaultVolume: 0.85, source: 'learned-html' },
  { key: 'Correct 2_.mp3', label: 'Correct 2', category: 'success', description: '', typicalUsage: '', defaultVolume: 0.9, source: 'learned-html' },
];

test('inferStylePresetFromPrompt matches prompt keywords to learned reference presets', () => {
  assert.equal(inferStylePresetFromPrompt('Luxury gold watch reel with serif title'), 'gold-serif');
  assert.equal(inferStylePresetFromPrompt('Dark neon kinetic action edit'), 'dark-neon');
  assert.equal(inferStylePresetFromPrompt('AI workflow Claude tutorial steps'), 'ai-tutorial');
  assert.equal(inferStylePresetFromPrompt('Clean pastel glass cards'), 'glass-grid');
});

test('parseTimestampedScriptAndMapSfx parses timestamps, maps learned SFX, and outputs tagged script', () => {
  const script = `
[0:00] Success is made by action! [SFX: Whoosh.mp3]
[0:06] Not by waiting for a mistake or glitch warning.
[0:12] Step 1: Click start now. Step 2: Finish today!
  `;
  const result = parseTimestampedScriptAndMapSfx({
    title: 'Action Reel',
    prompt: 'Dark neon motivation reel with fast cuts',
    script,
    durationOverride: 20,
    catalog: MOCK_CATALOG,
  });

  assert.equal(result.stylePreset, 'dark-neon');
  assert.equal(result.scenes.length, 3);
  assert.equal(result.scenes[0].start, 0);
  assert.equal(result.scenes[1].start, 6);
  assert.equal(result.scenes[2].end, 20);
  assert.ok(result.sfxCues.some((c) => c.sfxKey === 'Whoosh.mp3'));
  assert.ok(result.sfxCues.some((c) => c.sfxKey === 'Digital TV Glitch 3.mp3' || c.sfxKey === 'Slash Sound sfx by apan'));
  assert.ok(result.taggedScript.includes('SFX:'));
});

test('LEARNED_SFX_CATALOG covers all 51 pack SFX + HTML SFX and REFERENCE_VIDEOS includes all 10 videos', async () => {
  const { LEARNED_SFX_CATALOG, REFERENCE_VIDEOS, createInitialTawbaProject } = await import('../data/learnedReference');
  const { generateSingleHtmlExport } = await import('./htmlExporter');

  assert.equal(LEARNED_SFX_CATALOG.length, 63);
  assert.equal(REFERENCE_VIDEOS.length, 10);
  const tawba = createInitialTawbaProject();
  assert.equal(tawba.duration, 68.16);
  assert.equal(tawba.voiceoverSourceType, 'url');
  assert.equal(tawba.scenes.length, 6);
  assert.equal(tawba.sfxCues.length, 29);

  const html = generateSingleHtmlExport({
    project: tawba,
    catalog: LEARNED_SFX_CATALOG,
    originBaseUrl: 'http://localhost:3000',
  });
  assert.ok(html.includes('width="1080" height="1920"'));
  assert.ok(html.includes('Hide Controls (Record)'));
  assert.ok(html.includes('cartesia_2026-12-13T10_50_14Z_Nahid_sonic-3.6_bn-IN'));
});
