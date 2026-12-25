// Audio controller playing Nilüfer - Ta Uzak Yollardan (./assets/song.mp3)
// with subtle Web Audio AnalyserNode energy for candlelight reactivity
// plus delicate complementary harp sparkles on peony interactions.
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
    this.analyser = null;
    this.musicGain = null;
    this.freqData = null;
    this.sourceConnected = false;
    this.smoothedEnergy = 0;
    this.enabled = false;
    this.gameDucked = false;
    this.voiceDucked = false;
    this.fadeTimer = null;
  }

  getAudioContext() {
    return this._ensureCtx();
  }

  _ensureCtx() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        try {
          this.ctx = new AC();
        } catch {
          this.ctx = null;
        }
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _connectAnalyser() {
    if (this.sourceConnected || !this.audioEl) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    try {
      const source = ctx.createMediaElementSource(this.audioEl);
      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.86;
      this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
      this.musicGain = ctx.createGain();
      this.musicGain.gain.setValueAtTime(0.88, ctx.currentTime);
      source.connect(this.analyser);
      this.analyser.connect(this.musicGain);
      this.musicGain.connect(ctx.destination);
      this.sourceConnected = true;
    } catch {
      // Keep normal <audio> playback untouched if analyser wiring is unsupported
      this.analyser = null;
      this.musicGain = null;
      this.freqData = null;
    }
  }

  /**
   * Returns a silky-smoothed energy level (0..1) from warm low-mid / vocal bins
   * so candlelight gently breathes with Nilüfer's song.
   */
  getEnergy() {
    if (!this.enabled || !this.audioEl || this.audioEl.paused) {
      this.smoothedEnergy *= 0.92;
      return this.smoothedEnergy;
    }
    if (!this.analyser || !this.freqData) {
      // Gentle fallback breathing wave if AnalyserNode isn't available
      const t = performance.now() * 0.001;
      const fallback = 0.24 + 0.14 * Math.sin(t * 1.35) + 0.08 * Math.sin(t * 2.7);
      this.smoothedEnergy += (fallback - this.smoothedEnergy) * 0.08;
      return this.smoothedEnergy;
    }
    try {
      this.analyser.getByteFrequencyData(this.freqData);
      let sum = 0;
      const start = 2;
      const end = Math.min(28, this.freqData.length);
      for (let i = start; i < end; i++) {
        sum += this.freqData[i];
      }
      const raw = sum / ((end - start) * 255);
      // Warm gentle curve with smooth decay
      const shaped = Math.min(1, Math.pow(raw * 1.35, 1.12));
      const rate = shaped > this.smoothedEnergy ? 0.14 : 0.055;
      this.smoothedEnergy += (shaped - this.smoothedEnergy) * rate;
      return this.smoothedEnergy;
    } catch {
      return this.smoothedEnergy * 0.92;
    }
  }

  _fadeVolume(target, durationMs = 1300) {
    if (!this.audioEl) return;
    if (this.fadeTimer) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    const clamped = Math.max(0, Math.min(1, target));
    // Prefer Web Audio GainNode so smooth ducking works on iPhone 14 Safari too!
    if (this.musicGain && this.ctx) {
      const now = this.ctx.currentTime;
      try {
        this.musicGain.gain.cancelScheduledValues(now);
        this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, now);
        this.musicGain.gain.linearRampToValueAtTime(
          clamped <= 0.001 ? 0.0001 : clamped,
          now + Math.max(0.05, durationMs / 1000)
        );
      } catch {
        // Ignore
      }
      if (clamped <= 0.001) {
        this.fadeTimer = setTimeout(() => {
          this.fadeTimer = null;
          this.audioEl.pause();
        }, Math.max(60, durationMs));
      }
      return;
    }
    const startVol = this.audioEl.volume;
    const steps = 24;
    let step = 0;
    this.fadeTimer = setInterval(() => {
      step++;
      const t = step / steps;
      const v = startVol + (clamped - startVol) * t;
      try {
        this.audioEl.volume = Math.max(0, Math.min(1, v));
      } catch {
        // iOS Safari volume is read-only; ignore silently
      }
      if (step >= steps) {
        clearInterval(this.fadeTimer);
        this.fadeTimer = null;
        if (clamped <= 0.001) {
          this.audioEl.pause();
        }
      }
    }, Math.max(16, Math.round(durationMs / steps)));
  }

  _targetVolume() {
    if (!this.enabled) return 0;
    if (this.voiceDucked) return 0.13;
    if (this.gameDucked) return 0.26;
    return 0.88;
  }

  /**
   * Call synchronously inside the user's gift-box click handler so iPhone 14
   * Safari and WhatsApp WebView permit immediate playback.
   */
  startMusic() {
    this.enabled = true;
    this._ensureCtx();
    this._connectAnalyser();
    if (this.audioEl) {
      if (this.musicGain && this.ctx) {
        try {
          this.audioEl.volume = 1.0;
        } catch {
          // iOS read-only volume
        }
        try {
          const now = this.ctx.currentTime;
          this.musicGain.gain.cancelScheduledValues(now);
          this.musicGain.gain.setValueAtTime(0.06, now);
        } catch {
          // Ignore
        }
      } else {
        try {
          this.audioEl.volume = 0.06;
        } catch {
          // iOS read-only volume
        }
      }
      const p = this.audioEl.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          this.enabled = false;
        });
      }
      this._fadeVolume(this._targetVolume(), 1400);
    }
  }

  setEnabled(next) {
    this.enabled = Boolean(next);
    if (!this.audioEl) return this.enabled;

    if (this.enabled) {
      this._ensureCtx();
      this._connectAnalyser();
      if (this.musicGain && this.ctx) {
        try {
          this.audioEl.volume = 1.0;
        } catch {
          // iOS read-only volume
        }
        try {
          const now = this.ctx.currentTime;
          this.musicGain.gain.cancelScheduledValues(now);
          this.musicGain.gain.setValueAtTime(0.08, now);
        } catch {
          // Ignore
        }
      } else {
        try {
          this.audioEl.volume = 0.08;
        } catch {
          // iOS read-only volume
        }
      }
      const p = this.audioEl.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
      this._fadeVolume(this._targetVolume(), 650);
    } else {
      // Snappy pause for iOS Safari where volume fade is read-only
      this._fadeVolume(0, 140);
    }
    return this.enabled;
  }

  toggle() {
    return this.setEnabled(!this.enabled);
  }

  /**
   * Gently ducks Nilüfer down while the hidden mini-game is open,
   * and restores normal volume when returning to the bouquet.
   */
  setDucked(ducked) {
    this.gameDucked = Boolean(ducked);
    if (!this.audioEl || !this.enabled) return;
    this._fadeVolume(this._targetVolume(), 420);
  }

  setVoiceDuck(speaking) {
    this.voiceDucked = Boolean(speaking);
    if (!this.audioEl || !this.enabled) return;
    this._fadeVolume(this._targetVolume(), speaking ? 120 : 320);
  }

  _note(freq, offset = 0, duration = 0.95, peak = 0.018) {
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
    filter.frequency.setValueAtTime(1950, t);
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

  playBloomChord() {
    if (!this.enabled) return;
    [440.0, 587.33, 739.99, 987.77].forEach((hz, i) => {
      this._note(hz, i * 0.08, 1.45, 0.018);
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
