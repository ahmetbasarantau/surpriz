// Audio controller playing Nilüfer - Ta Uzak Yollardan (./assets/song.mp3)
// plus ultra-subtle complementary harp sparkles on peony interactions.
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
  constructor(audioEl) {
    this.audioEl = audioEl || null;
    this.ctx = null;
    this.enabled = false;
    this.fadeTimer = null;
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

  _fadeVolume(target, durationMs = 1300) {
    if (!this.audioEl) return;
    if (this.fadeTimer) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    const startVol = this.audioEl.volume;
    const steps = 26;
    let step = 0;
    this.fadeTimer = setInterval(() => {
      step++;
      const t = step / steps;
      const v = startVol + (target - startVol) * t;
      this.audioEl.volume = Math.max(0, Math.min(1, v));
      if (step >= steps) {
        clearInterval(this.fadeTimer);
        this.fadeTimer = null;
        if (target <= 0.001) {
          this.audioEl.pause();
        }
      }
    }, Math.max(16, Math.round(durationMs / steps)));
  }

  /**
   * Call synchronously inside the user's gift-box click handler so mobile
   * browsers and WhatsApp WebView permit immediate playback.
   */
  startMusic() {
    this.enabled = true;
    this._ensureCtx();
    if (this.audioEl) {
      this.audioEl.volume = 0.04;
      const p = this.audioEl.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          this.enabled = false;
        });
      }
      this._fadeVolume(0.85, 1400);
    }
  }

  setEnabled(next) {
    this.enabled = Boolean(next);
    if (!this.audioEl) return this.enabled;

    if (this.enabled) {
      this._ensureCtx();
      this.audioEl.volume = 0.08;
      const p = this.audioEl.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
      this._fadeVolume(0.88, 650);
    } else {
      // On iOS Safari audioEl.volume is read-only; short fade + guaranteed pause feels snappy
      this._fadeVolume(0, 140);
    }
    return this.enabled;
  }

  toggle() {
    return this.setEnabled(!this.enabled);
  }

  _note(freq, offset = 0, duration = 0.9, peak = 0.018) {
    if (!this.enabled) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;

    const t = ctx.currentTime + offset;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1900, t);
    filter.frequency.exponentialRampToValueAtTime(520, t + duration);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(peak, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t);
    osc.stop(t + duration + 0.05);
  }

  playUnsealChord() {
    if (!this.enabled) return;
    [587.33, 739.99, 880.0].forEach((hz, i) => {
      this._note(hz, i * 0.065, 1.0, 0.015);
    });
  }

  playPetalChime() {
    if (!this.enabled) return;
    const f = TAP_NOTES[Math.floor(Math.random() * TAP_NOTES.length)];
    this._note(f, 0, 0.85, 0.015);
  }

  playPeonyNote(index = 0) {
    if (!this.enabled) return;
    const base = TAP_NOTES[Math.abs(index) % TAP_NOTES.length];
    this._note(base, 0, 1.0, 0.018);
    this._note(base * 1.5, 0.08, 0.75, 0.01);
  }
}
