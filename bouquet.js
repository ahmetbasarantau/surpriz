function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function seededRng(seed) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let r = Math.imul(s ^ (s >>> 15), 1 | s);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

// Soft Sarah Bernhardt blush, ivory-cream, dusty rose & coral-peach peony petal palettes
const FLOWER_PETALS = [
  { claw: '#e895ae', body: '#f7c2d2', rim: '#fff5f8' },
  { claw: '#e5d1ca', body: '#faf0eb', rim: '#ffffff' },
  { claw: '#d46d8a', body: '#efa8bd', rim: '#ffe9f0' },
  { claw: '#e39684', body: '#f7c7b8', rim: '#fff4ee' },
  { claw: '#efaec2', body: '#f9d7e2', rim: '#fff9fb' },
  { claw: '#c95c7c', body: '#e895ae', rim: '#ffe0ea' },
];

// Normalized hotspot coordinates matching actual peonies in assets/bouquet.webp
const PEONY_HOTSPOTS = [
  { nx: 0.52, ny: 0.17, nr: 0.105 }, // top-center ivory
  { nx: 0.36, ny: 0.27, nr: 0.11 }, // upper-left blush
  { nx: 0.51, ny: 0.32, nr: 0.11 }, // center ivory
  { nx: 0.66, ny: 0.24, nr: 0.1 }, // upper-right deep rose
  { nx: 0.24, ny: 0.4, nr: 0.1 }, // mid-left coral-pink
  { nx: 0.4, ny: 0.44, nr: 0.12 }, // lower-left huge Sarah Bernhardt blush
  { nx: 0.62, ny: 0.44, nr: 0.11 }, // lower-right coral-peach
  { nx: 0.7, ny: 0.33, nr: 0.065 }, // right tender bud
  { nx: 0.78, ny: 0.41, nr: 0.09 }, // far-right pale blush
];

// Anchor position where the miniature florist note tucks onto the right cream linen fold
const NOTE_ANCHOR_NORM = { nx: 0.64, ny: 0.72 };

export class BouquetCanvas {
  constructor(canvas, { onBloomTap, onNoteAnchorUpdate } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onBloomTap = onBloomTap || (() => {});
    this.onNoteAnchorUpdate = onNoteAnchorUpdate || (() => {});

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.time = 0;
    this.lastTs = performance.now();
    this.blooming = false;
    this.bloomTime = 0;
    this.noteExpanded = false;
    this.dimMix = 0;

    // Preload transparent peony bouquet artwork
    this.imgLoaded = false;
    this.imgAspect = 796 / 934;
    this.img = new Image();
    this.img.decoding = 'async';
    this.img.onload = () => {
      this.imgLoaded = true;
      if (this.img.naturalHeight > 0) {
        this.imgAspect = this.img.naturalWidth / this.img.naturalHeight;
      }
      this._computeLayout();
    };
    this.img.src = './assets/bouquet.webp';

    // Smooth responsive anchor & sizing state
    this.anchorX = this.width * 0.5;
    this.anchorY = this.height * 0.47;
    this.targetAnchorX = this.anchorX;
    this.targetAnchorY = this.anchorY;
    this.drawH = 460;
    this.targetDrawH = 460;

    // Tactile hand-held tilt & gentle breath spring physics
    this.bouncePos = 0;
    this.bounceVel = 0;
    this.tiltPos = 0;
    this.tiltVel = 0;

    // Subtle pointer parallax + hover shimmer throttle
    this.parallaxX = 0;
    this.parallaxY = 0;
    this.targetParallaxX = 0;
    this.targetParallaxY = 0;
    this.lastShimmerAt = 0;

    // Current transformed bouquet rectangle (updated every frame)
    this.lastRect = { cx: 0, cy: 0, w: 0, h: 0, rot: 0, scale: 1 };

    // Layered visual collections
    this.bokeh = [];
    this.backPetals = [];
    this.frontPetals = [];
    this.fallingPetals = [];
    this.sparkles = [];
    this.bloomGlows = [];
    this.fragranceRings = [];

    this._initParticles();
    this._resize();
    this._bindEvents();

    this._raf = requestAnimationFrame((ts) => this._frame(ts));
  }

