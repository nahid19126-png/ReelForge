import assert from 'node:assert/strict';
import test from 'node:test';
import { LEARNED_SFX_CATALOG } from '../data/learnedReference';
import { generateVideoPlanStandalone, mergeGeminiPlanWithFallback } from './aiVideoGenerator';
import { parseTimestampedScriptAndMapSfx } from './scriptSfxMapper';

test('parseTimestampedScriptAndMapSfx extracts inline hex palette and visual motif', () => {
  const script = `
[00:00 - 00:08] স্বপ্নের রাজা: নিজের স্বপ্ন কন্ট্রোল করুন #00F5D4 #7B2CBF #FF2A85
[00:08 - 00:16] ব্রেইনের রিকভারি ও মেমরি #10B981 #38BDF8
[00:16 - 00:24] কমেন্ট ও ফলো করুন এখনই! #FFE600 #FF2E93
  `;

  const parsed = parseTimestampedScriptAndMapSfx({
    title: 'Dream Reel Test',
    prompt: 'Neon motion graphics',
    script,
    catalog: LEARNED_SFX_CATALOG,
  });

  assert.equal(parsed.scenes.length, 3);
  assert.equal(parsed.scenes[0].customPalette?.primary, '#00F5D4');
  assert.equal(parsed.scenes[0].customPalette?.secondary, '#7B2CBF');
  assert.equal(parsed.scenes[0].visualMotif, 'crown');
  assert.equal(parsed.scenes[1].visualMotif, 'brain');
  assert.equal(parsed.scenes[2].visualMotif, 'cta');
  assert.ok(!parsed.scenes[0].scriptText.includes('#00F5D4'));
});

test('generateVideoPlanStandalone falls back cleanly when no Gemini key is provided', async () => {
  const result = await generateVideoPlanStandalone({
    title: 'Fallback Video',
    prompt: 'Emerald AI workflow',
    script: `[0:00] Hook line with action!\n[0:05] Brain recovery step\n[0:10] Comment and follow for more!`,
    durationOverride: 15,
    catalog: LEARNED_SFX_CATALOG,
    apiKey: '',
  });

  assert.equal(result.engineMode, 'fallback');
  assert.equal(result.scenes.length, 3);
  assert.equal(result.duration, 15);
  assert.ok(result.sfxCues.length >= 3);
});

test('mergeGeminiPlanWithFallback validates Gemini JSON palettes, motifs, and catalog SFX keys', () => {
  const fallback = parseTimestampedScriptAndMapSfx({
    title: 'Test',
    prompt: 'Neon',
    script: '[0:00] Scene one\n[0:05] Scene two',
    durationOverride: 12,
    catalog: LEARNED_SFX_CATALOG,
  });

  const merged = mergeGeminiPlanWithFallback(
    {
      stylePreset: 'dark-neon',
      duration: 12,
      scenes: [
        {
          title: 'Opening Hook',
          start: 0,
          end: 6,
          scriptText: 'স্বপ্নের শুরু',
          captionChunks: ['স্বপ্নের', 'শুরু'],
          visualMotif: 'crown',
          palette: { bg: '#090B1A', primary: '#00F5D4', secondary: '#7B2CBF', accent: '#FF2A85' },
        },
        {
          title: 'Follow CTA',
          start: 6,
          end: 12,
          scriptText: 'ফলো করুন',
          visualMotif: 'cta',
        },
      ],
      sfxCues: [
        { timestamp: 0, sfxKey: 'Whoosh.mp3', volume: 0.9, sceneIndex: 0, tagReason: 'Intro' },
        { timestamp: 6, sfxKey: 'InvalidSfx.wav', volume: 0.8, sceneIndex: 1, tagReason: 'Fallback key' },
      ],
    },
    fallback,
    LEARNED_SFX_CATALOG
  );

  assert.equal(merged.scenes.length, 2);
  assert.equal(merged.scenes[0].customPalette?.primary, '#00F5D4');
  assert.equal(merged.scenes[0].visualMotif, 'crown');
  assert.equal(merged.sfxCues[0].sfxKey, 'Whoosh.mp3');
  assert.ok(LEARNED_SFX_CATALOG.some((c) => c.key === merged.sfxCues[1].sfxKey));
});
