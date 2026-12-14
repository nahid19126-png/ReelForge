export type BgMode = 'scene' | 'black' | 'green';

export type VisualStylePreset =
  | 'glass-grid'
  | 'dark-neon'
  | 'editorial-minimal'
  | 'ai-tutorial'
  | 'gold-serif';

export type SfxCategory =
  | 'transition'
  | 'pop'
  | 'click'
  | 'success'
  | 'glitch'
  | 'riser'
  | 'paper'
  | 'accent';

export interface SfxCatalogItem {
  key: string;
  label: string;
  category: SfxCategory;
  description: string;
  typicalUsage: string;
  defaultVolume: number;
  source: 'learned-html' | 'learned-pack' | 'custom';
  url?: string;
  aliases?: string[];
}

export interface ReferenceVideoAsset {
  id: string;
  filename: string;
  title: string;
  url: string;
  styleTag: VisualStylePreset;
  pacingSummary: string;
  learnedTechniques: string[];
}

export interface SceneBeat {
  id: string;
  timeOffsetRatio: number; // 0..1 within scene
  text: string;
  emphasisWords: string[];
  visualType: 'headline' | 'card' | 'bullet' | 'strike' | 'climax' | 'split';
}

export interface ScenePalette {
  bg: string;
  primary: string;
  secondary: string;
  accent: string;
  text?: string;
}

export interface SceneMediaAttachment {
  blobKey?: string;
  filename?: string;
  fitMode?: 'fullscreen' | 'pip' | 'split';
  scale?: number; // 0.5 to 2.0
  xOffset?: number; // -500 to 500
  yOffset?: number; // -500 to 500
  opacity?: number; // 0.1 to 1.0
  animationStyle?: 'bounce' | 'slide' | 'fade' | 'zoom';
}

export interface SceneOverrideSettings {
  customTitle?: string;
  customScriptText?: string;
  kineticCaptionsEnabled?: boolean;
  captionPosition?: 'top' | 'center' | 'bottom';
  captionFontSize?: number;
  motionSpeed?: number; // 0.5 to 2.0
  colorTint?: string; // hex
  media?: SceneMediaAttachment;
}

export interface SceneBlock {
  id: string;
  index: number;
  title: string;
  start: number;
  end: number;
  scriptText: string;
  presetId?:
    | 'tawba-s1'
    | 'tawba-s2'
    | 'tawba-s3'
    | 'tawba-s4'
    | 'tawba-s5'
    | 'tawba-s6'
    | 'lucid-s1'
    | 'lucid-s2'
    | 'lucid-s3'
    | 'lucid-s4'
    | 'lucid-s5'
    | 'lucid-s6'
    | 'lucid-s7'
    | 'pinterest-s1'
    | 'pinterest-s2'
    | 'pinterest-s3'
    | 'pinterest-s4'
    | 'pinterest-s5'
    | 'pinterest-s6'
    | 'pinterest-s7';
  stylePreset: VisualStylePreset;
  customPalette?: ScenePalette;
  visualMotif?: string;
  captionChunks?: string[];
  beats: SceneBeat[];
  overrides?: SceneOverrideSettings;
}

export interface SfxCue {
  id: string;
  sfxKey: string;
  timestamp: number; // absolute seconds
  volume: number; // 0..1
  sceneId: string;
  tagReason: string;
  scriptExcerpt: string;
  autoAssigned: boolean;
}

export interface RecordedOutput {
  id: string;
  filename: string;
  mimeType: string;
  createdAt: string;
  duration: number;
  width: number;
  height: number;
  fps: number;
  sizeBytes: number;
}

export interface VideoProject {
  id: string;
  folderName: string; // e.g., video-01_tawba-reel
  title: string;
  prompt: string;
  rawScript: string;
  stylePreset: VisualStylePreset;
  createdAt: string;
  updatedAt: string;
  duration: number;
  voiceoverName: string;
  voiceoverSourceType: 'url' | 'reference-html' | 'uploaded-blob' | 'none';
  voiceoverUrl?: string;
  scenes: SceneBlock[];
  defaultSceneStarts: number[];
  sfxCues: SfxCue[];
  recordedOutputs: RecordedOutput[];
}

export interface AudioMixState {
  masterMuted: boolean;
  masterVolume: number;
  voiceMuted: boolean;
  voiceVolume: number;
  sfxMuted: boolean;
  sfxVolume: number;
}

export type WorkspaceTab = 'home' | 'projects' | 'tools' | 'content' | 'profile';

export type FolderColorTone = 'mint' | 'sky' | 'lavender' | 'periwinkle' | 'amber';

export interface CustomFolder {
  id: string;
  name: string;
  colorTone: FolderColorTone;
  createdAt: string;
  sfxKeys: string[];
  notes?: string;
}

export interface EditorProfileMeta {
  displayName: string;
  shortName: string;
  roleTitle: string;
  bio: string;
}
