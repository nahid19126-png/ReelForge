import type { AudioMixState, SfxCatalogItem } from '../types/studio';

function base64DataUriToArrayBuffer(dataUri: string): ArrayBuffer {
  const idx = dataUri.indexOf(',');
  const b64 = idx >= 0 ? dataUri.slice(idx + 1) : dataUri;
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function normalizeSfxName(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\.[a-z0-9]{2,4}$/i, '')
    .replace(/_[0-9a-f]{8}$/i, '')
    .replace(/[^a-z0-9]+/g, '');
}

const KNOWN_FILENAME_ALIASES: Record<string, string> = {
  zoom3: 'UI Long Zoom.wav',
  japaneseuibutton4: 'Menu Button.mp3',
  japanesebutton5: 'Menu Notification.mp3',
  glitchsoundsfxbyapan: 'Digital TV Glitch 3.mp3',
  peparclose: 'Paper Flip 01.wav',
  pepar2: 'Paper Crumple 03.wav',
};

export class StudioAudioEngine {
  private ctx: AudioContext | null = null;
  private dst: MediaStreamAudioDestinationNode | null = null;
  private masterGain: GainNode | null = null;
  private voiceGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private audioEl: HTMLAudioElement;
  private mediaSourceConnected = false;
  private sfxBuffers: Record<string, AudioBuffer> = {};
  private aliasToKey: Record<string, string> = { ...KNOWN_FILENAME_ALIASES };
  private mixState: AudioMixState = {
    masterMuted: false,
    masterVolume: 1,
    voiceMuted: false,
    voiceVolume: 1,
    sfxMuted: false,
    sfxVolume: 0.78,
  };
  private currentVoUrl: string | null = null;
  private onMetadataDuration?: (duration: number) => void;
  private onVoEnded?: () => void;

