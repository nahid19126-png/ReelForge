import {
  parseTimestampedScriptAndMapSfx,
  type ParsedScriptInput,
  type ParsedScriptResult,
} from './scriptSfxMapper';

export interface StandaloneVideoPlanResult extends ParsedScriptResult {
  engineMode: 'rule-based';
}

export async function generateVideoPlanStandalone(
  input: ParsedScriptInput
): Promise<StandaloneVideoPlanResult> {
  const parsed = parseTimestampedScriptAndMapSfx(input);
  return {
    ...parsed,
    engineMode: 'rule-based',
  };
}
