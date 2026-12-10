import eliminationAudioUrl from './assets/pawn-eliminated.mp3';
import bgMusicUrl from './assets/bg-music.mp3';
import winterBgMusicUrl from './assets/winter-bg-music.mp3';

const BGM_BASE_VOLUME = 0.14;
const WINTER_BGM_BASE_VOLUME = 0.11;
const BGM_DUCK_FACTOR = 0.35;

// Web Audio API Synthesizer, Sample SFX & Ambient BGM Engine for Chakra
class AudioEngineManager {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private musicEnabled: boolean = true;
  private winterChimesEnabled: boolean = true;
  private seasonalWinterActive: boolean = true;
  private masterGain: GainNode | null = null;
  private volume: number = 1;
  private captureRawPromise: Promise<ArrayBuffer | null> | null = null;
  private captureBuffer: AudioBuffer | null = null;
  private captureDecodePromise: Promise<AudioBuffer | null> | null = null;
  private activeCaptureSource: AudioBufferSourceNode | null = null;
  private activeCaptureAudioEl: HTMLAudioElement | null = null;
  private bgmEl: HTMLAudioElement | null = null;
  private currentBgmTrack: 'classic' | 'winter' | null = null;
  private bgmStarted: boolean = false;
  private bgmDuckFactor: number = 1;
  private bgmDuckTimer: number | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.muted = localStorage.getItem('ludo-sound-muted') === 'true';
      this.musicEnabled = localStorage.getItem('ludo_music_enabled') !== 'false';
      this.winterChimesEnabled = localStorage.getItem('ludo_winter_chimes_enabled') !== 'false';
      this.seasonalWinterActive = localStorage.getItem('chakra_seasonal_edition') !== 'classic';
      const storedRaw = localStorage.getItem('ludo-sfx-volume');
      const stored = storedRaw === null ? 1 : Number(storedRaw);
      if (Number.isFinite(stored) && stored >= 0 && stored <= 1) this.volume = stored;

      if (!this.muted) {
        void this.fetchCaptureRaw();
      }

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
          if (document.visibilityState === 'visible' && !this.muted && this.ctx) {
            const state = this.ctx.state as string;
            if (state === 'suspended' || state === 'interrupted') {
              void this.ctx.resume().catch(() => {});
            }
          }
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

  public isWinterChimesEnabled(): boolean {
    return this.winterChimesEnabled;
  }

  public setWinterChimesEnabled(enabled: boolean): void {
    this.winterChimesEnabled = enabled;
    if (typeof window !== 'undefined') {
      localStorage.setItem('ludo_winter_chimes_enabled', String(enabled));
    }
  }

  public toggleWinterChimes(): boolean {
    const next = !this.winterChimesEnabled;
    this.setWinterChimesEnabled(next);
    if (next && this.seasonalWinterActive && !this.muted) {
      this.playWinterChime(1760, 0.08, 0.24);
    }
    return next;
  }

  public setSeasonalEdition(edition: 'classic' | 'winter'): void {
    const nextWinter = edition === 'winter';
    const changed = this.seasonalWinterActive !== nextWinter;
    this.seasonalWinterActive = nextWinter;
    if (changed) {
      this.syncBgmState();
    }
  }

  private shouldPlayWinterChime(): boolean {
    return !this.muted && this.seasonalWinterActive && this.winterChimesEnabled;
  }

  private playWinterChime(freq: number, peakGain = 0.05, dur = 0.22, delaySec = 0): void {
    if (!this.shouldPlayWinterChime() || !this.init() || !this.ctx) return;
    const start = this.ctx.currentTime + delaySec;
    const bell = this.ctx.createOscillator();
    const sparkle = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    bell.type = 'sine';
    sparkle.type = 'triangle';
    bell.frequency.setValueAtTime(freq, start);
    sparkle.frequency.setValueAtTime(freq * 1.5, start);
    gain.gain.setValueAtTime(0.0005, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0005, start + dur);
    bell.connect(gain);
    sparkle.connect(gain);
    gain.connect(this.getOutput());
    bell.start(start);
    sparkle.start(start);
    bell.stop(start + dur + 0.02);
    sparkle.stop(start + dur + 0.02);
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
    const base = this.seasonalWinterActive ? WINTER_BGM_BASE_VOLUME : BGM_BASE_VOLUME;
    return Math.max(0, Math.min(1, this.volume * base * this.bgmDuckFactor));
  }

  private getTargetBgmUrl(): string {
    return this.seasonalWinterActive ? winterBgMusicUrl : bgMusicUrl;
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
    const desiredTrack: 'classic' | 'winter' = this.seasonalWinterActive ? 'winter' : 'classic';
    const targetUrl = this.getTargetBgmUrl();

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
      const audio = new Audio(targetUrl);
      audio.loop = true;
      audio.preload = 'metadata';
      audio.setAttribute('data-bgm', 'true');
      audio.setAttribute('data-bgm-track', desiredTrack);
      this.bgmEl = audio;
      this.currentBgmTrack = desiredTrack;
    } else if (this.currentBgmTrack !== desiredTrack) {
      if (!this.bgmEl.paused) {
        this.bgmEl.pause();
      }
      this.bgmEl.src = targetUrl;
      this.bgmEl.load();
      this.bgmEl.currentTime = 0;
      this.bgmEl.setAttribute('data-bgm-track', desiredTrack);
      this.currentBgmTrack = desiredTrack;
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
    if (this.ctx) {
      const state = this.ctx.state as string;
      if (state === 'suspended' || state === 'interrupted') {
        void this.ctx.resume().catch(() => {});
      }
    }
    return !!this.ctx;
  }

