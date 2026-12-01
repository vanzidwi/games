import { settingsManager } from './settings.js';

// Progresi akord orisinal bernuansa game-show santai (100% bebas copyright, sintesis Web Audio)
const BGM_CHORDS = [
  { bass: 130.81, notes: [261.63, 329.63, 392.0, 493.88] }, // Cmaj7
  { bass: 110.0, notes: [220.0, 261.63, 329.63, 392.0] },  // Am7
  { bass: 87.31, notes: [174.61, 220.0, 261.63, 349.23] }, // Fmaj7
  { bass: 98.0, notes: [196.0, 246.94, 293.66, 392.0] }    // G6
];

const BGM_MELODY = [
  523.25, null, 659.25, 587.33, 523.25, null, 493.88, null,
  440.0, null, 523.25, 493.88, 392.0, null, 440.0, null,
  349.23, null, 440.0, 523.25, 440.0, null, 392.0, null,
  392.0, 493.88, 587.33, null, 493.88, null, 440.0, null
];

class SoundFX {
  constructor() {
    this.ctx = null;
    this.bgmMaster = null;
    this.bgmFilter = null;
    this.bgmTimer = null;
    this.bgmRunning = false;
    this.bgmStep = 0;
    this.bgmCrisis = false;

    if (typeof window !== 'undefined') {
      settingsManager.onChange(() => this.syncBgmGain());
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) {
          this.ctx.suspend().catch(() => {});
        } else if (this.bgmRunning) {
          this.ctx.resume().catch(() => {});
        }
      });
    }
  }

  ensureContext() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended' && !document.hidden) {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.bgmMaster) {
      this.bgmFilter = this.ctx.createBiquadFilter();
      this.bgmFilter.type = 'lowpass';
      this.bgmFilter.frequency.setValueAtTime(1450, this.ctx.currentTime);

      this.bgmMaster = this.ctx.createGain();
      this.bgmFilter.connect(this.bgmMaster);
      this.bgmMaster.connect(this.ctx.destination);
      this.syncBgmGain();
    }
    return this.ctx;
  }

  syncBgmGain() {
    if (!this.ctx || !this.bgmMaster) return;
    const cfg = settingsManager.get();
    const target = cfg.soundEnabled && cfg.volume > 0 ? cfg.volume * 0.16 : 0.0001;
    this.bgmMaster.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
  }

  playBgmNote(freq, duration, type, gainVal, delay = 0) {
    if (!this.ctx || !this.bgmFilter || !freq) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.bgmFilter);

    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  tickBgm() {
    if (!this.bgmRunning) return;
    const cfg = settingsManager.get();
    if (cfg.soundEnabled && cfg.volume > 0 && !document.hidden) {
      const ctx = this.ensureContext();
      if (ctx && ctx.state === 'running') {
        const chordIdx = Math.floor(this.bgmStep / 8) % BGM_CHORDS.length;
        const chord = BGM_CHORDS[chordIdx];
        const beatInBar = this.bgmStep % 8;

        // Bass lembut di ketukan 0, 3, 6
        if (beatInBar === 0 || beatInBar === 3 || beatInBar === 6) {
          this.playBgmNote(chord.bass, 0.36, 'sine', 0.45);
        }

        // Pad / arpeggio akord tipis
        const arpNote = chord.notes[this.bgmStep % chord.notes.length];
        this.playBgmNote(arpNote, 0.24, 'triangle', 0.16);

        // Melodi ringan seperti marimba
        const melNote = BGM_MELODY[this.bgmStep % BGM_MELODY.length];
        if (melNote) {
          this.playBgmNote(melNote, 0.28, 'sine', 0.24);
        }
      }
    }

    this.bgmStep = (this.bgmStep + 1) % 32;
    const stepMs = this.bgmCrisis ? 225 : 275;
    this.bgmTimer = setTimeout(() => this.tickBgm(), stepMs);
  }

  startBgm() {
    this.ensureContext();
    this.syncBgmGain();
    if (this.bgmRunning) return;
    this.bgmRunning = true;
    this.tickBgm();
  }

  setBgmCrisis(isCrisis) {
    this.bgmCrisis = Boolean(isCrisis);
  }

  stopBgm() {
    this.bgmRunning = false;
    if (this.bgmTimer) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  playTone(freq, duration = 0.12, type = 'sine', gainScale = 0.25, delay = 0) {
    const cfg = settingsManager.get();
    if (!cfg.soundEnabled || cfg.volume <= 0) return;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    const vol = Math.max(0.001, cfg.volume * gainScale);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  hover() {
    this.playTone(540, 0.04, 'sine', 0.08);
  }

  click() {
    this.startBgm();
    this.playTone(680, 0.07, 'triangle', 0.18);
  }

  question() {
    this.playTone(523.25, 0.1, 'triangle', 0.22, 0);
    this.playTone(659.25, 0.14, 'triangle', 0.22, 0.08);
  }

  answerYes() {
    this.playTone(523.25, 0.12, 'sine', 0.25, 0);
    this.playTone(659.25, 0.12, 'sine', 0.25, 0.09);
    this.playTone(783.99, 0.22, 'sine', 0.28, 0.18);
  }

  answerNo() {
    this.playTone(340, 0.14, 'sawtooth', 0.16, 0);
    this.playTone(250, 0.22, 'sawtooth', 0.16, 0.12);
  }

  answerSkip() {
    this.playTone(440, 0.12, 'triangle', 0.22, 0);
    this.playTone(415, 0.22, 'triangle', 0.22, 0.12);
  }

  wheelTick() {
    this.playTone(900, 0.03, 'square', 0.1);
  }

  win() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.playTone(f, 0.22, 'triangle', 0.26, i * 0.11);
    });
  }

  lose() {
    [392, 349.23, 311.13, 261.63].forEach((f, i) => {
      this.playTone(f, 0.25, 'sawtooth', 0.18, i * 0.14);
    });
  }
}

export const soundFX = new SoundFX();
