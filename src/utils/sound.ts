// Procedural Web Audio API sound effects + looping CheckmateX Theme music

const BASE_PATH =
  typeof import.meta !== 'undefined' &&
  import.meta.env &&
  import.meta.env.BASE_URL
    ? import.meta.env.BASE_URL
    : './';
const THEME_MUSIC_URL = `${BASE_PATH}assets/aistudio/CheckmateX_Theme.mp3`;

class SoundManager {
  private ctx: AudioContext | null = null;
  private bgm: HTMLAudioElement | null = null;
  private _muted: boolean = false;
  private _musicPlaying: boolean = false;
  private interactionBound: boolean = false;

  constructor() {
    if (typeof window !== 'undefined') {
      this.initBgm();
      this.bindUnlockListeners();
    }
  }

  private initBgm() {
    if (this.bgm || typeof window === 'undefined') return;
    try {
      const audio = new Audio(THEME_MUSIC_URL);
      let triedFallback = false;
      audio.loop = true;
      audio.volume = 0.45;
      audio.preload = 'auto';
      audio.addEventListener('error', () => {
        if (!triedFallback) {
          triedFallback = true;
          audio.src = './public/assets/aistudio/CheckmateX_Theme.mp3';
          if (!this._muted) {
            audio.play().catch(() => {});
          }
        }
      });
      audio.addEventListener('play', () => {
        this._musicPlaying = true;
      });
      audio.addEventListener('pause', () => {
        this._musicPlaying = false;
      });
      this.bgm = audio;
    } catch {
      // Ignore audio element initialization errors
    }
  }

  private bindUnlockListeners() {
    if (this.interactionBound || typeof window === 'undefined') return;
    this.interactionBound = true;

    const unlock = () => {
      if (!this._muted) {
        this.ensureMusicPlaying();
      }
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('touchstart', unlock);
    };

    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
  }

  public get muted(): boolean {
    return this._muted;
  }

  public set muted(val: boolean) {
    this._muted = val;
    this.initBgm();
    if (this.bgm) {
      this.bgm.muted = val;
      if (val) {
        this.bgm.pause();
      } else {
        this.bgm.play().catch(() => {});
      }
    }
  }

  public get isMusicPlaying(): boolean {
    return Boolean(this.bgm && !this.bgm.paused && !this._muted);
  }

  public ensureMusicPlaying() {
    if (this._muted) return;
    this.initBgm();
    if (this.bgm && this.bgm.paused) {
      this.bgm.muted = false;
      this.bgm.play().catch(() => {});
    }
  }

  private getContext(): AudioContext | null {
    if (this._muted) return null;
    this.ensureMusicPlaying();
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public playPickup() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(580, now + 0.09);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  public playPlace() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Wooden/ceramic tactile thud + chime
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.11);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playRemove() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(250, now + 0.09);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playMarkX() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.05);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playConflict() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(165, now);
    osc2.frequency.setValueAtTime(156, now);
    osc1.frequency.linearRampToValueAtTime(125, now + 0.24);
    osc2.frequency.linearRampToValueAtTime(118, now + 0.24);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.26);
    osc2.stop(now + 0.26);
  }

  public playHint() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      gain.gain.setValueAtTime(0.14, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.19);
    });
  }

  public playWin() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Triumph arpeggio C5 - E5 - G5 - C6
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const start = now + idx * 0.09;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.22, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.38);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.4);
    });
  }
}

export const sound = new SoundManager();