  /**
   * Sound effect: Crisp wooden pawn tap hopping across cells
   */
  public playHop(): void {
    if (!this.init() || !this.ctx) return;
    const now = this.ctx.currentTime;
    // Warm wooden body resonance + crisp ceramic click transient
    const body = this.ctx.createOscillator();
    const click = this.ctx.createOscillator();
    const bodyGain = this.ctx.createGain();
    const clickGain = this.ctx.createGain();

    body.type = 'sine';
    body.frequency.setValueAtTime(240, now);
    body.frequency.exponentialRampToValueAtTime(420, now + 0.055);
    body.frequency.exponentialRampToValueAtTime(190, now + 0.11);
    bodyGain.gain.setValueAtTime(0.18, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.115);

    click.type = 'triangle';
    click.frequency.setValueAtTime(980, now);
    click.frequency.exponentialRampToValueAtTime(480, now + 0.032);
    clickGain.gain.setValueAtTime(0.11, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    body.connect(bodyGain);
    click.connect(clickGain);
    bodyGain.connect(this.getOutput());
    clickGain.connect(this.getOutput());
    body.start(now);
    click.start(now);
    body.stop(now + 0.12);
    click.stop(now + 0.04);
    this.playWinterChime(1975.5, 0.036, 0.09);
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
    if (this.shouldPlayWinterChime()) {
      this.playWinterChime(1567.98, 0.055, 0.24, 0.04);
      this.playWinterChime(2093.0, 0.06, 0.3, 0.14);
    }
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
    if (this.shouldPlayWinterChime()) {
      this.playWinterChime(1318.5, 0.05, 0.2, 0.02);
      this.playWinterChime(1975.5, 0.055, 0.26, 0.09);
    }
  }

  /**
   * Sound effect: Layered ivory dice clatter & wooden rattle
   */
  public playDiceRoll(): void {
    if (!this.init() || !this.ctx) return;
    const now = this.ctx.currentTime;
    const offsets = [0, 0.045, 0.095, 0.15, 0.21, 0.275, 0.345, 0.42];
    offsets.forEach((offset, idx) => {
      if (!this.ctx) return;
      const t = now + offset;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(750 + idx * 90 + Math.random() * 240, t);
      filter.Q.setValueAtTime(2.6, t);

      const osc = this.ctx.createOscillator();
      const thud = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(360 + Math.random() * 240, t);
      osc.frequency.exponentialRampToValueAtTime(110, t + 0.045);

      thud.type = 'sine';
      thud.frequency.setValueAtTime(150 + idx * 10, t);
      thud.frequency.exponentialRampToValueAtTime(68, t + 0.05);

      const amp = Math.max(0.05, 0.19 - idx * 0.014);
      gain.gain.setValueAtTime(amp, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.052);

      osc.connect(filter);
      thud.connect(filter);
      filter.connect(gain);
      gain.connect(this.getOutput());
      osc.start(t);
      thud.start(t);
      osc.stop(t + 0.055);
      thud.stop(t + 0.055);
    });
    if (this.shouldPlayWinterChime()) {
      this.playWinterChime(1760, 0.034, 0.12, 0.03);
      this.playWinterChime(2349.3, 0.03, 0.14, 0.22);
    }
  }

  /**
   * Sound effect: Royal Chakra palace victory chord fanfare
   */
  public playVictory(): void {
    if (!this.init() || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.duckBgm(2600);
    const fanfare = [
      { freq: 523.25, delay: 0, dur: 0.34, vol: 0.18 },
      { freq: 659.25, delay: 0.12, dur: 0.34, vol: 0.18 },
      { freq: 783.99, delay: 0.24, dur: 0.42, vol: 0.2 },
      { freq: 1046.5, delay: 0.38, dur: 0.72, vol: 0.22 },
      { freq: 523.25, delay: 0.38, dur: 0.72, vol: 0.12 },
      { freq: 783.99, delay: 0.38, dur: 0.72, vol: 0.12 },
    ];
    fanfare.forEach((n) => {
      if (!this.ctx) return;
      const start = now + n.delay;
      const osc = this.ctx.createOscillator();
      const harm = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      harm.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, start);
      harm.frequency.setValueAtTime(n.freq * 1.5, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(n.vol, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + n.dur);
      osc.connect(gain);
      harm.connect(gain);
      gain.connect(this.getOutput());
      osc.start(start);
      harm.start(start);
      osc.stop(start + n.dur + 0.02);
      harm.stop(start + n.dur + 0.02);
    });
    if (this.shouldPlayWinterChime()) {
      this.playWinterChime(1567.98, 0.06, 0.35, 0.1);
      this.playWinterChime(2093.0, 0.065, 0.42, 0.26);
      this.playWinterChime(2637.02, 0.07, 0.55, 0.42);
    }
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
    if (this.shouldPlayWinterChime()) {
      this.playWinterChime(2217.46, 0.055, 0.18, 0);
      this.playWinterChime(1661.22, 0.05, 0.24, 0.07);
    }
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
