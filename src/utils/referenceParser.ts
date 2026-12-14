export interface ParsedReferenceHtml {
  voSrc: string | null;
  sfxData: Record<string, string>;
  defaultSceneStarts: number[];
  totalDuration: number;
  cuePatternCount: number;
}

export function parseReferenceSfxHtml(html: string): ParsedReferenceHtml {
  // Extract VO_SRC="..."
  let voSrc: string | null = null;
  const voMatch = html.match(/const\s+VO_SRC\s*=\s*["']([^"']+)["']/);
  if (voMatch) {
    voSrc = voMatch[1];
  }

  // Extract SFXDATA={...}
  let sfxData: Record<string, string> = {};
  const sfxStart = html.indexOf('const SFXDATA=');
  if (sfxStart >= 0) {
    const braceStart = html.indexOf('{', sfxStart);
    const braceEnd = html.indexOf('};', braceStart);
    if (braceStart >= 0 && braceEnd > braceStart) {
      const jsonStr = html.slice(braceStart, braceEnd + 1);
      try {
        sfxData = JSON.parse(jsonStr) as Record<string, string>;
      } catch {
        const entryRegex = /["']([^"']+)["']\s*:\s*["']([^"']+)["']/g;
        let m: RegExpExecArray | null;
        while ((m = entryRegex.exec(jsonStr)) !== null) {
          sfxData[m[1]] = m[2];
        }
      }
    }
  }

  // Extract DEF=[...]
  let defaultSceneStarts = [0, 9.57, 16.41, 28.1, 39.61, 58.13];
  const defMatch = html.match(/const\s+DEF\s*=\s*\[([^\]]+)\]/);
  if (defMatch) {
    const nums = defMatch[1]
      .split(',')
      .map((s) => parseFloat(s.trim()))
      .filter((n) => Number.isFinite(n));
    if (nums.length > 0) {
      defaultSceneStarts = nums;
    }
  }

  // Extract TOTAL=...
  let totalDuration = 68.16;
  const totalMatch = html.match(/let\s+TOTAL\s*=\s*([0-9.]+)/);
  if (totalMatch) {
    const parsed = parseFloat(totalMatch[1]);
    if (Number.isFinite(parsed) && parsed > 0) {
      totalDuration = parsed;
    }
  }

  const cueMatches = html.match(/const\s+CUES\s*=\s*\[([\s\S]*?)\];/);
  let cuePatternCount = 29;
  if (cueMatches) {
    const inner = cueMatches[1];
    const pairs = inner.match(/\[[0-9]+,/g);
    if (pairs) cuePatternCount = pairs.length;
  }

  return {
    voSrc,
    sfxData,
    defaultSceneStarts,
    totalDuration,
    cuePatternCount,
  };
}