  _initParticles() {
    const rng = seededRng(55992);

    // Ambient warm golden candlelight bokeh
    for (let i = 0; i < 40; i++) {
      this.bokeh.push({
        x: rng(),
        y: rng(),
        r: 2.5 + rng() * 13,
        vy: -(0.005 + rng() * 0.013),
        vx: (rng() - 0.5) * 0.004,
        alpha: 0.08 + rng() * 0.22,
        twinkle: rng() * Math.PI * 2,
        warm: rng() > 0.3,
      });
    }

    // Soft background plane drifting taç yaprak
    for (let i = 0; i < 14; i++) {
      this.backPetals.push(this._makeAmbientPetal(rng, true));
    }

    // Delicate foreground plane drifting taç yaprak
    for (let i = 0; i < 18; i++) {
      this.frontPetals.push(this._makeAmbientPetal(rng, false));
    }
  }

  _makeAmbientPetal(rng, isBack) {
    return {
      x: rng() * this.width,
      y: rng() * this.height,
      vx: (rng() - 0.5) * (isBack ? 14 : 22),
      vy: (isBack ? 14 : 21) + rng() * (isBack ? 18 : 28),
      rot: rng() * Math.PI * 2,
      vrot: (rng() - 0.5) * 1.15,
      tilt: rng() * Math.PI * 2,
      vtilt: 0.8 + rng() * 1.35,
      size: (isBack ? 9 : 12) + rng() * (isBack ? 6 : 8),
      variant: Math.floor(rng() * 3),
      palette: FLOWER_PETALS[Math.floor(rng() * FLOWER_PETALS.length)],
      phase: rng() * Math.PI * 2,
      swayAmp: (isBack ? 20 : 34) + rng() * 22,
      alpha: isBack ? 0.44 : 0.8,
    };
  }

  _computeLayout() {
    const w = this.width;
    const h = this.height;
    const isDesktop = w >= 860;

    if (isDesktop) {
      this.targetAnchorX = w * 0.5;
      this.targetAnchorY = h * 0.475;
      const maxHByHeight = h * 0.82;
      const maxHByWidth = (w * 0.56) / this.imgAspect;
      this.targetDrawH = Math.min(maxHByHeight, maxHByWidth, 700);
    } else {
      // Mobile: full centered peony bouquet with generous margin above the bottom bar
      this.targetAnchorX = w * 0.5;
      this.targetAnchorY = h * 0.455;
      const maxHByHeight = h * 0.72;
      const maxHByWidth = (w * 0.94) / this.imgAspect;
      this.targetDrawH = Math.min(maxHByHeight, maxHByWidth);
    }
    this.targetDrawH = Math.max(this.targetDrawH, 240);
  }