  constructor() {
    this.audioEl = new Audio();
    this.audioEl.preload = 'auto';
    this.audioEl.crossOrigin = 'anonymous';
    this.audioEl.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(this.audioEl.duration) && this.audioEl.duration > 0.5) {
        this.onMetadataDuration?.(this.audioEl.duration);
      }
    });
    this.audioEl.addEventListener('ended', () => {
      this.onVoEnded?.();
    });
  }

  public setCallbacks(
    onMetadataDuration: (duration: number) => void,
    onVoEnded?: () => void
  ): void {
    this.onMetadataDuration = onMetadataDuration;
    this.onVoEnded = onVoEnded;
  }

  public registerCatalogAliases(catalog: SfxCatalogItem[]): void {
    for (const item of catalog) {
      this.aliasToKey[normalizeSfxName(item.key)] = item.key;
      this.aliasToKey[normalizeSfxName(item.label)] = item.key;
      if (item.aliases) {
        for (const alias of item.aliases) {
          this.aliasToKey[normalizeSfxName(alias)] = item.key;
        }
      }
    }
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      this.dst = this.ctx.createMediaStreamDestination();
      this.masterGain = this.ctx.createGain();
      this.voiceGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.voiceGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.masterGain.connect(this.dst);

      if (!this.mediaSourceConnected) {
        try {
          const srcNode = this.ctx.createMediaElementSource(this.audioEl);
          srcNode.connect(this.voiceGain);
          this.mediaSourceConnected = true;
        } catch {
          // Safe ignore if browser blocks multiple connections
        }
      }
      this.applyMixGains();
    }
    return this.ctx;
  }

  public async resume(): Promise<void> {
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
  }

  public setMixState(next: AudioMixState): void {
    this.mixState = next;
    this.applyMixGains();
  }

  private applyMixGains(): void {
    if (!this.masterGain || !this.voiceGain || !this.sfxGain) return;
    this.masterGain.gain.value = this.mixState.masterMuted ? 0 : this.mixState.masterVolume;
    this.voiceGain.gain.value = this.mixState.voiceMuted ? 0 : this.mixState.voiceVolume;
    this.sfxGain.gain.value = this.mixState.sfxMuted ? 0 : this.mixState.sfxVolume;
  }

  public async loadSfxFromDataMap(sfxData: Record<string, string>): Promise<string[]> {
    const ctx = this.ensureContext();
    const loaded: string[] = [];
    await Promise.all(
      Object.entries(sfxData).map(async ([key, dataUri]) => {
        this.aliasToKey[normalizeSfxName(key)] = key;
        if (this.sfxBuffers[key]) {
          loaded.push(key);
          return;
        }
        try {
          const arr = base64DataUriToArrayBuffer(dataUri);
          const decoded = await ctx.decodeAudioData(arr);
          this.sfxBuffers[key] = decoded;
          loaded.push(key);
        } catch {
          // Fallback synth will still handle playback
        }
      })
    );
    return loaded;
  }

  public async loadSfxFromUrls(
    items: SfxCatalogItem[],
    onProgress?: (readyCount: number) => void
  ): Promise<void> {
    const ctx = this.ensureContext();
    this.registerCatalogAliases(items);
    const pending = items.filter((item) => item.url && !this.sfxBuffers[item.key]);
    const concurrency = 4;
    let cursor = 0;

    const worker = async () => {
      while (cursor < pending.length) {
        const item = pending[cursor++];
        if (!item.url || this.sfxBuffers[item.key]) continue;
        try {
          const res = await fetch(item.url);
          if (!res.ok) continue;
          const arr = await res.arrayBuffer();
          const decoded = await ctx.decodeAudioData(arr);
          this.sfxBuffers[item.key] = decoded;
          onProgress?.(this.getReadySfxCount());
        } catch {
          // Ignore unreadable audio file; synth fallback stays active
        }
      }
    };

    await Promise.all(Array.from({ length: concurrency }, () => worker()));
  }

  public async loadCustomSfxBlob(key: string, blob: Blob): Promise<boolean> {
    const ctx = this.ensureContext();
    try {
      const arr = await blob.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arr);
      this.sfxBuffers[key] = decoded;
      const mapped = this.aliasToKey[normalizeSfxName(key)];
      if (mapped && !this.sfxBuffers[mapped]) {
        this.sfxBuffers[mapped] = decoded;
      }
      return true;
    } catch {
      return false;
    }
  }

  public getReadySfxCount(): number {
    return Object.keys(this.sfxBuffers).length;
  }

  private resolveBuffer(key: string): AudioBuffer | undefined {
    if (this.sfxBuffers[key]) return this.sfxBuffers[key];
    const norm = normalizeSfxName(key);
    const aliasKey = this.aliasToKey[norm];
    if (aliasKey && this.sfxBuffers[aliasKey]) return this.sfxBuffers[aliasKey];
    const fuzzyEntry = Object.entries(this.sfxBuffers).find(([k]) => {
      const nk = normalizeSfxName(k);
      return nk === norm || nk.includes(norm) || norm.includes(nk);
    });
    return fuzzyEntry?.[1];
  }

  public setVoiceoverSource(src: string | null, isObjectUrl = false): void {
    this.ensureContext();
    if (this.currentVoUrl && this.currentVoUrl.startsWith('blob:')) {
      URL.revokeObjectURL(this.currentVoUrl);
    }
    this.audioEl.pause();
    if (!src) {
      this.currentVoUrl = null;
      this.audioEl.removeAttribute('src');
      this.audioEl.load();
      return;
    }
    this.currentVoUrl = isObjectUrl ? src : null;
    this.audioEl.src = src;
    this.audioEl.load();
  }

  public hasVoiceover(): boolean {
    return Boolean(this.audioEl.getAttribute('src'));
  }

  public async play(speed: number, atTime: number): Promise<void> {
    await this.resume();
    if (this.hasVoiceover()) {
      try {
        if (Math.abs(this.audioEl.currentTime - atTime) > 0.12) {
          this.audioEl.currentTime = atTime;
        }
        this.audioEl.playbackRate = speed;
        await this.audioEl.play();
      } catch {
        // Animation clock continues cleanly if no audio source or autoplay gated
      }
    }
  }

  public pause(): void {
    this.audioEl.pause();
  }

  public setSpeed(speed: number): void {
    this.audioEl.playbackRate = speed;
  }

  public seek(time: number): void {
    if (!this.hasVoiceover()) return;
    try {
      this.audioEl.currentTime = Math.max(0, time);
    } catch {
      // Ignore while metadata loading
    }
  }

  public getSynchronizedTime(): number | null {
    if (
      this.hasVoiceover() &&
      !this.audioEl.paused &&
      !this.audioEl.ended &&
      this.audioEl.readyState > 1
    ) {
      return this.audioEl.currentTime;
    }
    return null;
  }

  public triggerSfx(key: string, volume = 0.85): void {
    if (this.mixState.masterMuted || this.mixState.sfxMuted) return;
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const buf = this.resolveBuffer(key);
    if (buf && this.sfxGain) {
      const source = ctx.createBufferSource();
      const g = ctx.createGain();
      source.buffer = buf;
      g.gain.value = Math.max(0, Math.min(1.5, volume));
      source.connect(g);
      g.connect(this.sfxGain);
      source.start();
      return;
    }
    this.synthFallback(key, volume);
  }

  private synthFallback(key: string, v: number): void {
    const ctx = this.ensureContext();
    if (!this.sfxGain) return;
    const t = ctx.currentTime;
    const g = ctx.createGain();
    g.connect(this.sfxGain);
    const lower = key.toLowerCase();

    const makeNoise = (d: number) => {
      const b = ctx.createBuffer(1, ctx.sampleRate * d, ctx.sampleRate);
      const a = b.getChannelData(0);
      for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
      const s = ctx.createBufferSource();
      s.buffer = b;
      return s;
    };

    const env = (d: number, pk: number) => {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, pk * v), t + d * 0.3);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    };

    if (/whoo|woos|swoosh|paper|page|pepar|zoom/.test(lower)) {
      const n = makeNoise(0.7);
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(300, t);
      f.frequency.exponentialRampToValueAtTime(3200, t + 0.6);
      env(0.65, 0.55);
      n.connect(f);
      f.connect(g);
      n.start(t);
      return;
    }

    const osc = ctx.createOscillator();
    osc.connect(g);
    if (/riser|charg|countdown/.test(lower)) {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, t);
      osc.frequency.exponentialRampToValueAtTime(1400, t + 1.4);
      env(1.5, 0.22);
    } else if (/glitch|slash|alarm|shock/.test(lower)) {
      osc.type = 'square';
      for (let i = 0; i < 8; i++) {
        osc.frequency.setValueAtTime(200 + Math.random() * 1800, t + i * 0.05);
      }
      env(0.4, 0.25);
    } else if (/correct|bell|cheer|gold|cash|money/.test(lower)) {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, t);
      osc.frequency.setValueAtTime(990, t + 0.12);
      env(0.6, 0.5);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(700, t);
      osc.frequency.exponentialRampToValueAtTime(160, t + 0.12);
      env(0.15, 0.65);
    }
    osc.start(t);
    osc.stop(t + 1.65);
  }

  public getRecordingAudioTracks(): MediaStreamTrack[] {
    this.ensureContext();
    return this.dst ? this.dst.stream.getAudioTracks() : [];
  }
}
