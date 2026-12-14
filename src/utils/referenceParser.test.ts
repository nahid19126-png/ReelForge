import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { parseReferenceSfxHtml } from './referenceParser';

test('parseReferenceSfxHtml extracts VO_SRC and all 17 SFXDATA tracks from reference HTML', () => {
  const htmlPath = path.resolve(
    process.cwd(),
    'public/assets/aistudio/tawba-reel-studio_sfx_006ef316.html'
  );
  const html = fs.readFileSync(htmlPath, 'utf8');
  const parsed = parseReferenceSfxHtml(html);

  assert.ok(parsed.voSrc && parsed.voSrc.startsWith('data:audio/'));
  assert.equal(Object.keys(parsed.sfxData).length, 17);
  assert.ok(parsed.sfxData['Whoosh.mp3']);
  assert.ok(parsed.sfxData['Correct 2_.mp3']);
  assert.deepEqual(parsed.defaultSceneStarts, [0, 9.57, 16.41, 28.1, 39.61, 58.13]);
});
