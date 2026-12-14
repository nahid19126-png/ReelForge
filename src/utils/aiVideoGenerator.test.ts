import assert from 'node:assert/strict';
import test from 'node:test';
import { LEARNED_SFX_CATALOG } from '../data/learnedReference';
import { generateVideoPlanStandalone } from './aiVideoGenerator';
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

test('generateVideoPlanStandalone generates scenes and mapped SFX locally via rule-based engine', async () => {
  const result = await generateVideoPlanStandalone({
    title: 'Local Rule-Based Video',
    prompt: 'Emerald workflow',
    script: `[0:00] Hook line with action!\n[0:05] Brain recovery step\n[0:10] Comment and follow for more!`,
    durationOverride: 15,
    catalog: LEARNED_SFX_CATALOG,
  });

  assert.equal(result.engineMode, 'rule-based');
  assert.equal(result.scenes.length, 3);
  assert.equal(result.duration, 15);
  assert.ok(result.sfxCues.length >= 3);
});