  _resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this._computeLayout();
    this.anchorX = this.targetAnchorX;
    this.anchorY = this.targetAnchorY;
    this.drawH = this.targetDrawH;
  }

  setNoteExpanded(expanded) {
    this.noteExpanded = Boolean(expanded);
  }

  startBloom() {
    this.blooming = true;
    this.bloomTime = 0;
    this._computeLayout();
  }

  /**
   * Subtle golden sparkle release from the breaking wax seal.
   */
  spawnSealSparkles(x, y) {
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 38 + Math.random() * 145;
      this.sparkles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 45,
        size: 1.9 + Math.random() * 3.1,
        age: 0,
        life: 0.9 + Math.random() * 0.85,
      });
    }
  }

  /**
   * Dreamy cascading fall of broad, cupped flower petals (taç yaprak)
   * triggered immediately on clicking "Mührü Aç ✨".
   */
  triggerOpeningPetalFall() {
    const count = 72;
    for (let i = 0; i < count; i++) {
      this._spawnSingleFallingPetal(
        Math.random() * this.width,
        -32 - Math.random() * (this.height * 0.7),
        {
          vy: 56 + Math.random() * 82,
          size: 11 + Math.random() * 12,
          life: 5.0 + Math.random() * 2.6,
        }
      );
    }

    for (let i = 0; i < 24; i++) {
      this.sparkles.push({
        x: this.width * (0.1 + Math.random() * 0.8),
        y: this.height * (0.04 + Math.random() * 0.58),
        vx: (Math.random() - 0.5) * 18,
        vy: 12 + Math.random() * 26,
        size: 2.0 + Math.random() * 3.2,
        age: 0,
        life: 1.8 + Math.random() * 1.2,
      });
    }
  }

  triggerPetalShower() {
    const count = 76;
    for (let i = 0; i < count; i++) {
      this._spawnSingleFallingPetal(
        Math.random() * this.width,
        -28 - Math.random() * 300,
        {
          vy: 58 + Math.random() * 88,
          size: 11 + Math.random() * 13,
          life: 4.8 + Math.random() * 2.4,
        }
      );
    }
    for (let i = 0; i < 22; i++) {
      this.sparkles.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height * 0.68,
        vx: (Math.random() - 0.5) * 18,
        vy: 12 + Math.random() * 28,
        size: 2.0 + Math.random() * 3.1,
        age: 0,
        life: 1.6 + Math.random() * 1.0,
      });
    }
  }

  _spawnSingleFallingPetal(x, y, opts = {}) {
    this.fallingPetals.push({
      x,
      y,
      vx: opts.vx ?? (Math.random() - 0.5) * 32,
      vy: opts.vy ?? 46 + Math.random() * 52,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 1.9,
      tilt: Math.random() * Math.PI * 2,
      vtilt: 1.2 + Math.random() * 2.1,
      size: opts.size ?? 11 + Math.random() * 9,
      variant: Math.floor(Math.random() * 3),
      palette: FLOWER_PETALS[Math.floor(Math.random() * FLOWER_PETALS.length)],
      phase: Math.random() * Math.PI * 2,
      swayAmp: opts.swayAmp ?? 34 + Math.random() * 32,
      age: 0,
      life: opts.life ?? 3.4 + Math.random() * 1.8,
    });
  }

  _localToScreen(nx, ny) {
    const { cx, cy, w, h, rot, scale } = this.lastRect;
    const lx = (nx - 0.5) * w * scale;
    const ly = (ny - 0.5) * h * scale;
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    return {
      x: cx + lx * cos - ly * sin,
      y: cy + lx * sin + ly * cos,
    };
  }

  _screenToNorm(sx, sy) {
    const { cx, cy, w, h, rot, scale } = this.lastRect;
    if (!w || !h) return { nx: -1, ny: -1 };
    const dx = sx - cx;
    const dy = sy - cy;
    const cos = Math.cos(-rot);
    const sin = Math.sin(-rot);
    const lx = (dx * cos - dy * sin) / scale;
    const ly = (dx * sin + dy * cos) / scale;
    return {
      nx: lx / w + 0.5,
      ny: ly / h + 0.5,
    };
  }

  _isInsideBouquet(sx, sy) {
    const { nx, ny } = this._screenToNorm(sx, sy);
    return nx >= 0.04 && nx <= 0.96 && ny >= 0.05 && ny <= 0.95;
  }

  _bindEvents() {
    this._onResize = () => this._resize();
    window.addEventListener('resize', this._onResize);

    this._onMove = (e) => {
      this.targetParallaxX = (e.clientX / Math.max(1, this.width) - 0.5) * 20;
      this.targetParallaxY = (e.clientY / Math.max(1, this.height) - 0.5) * 14;

      // Subtle golden pollen shimmer trail when gently gliding over the bouquet
      if (this.blooming && !this.noteExpanded) {
        const now = performance.now();
        if (now - this.lastShimmerAt > 60 && this._isInsideBouquet(e.clientX, e.clientY)) {
          this.lastShimmerAt = now;
          this.sparkles.push({
            x: e.clientX + (Math.random() - 0.5) * 14,
            y: e.clientY + (Math.random() - 0.5) * 14,
            vx: (Math.random() - 0.5) * 14,
            vy: -(14 + Math.random() * 22),
            size: 1.5 + Math.random() * 2.0,
            age: 0,
            life: 0.7 + Math.random() * 0.45,
          });
        }
      }
    };
    window.addEventListener('pointermove', this._onMove, { passive: true });

    this._onPointerDown = (e) => {
      if (!this.blooming || this.noteExpanded) return;
      const sx = e.clientX;
      const sy = e.clientY;

      const { nx, ny } = this._screenToNorm(sx, sy);
      const inside = nx >= 0.02 && nx <= 0.98 && ny >= 0.02 && ny <= 0.96;

      // Find nearest peony hotspot to softly illuminate
      let bestSpot = null;
      let bestDist = Infinity;
      for (const sp of PEONY_HOTSPOTS) {
        const d = Math.hypot(nx - sp.nx, ny - sp.ny);
        if (d < bestDist) {
          bestDist = d;
          bestSpot = sp;
        }
      }

      if (inside && bestSpot) {
        const pt = this._localToScreen(bestSpot.nx, bestSpot.ny);

        // Warm localized golden-rose luminescence on the touched peony
        this.bloomGlows.push({
          nx: bestSpot.nx,
          ny: bestSpot.ny,
          nr: bestSpot.nr * 1.9,
          age: 0,
          life: 1.45,
        });

        // Silky fragrance/light ring halo
        this.fragranceRings.push({ x: pt.x, y: pt.y, age: 0, life: 1.15, maxR: 84 });

        // Gentle hand-held lean toward the tapped side + soft breath pulse
        this.tiltVel += (nx - 0.5) * 0.24;
        this.bounceVel += 0.24;

        // Lazily detach only 2-3 slow taç yaprak in the breeze (no chaotic explosion!)
        const detachCount = 2 + Math.floor(Math.random() * 2);
        for (let i = 0; i < detachCount; i++) {
          this._spawnSingleFallingPetal(
            pt.x + (Math.random() - 0.5) * 28,
            pt.y + (Math.random() - 0.5) * 18,
            {
              vx: (Math.random() - 0.5) * 24,
              vy: 28 + Math.random() * 28,
              size: 11 + Math.random() * 7,
              swayAmp: 38 + Math.random() * 24,
              life: 3.6 + Math.random() * 1.4,
            }
          );
        }

        // A few delicate slowly rising golden pollen specks
        for (let i = 0; i < 6; i++) {
          this.sparkles.push({
            x: pt.x + (Math.random() - 0.5) * 32,
            y: pt.y + (Math.random() - 0.5) * 24,
            vx: (Math.random() - 0.5) * 22,
            vy: -(18 + Math.random() * 34),
            size: 1.6 + Math.random() * 2.4,
            age: 0,
            life: 1.0 + Math.random() * 0.65,
          });
        }
      } else {
        // Gentle tap in the night air: soft fragrance ring + single drifting petal
        this.fragranceRings.push({ x: sx, y: sy, age: 0, life: 0.9, maxR: 56 });
        this._spawnSingleFallingPetal(sx, sy, {
          vx: (Math.random() - 0.5) * 18,
          vy: 30 + Math.random() * 24,
          size: 11 + Math.random() * 6,
          life: 3.2 + Math.random() * 1.2,
        });
      }

      this.onBloomTap(sx, sy);
    };
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
  }

  _drawGlowAura(ctx, cx, cy, size, alpha) {
    const auraR = size * 0.8;
    const g = ctx.createRadialGradient(
      cx,
      cy - size * 0.08,
      size * 0.04,
      cx,
      cy - size * 0.08,
      auraR
    );
    g.addColorStop(0, `rgba(255, 224, 194, ${0.38 * alpha})`);
    g.addColorStop(0.38, `rgba(242, 162, 180, ${0.2 * alpha})`);
    g.addColorStop(0.72, `rgba(148, 62, 94, ${0.07 * alpha})`);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy - size * 0.08, auraR, 0, Math.PI * 2);
    ctx.fill();

    // Soft rotating golden candlelight rays
    ctx.save();
    ctx.translate(cx, cy - size * 0.08);
    ctx.rotate(this.time * 0.036);
    for (let i = 0; i < 12; i++) {
      ctx.rotate((Math.PI * 2) / 12);
      const rg = ctx.createLinearGradient(0, 0, 0, -auraR * 0.94);
      rg.addColorStop(0, `rgba(255, 232, 200, ${0.068 * alpha})`);
      rg.addColorStop(1, 'rgba(255, 232, 200, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(-auraR * 0.14, -auraR * 0.94);
      ctx.lineTo(auraR * 0.14, -auraR * 0.94);
      ctx.lineTo(6, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _drawBokeh(ctx) {
    for (const b of this.bokeh) {
      const x = b.x * this.width + Math.sin(this.time * 0.4 + b.twinkle) * 14;
      const y = b.y * this.height;
      const pulse = 0.65 + 0.35 * Math.sin(this.time * 1.4 + b.twinkle);
      const a = b.alpha * pulse;
      const g = ctx.createRadialGradient(x, y, 0, x, y, b.r * 2.2);
      if (b.warm) {
        g.addColorStop(0, `rgba(255, 232, 194, ${a})`);
        g.addColorStop(0.5, `rgba(255, 196, 178, ${a * 0.42})`);
      } else {
        g.addColorStop(0, `rgba(255, 212, 226, ${a})`);
        g.addColorStop(0.5, `rgba(220, 150, 182, ${a * 0.38})`);
      }
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, b.r * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /**
   * Draws unmistakable broad, soft, cupped flower petals (taç yaprak)
   * with NO pointed leaf tip and NO central midrib vein.
   */
  _drawFlowerPetal(ctx, size, palette, rot, tilt, variant = 0) {
    ctx.save();
    ctx.rotate(rot);

    // Gentle 3D air-tumbling perspective squeeze
    const sx = 0.72 + Math.cos(tilt) * 0.28;
    const sy = 0.62 + Math.sin(tilt * 0.85) * 0.38;
    ctx.scale(sx, sy);

    const g = ctx.createRadialGradient(
      0,
      size * 0.42,
      size * 0.06,
      0,
      -size * 0.12,
      size * 1.05
    );
    g.addColorStop(0, palette.claw);
    g.addColorStop(0.46, palette.body);
    g.addColorStop(1, palette.rim);

    ctx.fillStyle = g;
    ctx.beginPath();

    if (variant === 0) {
      // Variant 0: Broad plump cupped peony petal with soft wide ruffled rim
      ctx.moveTo(-size * 0.14, size * 0.54);
      ctx.bezierCurveTo(
        -size * 0.76,
        size * 0.48,
        -size * 1.05,
        -size * 0.1,
        -size * 0.72,
        -size * 0.52
      );
      ctx.quadraticCurveTo(-size * 0.36, -size * 0.78, -size * 0.04, -size * 0.64);
      ctx.quadraticCurveTo(size * 0.36, -size * 0.82, size * 0.74, -size * 0.5);
      ctx.bezierCurveTo(
        size * 1.04,
        -size * 0.08,
        size * 0.78,
        size * 0.5,
        size * 0.14,
        size * 0.54
      );
      ctx.quadraticCurveTo(0, size * 0.62, -size * 0.14, size * 0.54);
    } else if (variant === 1) {
      // Variant 1: Classic heart-notched rounded rose/peony petal
      ctx.moveTo(0, size * 0.56);
      ctx.bezierCurveTo(
        -size * 0.78,
        size * 0.44,
        -size * 0.96,
        -size * 0.36,
        -size * 0.44,
        -size * 0.62
      );
      ctx.quadraticCurveTo(-size * 0.16, -size * 0.72, 0, -size * 0.46);
      ctx.quadraticCurveTo(size * 0.16, -size * 0.72, size * 0.44, -size * 0.62);
      ctx.bezierCurveTo(
        size * 0.96,
        -size * 0.36,
        size * 0.78,
        size * 0.44,
        0,
        size * 0.56
      );
    } else {
      // Variant 2: Softly curled wide blush petal
      ctx.moveTo(-size * 0.08, size * 0.52);
      ctx.bezierCurveTo(
        -size * 0.84,
        size * 0.46,
        -size * 0.98,
        -size * 0.24,
        -size * 0.38,
        -size * 0.64
      );
      ctx.bezierCurveTo(
        size * 0.12,
        -size * 0.8,
        size * 0.94,
        -size * 0.42,
        size * 0.82,
        size * 0.18
      );
      ctx.bezierCurveTo(
        size * 0.72,
        size * 0.52,
        size * 0.28,
        size * 0.6,
        -size * 0.08,
        size * 0.52
      );
    }

    ctx.closePath();
    ctx.fill();

    // Soft curved silky sheen crescent along the wide rim (no straight leaf vein)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.lineWidth = Math.max(0.7, size * 0.055);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -size * 0.08, size * 0.58, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();

    ctx.restore();
  }

  _updateAmbientPetalList(list, dt, alphaScale) {
    const ctx = this.ctx;
    for (const pt of list) {
      pt.x += (pt.vx + Math.sin(this.time * 0.92 + pt.phase) * pt.swayAmp) * dt;
      pt.y += pt.vy * dt;
      pt.rot += pt.vrot * dt;
      pt.tilt += pt.vtilt * dt;

      if (pt.y > this.height + 32) {
        pt.y = -28;
        pt.x = Math.random() * this.width;
      }
      if (pt.x < -40) pt.x = this.width + 28;
      if (pt.x > this.width + 40) pt.x = -28;

      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.globalAlpha = pt.alpha * alphaScale;
      this._drawFlowerPetal(ctx, pt.size, pt.palette, pt.rot, pt.tilt, pt.variant);
      ctx.restore();
    }
  }

  _frame(ts) {
    this._raf = requestAnimationFrame((t) => this._frame(t));
    const dt = Math.min((ts - this.lastTs) / 1000, 0.05);
    this.lastTs = ts;
    this.time += dt;
    if (this.blooming) {
      this.bloomTime += dt;
    }

    // Smooth layout, parallax & note-modal dim transitions
    const smooth = 1 - Math.exp(-5.0 * dt);
    this.anchorX = lerp(this.anchorX, this.targetAnchorX, smooth);
    this.anchorY = lerp(this.anchorY, this.targetAnchorY, smooth);
    this.drawH = lerp(this.drawH, this.targetDrawH, smooth);
    this.parallaxX = lerp(this.parallaxX, this.targetParallaxX, smooth);
    this.parallaxY = lerp(this.parallaxY, this.targetParallaxY, smooth);
    this.dimMix = lerp(this.dimMix, this.noteExpanded ? 1 : 0, smooth);

    // Tactile spring physics (gentle breath + hand-held tilt)
    this.bounceVel += (-26 * this.bouncePos - 4.6 * this.bounceVel) * dt;
    this.bouncePos += this.bounceVel * dt;
    this.tiltVel += (-22 * this.tiltPos - 4.2 * this.tiltVel) * dt;
    this.tiltPos += this.tiltVel * dt;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // 1. Floating warm bokeh
    for (const b of this.bokeh) {
      b.y += b.vy * dt;
      b.x += b.vx * dt;
      if (b.y < -0.05) {
        b.y = 1.05;
        b.x = Math.random();
      }
      if (b.x < -0.05) b.x = 1.05;
      if (b.x > 1.05) b.x = -0.05;
    }
    this._drawBokeh(ctx);

    // 2. Warm candlelight aura & sunbeams behind bouquet
    const cx = this.anchorX + this.parallaxX;
    const cy = this.anchorY + this.parallaxY;
    const auraAlpha = this.blooming
      ? clamp01(this.bloomTime / 0.95) * (0.94 - this.dimMix * 0.25)
      : 0.28;
    this._drawGlowAura(ctx, cx, cy, this.drawH, auraAlpha);

    // 3. Back-layer drifting flower petals
    this._updateAmbientPetalList(this.backPetals, dt, this.blooming ? 0.92 : 0.44);

    // 4. Living centered peony bouquet artwork
    let noteScreen = null;
    if (this.blooming && this.imgLoaded) {
      const enterP = clamp01(this.bloomTime / 1.15);
      const enterEased = easeOutCubic(enterP);

      const floatY = Math.sin(this.time * 0.88) * 5.0 + (1 - enterEased) * 34;
      const swayRot = Math.sin(this.time * 0.65) * 0.013 + this.tiltPos * 0.25;
      const breathScale =
        lerp(0.8, 1.0, enterEased) *
        (1 + Math.sin(this.time * 1.05) * 0.007 + this.bouncePos * 0.08);

      const w = this.drawH * this.imgAspect;
      const h = this.drawH;

      this.lastRect = {
        cx,
        cy: cy + floatY,
        w,
        h,
        rot: swayRot,
        scale: breathScale,
      };

      ctx.save();
      ctx.translate(cx, cy + floatY);
      ctx.rotate(swayRot);
      ctx.scale(breathScale, breathScale);
      ctx.globalAlpha = clamp01(enterP * 1.35) * (1 - this.dimMix * 0.22);

      // Soft warm shadow behind bouquet
      ctx.shadowColor = 'rgba(10, 2, 10, 0.56)';
      ctx.shadowBlur = 38;
      ctx.shadowOffsetY = 18;
      ctx.drawImage(this.img, -w * 0.5, -h * 0.5, w, h);

      // Localized warm luminescence glow on tapped peony blooms
      ctx.shadowColor = 'transparent';
      ctx.globalCompositeOperation = 'lighter';
      for (let i = this.bloomGlows.length - 1; i >= 0; i--) {
        const bg = this.bloomGlows[i];
        bg.age += dt;
        if (bg.age >= bg.life) {
          this.bloomGlows.splice(i, 1);
          continue;
        }
        const t = bg.age / bg.life;
        // Soft bell curve fade in -> gentle fade out
        const intensity = Math.sin(t * Math.PI) * 0.52;
        const gx = (bg.nx - 0.5) * w;
        const gy = (bg.ny - 0.5) * h;
        const gr = bg.nr * w;
        const gg = ctx.createRadialGradient(gx, gy, gr * 0.08, gx, gy, gr);
        gg.addColorStop(0, `rgba(255, 232, 200, ${intensity})`);
        gg.addColorStop(0.45, `rgba(255, 192, 208, ${intensity * 0.52})`);
        gg.addColorStop(1, 'rgba(255, 192, 208, 0)');
        ctx.fillStyle = gg;
        ctx.beginPath();
        ctx.arc(gx, gy, gr, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      // Compute exact screen anchor for the physically attached florist note
      noteScreen = this._localToScreen(NOTE_ANCHOR_NORM.nx, NOTE_ANCHOR_NORM.ny);
      this.onNoteAnchorUpdate({
        x: noteScreen.x,
        y: noteScreen.y,
        rot: swayRot,
        scale: clamp01(enterEased),
        visible: enterP > 0.45 && !this.noteExpanded,
      });
    } else {
      this.onNoteAnchorUpdate({ x: 0, y: 0, rot: 0, scale: 0, visible: false });
    }

    // 5. Silky fragrance/light rings on gentle taps
    for (let i = this.fragranceRings.length - 1; i >= 0; i--) {
      const rp = this.fragranceRings[i];
      rp.age += dt;
      if (rp.age >= rp.life) {
        this.fragranceRings.splice(i, 1);
        continue;
      }
      const t = rp.age / rp.life;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 228, 206, ${(1 - t) * 0.42})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, 10 + easeOutCubic(t) * rp.maxR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 6. Foreground drifting flower petals
    this._updateAmbientPetalList(this.frontPetals, dt, this.blooming ? 1.0 : 0.4);

    // 7. Falling opening-cascade, gentle detached & shower flower petals
    for (let i = this.fallingPetals.length - 1; i >= 0; i--) {
      const bp = this.fallingPetals[i];
      bp.age += dt;
      if (bp.age >= bp.life || bp.y > this.height + 64) {
        this.fallingPetals.splice(i, 1);
        continue;
      }
      const sway = Math.sin(this.time * 1.45 + bp.phase) * bp.swayAmp * dt;
      bp.x += bp.vx * dt + sway;
      bp.y += bp.vy * dt;
      bp.rot += bp.vrot * dt;
      bp.tilt += bp.vtilt * dt;
      const t = bp.age / bp.life;
      const fadeIn = clamp01(bp.age / 0.25);
      const fadeOut = t > 0.72 ? 1 - (t - 0.72) / 0.28 : 1;
      ctx.save();
      ctx.translate(bp.x, bp.y);
      ctx.globalAlpha = fadeIn * clamp01(fadeOut) * 0.94;
      this._drawFlowerPetal(ctx, bp.size, bp.palette, bp.rot, bp.tilt, bp.variant);
      ctx.restore();
    }

    // 8. Golden stardust / pollen sparkles
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const sp = this.sparkles[i];
      sp.age += dt;
      if (sp.age >= sp.life) {
        this.sparkles.splice(i, 1);
        continue;
      }
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      const t = sp.age / sp.life;
      const a = 1 - t;
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#ffe9be';
      ctx.beginPath();
      const s = sp.size * (1 - t * 0.35);
      ctx.moveTo(0, -s * 2);
      ctx.lineTo(s * 0.45, -s * 0.45);
      ctx.lineTo(s * 2, 0);
      ctx.lineTo(s * 0.45, s * 0.45);
      ctx.lineTo(0, s * 2);
      ctx.lineTo(-s * 0.45, s * 0.45);
      ctx.lineTo(-s * 2, 0);
      ctx.lineTo(-s * 0.45, -s * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  dispose() {
    cancelAnimationFrame(this._raf);
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('pointermove', this._onMove);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
  }
}
