import eliminationAudioUrl from './assets/pawn-eliminated.mp3';
import bgMusicUrl from './assets/bg-music.mp3';

const BGM_BASE_VOLUME = 0.14;
const BGM_DUCK_FACTOR = 0.35;

// Web Audio API Synthesizer, Sample SFX & Ambient BGM Engine for Chakra
class AudioEngineManager {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private musicEnabled: boolean = true;
  private masterGain: GainNode | null = null;
  private volume: number = 1;
  private captureRawPromise: Promise<ArrayBuffer | null> | null = null;
  private captureBuffer: AudioBuffer | null = null;
  private captureDecodePromise: Promise<AudioBuffer | null> | null = null;
  private activeCaptureSource: AudioBufferSourceNode | null = null;
  private activeCaptureAudioEl: HTMLAudioElement | null = null;
  private bgmEl: HTMLAudioElement | null = null;
  private bgmStarted: boolean = false;
  private bgmDuckFactor: number = 1;
  private bgmDuckTimer: number | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.muted = localStorage.getItem('ludo-sound-muted') === 'true';
      this.musicEnabled = localStorage.getItem('ludo_music_enabled') !== 'false';
      const storedRaw = localStorage.getItem('ludo-sfx-volume');
      const stored = storedRaw === null ? 1 : Number(storedRaw);
      if (Number.isFinite(stored) && stored >= 0 && stored <= 1) this.volume = stored;

      void this.fetchCaptureRaw();

