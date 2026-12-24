// Gentle romantic music-box / harp synthesizer using pure Web Audio API
const CHORDS = [
  [293.66, 369.99, 440.0, 587.33], // Dmaj
  [246.94, 293.66, 369.99, 493.88], // Bm
  [196.0, 246.94, 293.66, 392.0], // Gmaj
  [220.0, 277.18, 329.63, 440.0], // Amaj
];

const TAP_NOTES = [
  587.33, // D5
  659.25, // E5
  739.99, // F#5
  880.0, // A5
  987.77, // B5
  1174.66, // D6
  880.0, // A5
  739.99, // F#5
  659.25, // E5
];

export class MusicBoxAudio {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.loopTimer = null;
    this.step = 0;
  }

  _ensureCtx() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _note(freq, offset = 0, duration = 1.65, peak = 0.038) {
    if (!this.enabled) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;

    const t = ctx.currentTime + offset;
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const hGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);

    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 2, t);
    hGain.gain.setValueAtTime(0.14, t);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2100, t);
    filter.frequency.exponentialRampToValueAtTime(520, t + duration);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(peak, t + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc.connect(filter);
    harmonic.connect(hGain);
    hGain.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t);
    harmonic.start(t);
    osc.stop(t + duration + 0.05);
    harmonic.stop(t + duration + 0.05);
  }

  _startLoop() {
    if (this.loopTimer) return;
    const tick = () => {
      if (!this.enabled) return;
      const chordIdx = Math.floor(this.step / 4) % CHORDS.length;
      const arpIdx = this.step % 4;
      const chord = CHORDS[chordIdx];
      this._note(chord[arpIdx], 0, 1.9, 0.032);
      if (arpIdx === 0) {
        this._note(chord[0] * 0.5, 0.01, 2.4, 0.022);
      }
      this.step++;
    };
    tick();
    this.loopTimer = setInterval(tick, 540);
  }

  _stopLoop() {
    if (this.loopTimer) {
      clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }

  setEnabled(next) {
    this.enabled = Boolean(next);
    if (this.enabled) {
      this._ensureCtx();
      this._startLoop();
    } else {
      this._stopLoop();
    }
    return this.enabled;
  }

  toggle() {
    return this.setEnabled(!this.enabled);
  }

  playUnsealChord() {
    if (!this.enabled) return;
    const notes = [293.66, 369.99, 440.0, 587.33, 739.99, 880.0];
    notes.forEach((hz, i) => {
      this._note(hz, i * 0.075, 2.1, 0.038);
    });
  }

  playPetalChime() {
    if (!this.enabled) return;
    const f = TAP_NOTES[Math.floor(Math.random() * TAP_NOTES.length)];
    this._note(f, 0, 1.1, 0.036);
    if (Math.random() > 0.45) {
      this._note(f * 1.25, 0.08, 0.9, 0.02);
    }
  }

  playPeonyNote(index = 0) {
    if (!this.enabled) return;
    const base = TAP_NOTES[Math.abs(index) % TAP_NOTES.length];
    this._note(base, 0, 1.45, 0.042);
    this._note(base * 0.5, 0.04, 1.8, 0.02);
    this._note(base * 1.5, 0.09, 1.0, 0.018);
  }
}