      const onUserGesture = () => {
        if (!this.muted && this.init()) {
          void this.ensureCaptureBuffer();
        }
        this.syncBgmState();
        if ((this.muted || !!this.ctx) && (!this.shouldPlayBgm() || this.bgmStarted)) {
          window.removeEventListener('pointerdown', onUserGesture);
          window.removeEventListener('touchstart', onUserGesture);
          window.removeEventListener('keydown', onUserGesture);
        }
      };
      window.addEventListener('pointerdown', onUserGesture, { passive: true });
      window.addEventListener('touchstart', onUserGesture, { passive: true });
      window.addEventListener('keydown', onUserGesture, { passive: true });

      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
          this.syncBgmState();
        });
      }
    }
  }

  /** Single master bus so the volume slider affects every synthesized sound. */
  private getOutput(): GainNode {
    if (!this.ctx) throw new Error('audio context is not initialised');
    if (!this.masterGain) {
      this.masterGain = this.ctx.createGain();
      this.masterGain.connect(this.ctx.destination);
    }
    this.masterGain.gain.value = this.muted ? 0 : this.volume;
    return this.masterGain;
  }

  public getVolume(): number {
    return this.volume;
  }

  public setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 1));
    if (typeof window !== 'undefined') {
      localStorage.setItem('ludo-sfx-volume', String(this.volume));
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.01);
    }
    if (this.activeCaptureAudioEl) {
      this.activeCaptureAudioEl.volume = this.muted ? 0 : this.volume;
    }
    if (this.bgmEl) {
      this.bgmEl.volume = this.computeBgmVolume();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (typeof window !== 'undefined') {
      localStorage.setItem('ludo_music_enabled', String(enabled));
    }
    this.syncBgmState();
  }

  public toggleMusic(): boolean {
    this.setMusicEnabled(!this.musicEnabled);
    return this.musicEnabled;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (typeof window !== 'undefined') {
      localStorage.setItem('ludo-sound-muted', String(muted));
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.01);
    }
    if (this.activeCaptureAudioEl) {
      this.activeCaptureAudioEl.volume = muted ? 0 : this.volume;
      if (muted) {
        this.activeCaptureAudioEl.pause();
      }
    }
    this.syncBgmState();
  }

  private computeBgmVolume(): number {
    if (this.muted || !this.musicEnabled) return 0;
    return Math.max(0, Math.min(1, this.volume * BGM_BASE_VOLUME * this.bgmDuckFactor));
  }

  private shouldPlayBgm(): boolean {
    return (
      !this.muted &&
      this.musicEnabled &&
      (typeof document === 'undefined' || document.visibilityState !== 'hidden')
    );
  }

  private syncBgmState(): void {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return;
    if (!this.shouldPlayBgm()) {
      if (this.bgmEl && !this.bgmEl.paused) {
        this.bgmEl.pause();
      }
      if (this.bgmEl) {
        this.bgmEl.volume = 0;
      }
      return;
    }

    if (!this.bgmEl) {
      const audio = new Audio(bgMusicUrl);
      audio.loop = true;
      audio.preload = 'metadata';
      audio.setAttribute('data-bgm', 'true');
      this.bgmEl = audio;
    }

    this.bgmEl.volume = this.computeBgmVolume();
    if (this.bgmEl.paused) {
      void this.bgmEl
        .play()
        .then(() => {
          this.bgmStarted = true;
        })
        .catch(() => {
          // Will start on next user gesture.
        });
    }
  }

  private duckBgm(durationMs: number): void {
    if (typeof window === 'undefined') return;
    this.bgmDuckFactor = BGM_DUCK_FACTOR;
    if (this.bgmEl) {
      this.bgmEl.volume = this.computeBgmVolume();
    }
    if (this.bgmDuckTimer) {
      window.clearTimeout(this.bgmDuckTimer);
    }
    this.bgmDuckTimer = window.setTimeout(() => {
      this.bgmDuckTimer = null;
      this.bgmDuckFactor = 1;
      if (this.bgmEl) {
        this.bgmEl.volume = this.computeBgmVolume();
      }
    }, durationMs);
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private init(): boolean {
    if (this.muted) return false;
    if (typeof window === 'undefined') return false;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return !!this.ctx;
  }

  /**
   * Sound effect: Token hopping along track cells
   */
  public playHop(): void {
    if (!this.init() || !this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(540, this.ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.14);
    osc.connect(gain);
    gain.connect(this.getOutput());
    osc.start();
    osc.stop(this.ctx.currentTime + 0.14);
  }

  /**
   * Sound effect: Token exiting home base on roll of 6
   */
  public playExit(): void {
    if (!this.init() || !this.ctx) return;
    const now = this.ctx.currentTime;
    [440, 554, 659].forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      gain.gain.setValueAtTime(0.18, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.2);
      osc.connect(gain);
      gain.connect(this.getOutput());
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.22);
    });
  }

  /**
   * Sound effect: Rolling a 6 or bonus roll
   */
  public playSix(): void {
    if (!this.init() || !this.ctx) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const start = now + idx * 0.08;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.2, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.3);
      osc.connect(gain);
      gain.connect(this.getOutput());
      osc.start(start);
      osc.stop(start + 0.32);
    });
  }

  /**
   * Sound effect: Capturing an opponent token
   */
  public playStrike(): void {
    if (!this.init() || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(70, now + 0.25);
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(this.getOutput());
    osc.start(now);
    osc.stop(now + 0.28);
  }

  /**
   * Sound effect: Safe landing or star cell
   */
  public playLand(): void {
    if (!this.init() || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.15);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(this.getOutput());
    osc.start(now);
    osc.stop(now + 0.2);
  }

  /**
   * Sound effect: Tumbling dice roll
   */
  public playDiceRoll(): void {
    if (!this.init() || !this.ctx) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 5; i++) {
      const t = now + i * 0.07;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(180 + Math.random() * 120, t);
      osc.frequency.exponentialRampToValueAtTime(60, t + 0.06);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.connect(gain);
      gain.connect(this.getOutput());
      osc.start(t);
      osc.stop(t + 0.06);
    }
  }

  /**
   * Sound effect: Match victory fanfare
   */
  public playVictory(): void {
    if (!this.init() || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const start = now + idx * 0.18;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.25, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
      osc.connect(gain);
      gain.connect(this.getOutput());
      osc.start(start);
      osc.stop(start + 0.45);
    });
  }

  /**
   * Sound effect: Turn timeout notification
   */
  public playTimeout(): void {
    if (!this.init() || !this.ctx) return;
    const now = this.ctx.currentTime;
    // Descending two-tone buzzer
    [320, 220].forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      const start = now + idx * 0.14;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.18, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.12);
      osc.connect(gain);
      gain.connect(this.getOutput());
      osc.start(start);
      osc.stop(start + 0.12);
    });
  }

  /**
   * Sound effect: Subtle timer warning tick when <= 5s
   */
  public playWarningTick(): void {
    if (!this.init() || !this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, this.ctx.currentTime);
    gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.05);
    osc.connect(gain);
    gain.connect(this.getOutput());
    osc.start();
    osc.stop(this.ctx.currentTime + 0.05);
  }

  // Convenience aliases for event-driven audio triggers
  public playMove(): void {
    this.playHop();
  }

  public playDeploy(): void {
    this.playExit();
  }

  private fetchCaptureRaw(): Promise<ArrayBuffer | null> {
    if (this.captureRawPromise) return this.captureRawPromise;
    if (typeof window === 'undefined' || typeof fetch !== 'function') {
      return Promise.resolve(null);
    }
    this.captureRawPromise = fetch(eliminationAudioUrl)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((buf) => {
        if (!buf) this.captureRawPromise = null;
        return buf;
      })
      .catch(() => {
        this.captureRawPromise = null;
        return null;
      });
    return this.captureRawPromise;
  }

  private ensureCaptureBuffer(): Promise<AudioBuffer | null> {
    if (this.captureBuffer) return Promise.resolve(this.captureBuffer);
    if (!this.ctx) return Promise.resolve(null);
    if (this.captureDecodePromise) return this.captureDecodePromise;

    const ctx = this.ctx;
    this.captureDecodePromise = this.fetchCaptureRaw()
      .then((raw) => (raw ? ctx.decodeAudioData(raw.slice(0)) : null))
      .then((decoded) => {
        if (decoded) {
          this.captureBuffer = decoded;
        } else {
          this.captureDecodePromise = null;
        }
        return decoded;
      })
      .catch(() => {
        this.captureDecodePromise = null;
        return null;
      });

    return this.captureDecodePromise;
  }

  private stopActiveCapture(): void {
    if (this.activeCaptureSource) {
      try {
        this.activeCaptureSource.stop();
        this.activeCaptureSource.disconnect();
      } catch {
        // Ignore already-stopped source nodes.
      }
      this.activeCaptureSource = null;
    }
    if (this.activeCaptureAudioEl) {
      this.activeCaptureAudioEl.pause();
      this.activeCaptureAudioEl.currentTime = 0;
    }
  }

  private playCaptureBuffer(buffer: AudioBuffer): boolean {
    if (!this.ctx) return false;
    try {
      this.stopActiveCapture();
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      const gain = this.ctx.createGain();
      gain.gain.value = 0.95;
      source.connect(gain);
      gain.connect(this.getOutput());
      this.activeCaptureSource = source;
      source.onended = () => {
        if (this.activeCaptureSource === source) {
          this.activeCaptureSource = null;
        }
        gain.disconnect();
      };
      source.start(0);
      return true;
    } catch {
      return false;
    }
  }

  private playCaptureAudioElement(): void {
    if (typeof Audio === 'undefined') {
      this.playStrike();
      return;
    }
    this.stopActiveCapture();
    const audio = this.activeCaptureAudioEl ?? new Audio(eliminationAudioUrl);
    this.activeCaptureAudioEl = audio;
    audio.volume = this.muted ? 0 : this.volume;
    audio.currentTime = 0;
    void audio.play().catch((err: unknown) => {
      const name = err && typeof err === 'object' && 'name' in err ? String((err as { name?: string }).name) : '';
      if (name !== 'NotAllowedError') {
        this.playStrike();
      }
    });
  }

  public playCapture(): void {
    if (this.muted) return;
    this.duckBgm(1800);
    const ready = this.init();
    if (ready && this.ctx && this.captureBuffer && this.playCaptureBuffer(this.captureBuffer)) {
      return;
    }
    if (ready && this.ctx) {
      void this.ensureCaptureBuffer();
    }
    this.playCaptureAudioElement();
  }

  public playHome(): void {
    this.playLand();
  }

  public playWin(): void {
    if (!this.muted) this.duckBgm(1400);
    this.playVictory();
  }
}

export const AudioEngine = new AudioEngineManager();
