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
const PEONY_HOTSPOTS_RAW = [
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

// Anchor position where the real miniature poem card tucks onto the bouquet's linen fold
const NOTE_ANCHOR_NORM = { nx: 0.65, ny: 0.72 };
const MAX_FLOOR_PETALS = 28;

export class BouquetCanvas {
  constructor(
    canvas,
    {
      onBloomTap,
      onPeonyHoldRelease,
      onSwipeRelease,
      onNoteAnchorUpdate,
      onParallaxUpdate,
    } = {}
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onBloomTap = onBloomTap || (() => {});
    this.onPeonyHoldRelease = onPeonyHoldRelease || (() => {});
    this.onSwipeRelease = onSwipeRelease || (() => {});
    this.onNoteAnchorUpdate = onNoteAnchorUpdate || (() => {});
    this.onParallaxUpdate = onParallaxUpdate || (() => {});

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);

    this.time = 0;
    this.lastTs = performance.now();
    this.blooming = false;
    this.bloomTime = 0;
    this.noteExpanded = false;

    // #4 Audio-reactive candlelight energy (0..1)
    this.audioEnergy = 0;

    // Live per-peony state + cached soft-feathered sprites from bouquet.webp
    this.peonies = PEONY_HOTSPOTS_RAW.map((h, idx) => ({
      ...h,
      idx,
      sprite: null,
      spriteFracW: 0,
      spriteFracH: 0,
      swellPos: 0,
      swellVel: 0,
      glow: 0,
      hoverGlow: 0,
      hoverTarget: 0,
      holdBloom: 0,
      lastHoldSparkleAt: 0,
    }));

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
      this._buildPeonySprites();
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

    // Tactile drag-to-cradle & spring physics
    this.bouncePos = 0;
    this.bounceVel = 0;
    this.tiltPos = 0;
    this.tiltVel = 0;
    this.dragOffsetX = 0;
    this.dragOffsetY = 0;
    this.dragState = null;

    // #2 2.5D Multi-Layer Parallax (pointer + iPhone 14 gyroscope)
    this.parallaxX = 0;
    this.parallaxY = 0;
    this.targetParallaxX = 0;
    this.targetParallaxY = 0;
    this.gyroX = 0;
    this.gyroY = 0;

    // #1 Interactive Wind Field (swirls petals & sweeps settled floor petals)
    this.windX = 0;
    this.windY = 0;
    this.pointerX = -999;
    this.pointerY = -999;
    this.windLastMove = 0;
    this.prevPointerX = -999;
    this.prevPointerY = -999;
    this.lastShimmerAt = 0;

    // Current transformed bouquet rectangle (updated every frame)
    this.lastRect = { cx: 0, cy: 0, w: 0, h: 0, rot: 0, scale: 1 };

    // Layered visual collections
    this.bokeh = [];
    this.backPetals = [];
    this.frontPetals = [];
    this.fallingPetals = [];
    this.floorPetals = [];
    this.sparkles = [];
    this.fragranceRings = [];

    this._initParticles();
    this._resize();
    this._bindEvents();

    this._raf = requestAnimationFrame((ts) => this._frame(ts));
  }

  _buildPeonySprites() {
    const iw = this.img.naturalWidth;
    const ih = this.img.naturalHeight;
    if (!iw || !ih) return;

    for (const p of this.peonies) {
      const size = Math.max(96, Math.round(p.nr * 2.5 * iw));
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const sctx = c.getContext('2d');

      const sx = p.nx * iw - size * 0.5;
      const sy = p.ny * ih - size * 0.5;
      sctx.drawImage(this.img, sx, sy, size, size, 0, 0, size, size);

      sctx.globalCompositeOperation = 'destination-in';
      const mg = sctx.createRadialGradient(
        size * 0.5,
        size * 0.5,
        size * 0.22,
        size * 0.5,
        size * 0.5,
        size * 0.49
      );
      mg.addColorStop(0, 'rgba(255,255,255,1)');
      mg.addColorStop(0.62, 'rgba(255,255,255,0.92)');
      mg.addColorStop(0.84, 'rgba(255,255,255,0.42)');
      mg.addColorStop(1, 'rgba(255,255,255,0)');
      sctx.fillStyle = mg;
      sctx.fillRect(0, 0, size, size);
      sctx.globalCompositeOperation = 'source-over';

      p.sprite = c;
      p.spriteFracW = size / iw;
      p.spriteFracH = size / ih;
    }
  }

  _initParticles() {
    const rng = seededRng(55992);

    for (let i = 0; i < 42; i++) {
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

    for (let i = 0; i < 14; i++) {
      this.backPetals.push(this._makeAmbientPetal(rng, true));
    }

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
      baseVx: (rng() - 0.5) * (isBack ? 14 : 22),
      baseVy: (isBack ? 14 : 21) + rng() * (isBack ? 18 : 28),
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

    if (!this.noteExpanded) {
      if (isDesktop) {
        this.targetAnchorX = w * 0.5;
        this.targetAnchorY = h * 0.475;
        this.targetDrawH = Math.min(h * 0.82, (w * 0.56) / this.imgAspect, 700);
      } else {
        this.targetAnchorX = w * 0.5;
        this.targetAnchorY = h * 0.455;
        this.targetDrawH = Math.min(h * 0.72, (w * 0.94) / this.imgAspect);
      }
    } else {
      if (isDesktop) {
        this.targetAnchorX = w * 0.34;
        this.targetAnchorY = h * 0.49;
        this.targetDrawH = Math.min(h * 0.8, (w * 0.44) / this.imgAspect, 660);
      } else {
        this.targetAnchorX = w * 0.5;
        this.targetAnchorY = h * 0.325;
        this.targetDrawH = Math.min(h * 0.49, (w * 0.86) / this.imgAspect);
      }
    }
    this.targetDrawH = Math.max(this.targetDrawH, 220);
  }

  _resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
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
    this._computeLayout();
  }

  /**
   * #2 iPhone 14 gyroscope normalized tilt (-1..1).
   */
  setGyroOffset(nx, ny) {
    this.gyroX = Math.max(-1, Math.min(1, nx));
    this.gyroY = Math.max(-1, Math.min(1, ny));
  }

  /**
   * #4 Smoothed audio energy (0..1) from Nilüfer's song.
   */
  setAudioEnergy(level) {
    this.audioEnergy = clamp01(level);
  }

  startBloom() {
    this.blooming = true;
    this.bloomTime = 0;
    this._computeLayout();
  }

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

  triggerOpeningPetalFall() {
    const count = 72;
    for (let i = 0; i < count; i++) {
      this._spawnSingleFallingPetal(
        Math.random() * this.width,
        -32 - Math.random() * (this.height * 0.7),
        {
          vy: 56 + Math.random() * 82,
          size: 11 + Math.random() * 12,
          life: 5.4 + Math.random() * 2.8,
          canSettle: i % 3 === 0,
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
          life: 5.0 + Math.random() * 2.4,
          canSettle: i % 3 === 0,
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

  /**
   * #5 Grand heart-shaped taç yaprak burst & golden shimmer finale
   * triggered once she discovers the poem note and all 4 Polaroids.
   */
  triggerHeartFinale() {
    const cx = this.width * 0.5;
    const cy = this.height * 0.44;
    const scale = Math.min(this.width, this.height) * 0.0175;
    const total = 54;

    for (let i = 0; i < total; i++) {
      const t = (i / total) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(
        13 * Math.cos(t) -
        5 * Math.cos(2 * t) -
        2 * Math.cos(3 * t) -
        Math.cos(4 * t)
      );
      const px = cx + hx * scale;
      const py = cy + hy * scale;
      // Gently blossom outward along heart silhouette before floating downward
      const outX = hx * scale * 0.16;
      const outY = hy * scale * 0.12 + 28;
      this._spawnSingleFallingPetal(px, py, {
        vx: outX + (Math.random() - 0.5) * 14,
        vy: outY + Math.random() * 22,
        size: 11 + Math.random() * 8,
        swayAmp: 30 + Math.random() * 22,
        life: 4.8 + Math.random() * 2.0,
        canSettle: i % 4 === 0,
      });
    }

    for (let i = 0; i < 36; i++) {
      const t = (i / 36) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(
        13 * Math.cos(t) -
        5 * Math.cos(2 * t) -
        2 * Math.cos(3 * t) -
        Math.cos(4 * t)
      );
      this.sparkles.push({
        x: cx + hx * scale * 1.04,
        y: cy + hy * scale * 1.04,
        vx: hx * 1.6,
        vy: hy * 1.2 - 12,
        size: 2.2 + Math.random() * 2.8,
        age: 0,
        life: 1.9 + Math.random() * 1.0,
      });
    }

    this.bounceVel += 0.36;
    this.fragranceRings.push({
      x: cx,
      y: cy,
      age: 0,
      life: 1.6,
      maxR: Math.min(this.width, this.height) * 0.42,
      delay: 0,
      alpha: 0.52,
    });
  }

  _sweepFloorPetals(px, py, vx, vy, radius = 120) {
    for (let i = this.floorPetals.length - 1; i >= 0; i--) {
      const fp = this.floorPetals[i];
      const d = Math.hypot(fp.x - px, fp.y - py);
      if (d < radius) {
        const lift = 1 - d / radius;
        this.floorPetals.splice(i, 1);
        this.fallingPetals.push({
          x: fp.x,
          y: fp.y - 4,
          vx: vx * 0.55 + (Math.random() - 0.5) * 44,
          vy: -(95 + lift * 135 + Math.random() * 50),
          rot: fp.rot,
          vrot: (Math.random() - 0.5) * 3.8,
          tilt: Math.random() * Math.PI * 2,
          vtilt: 2.2 + Math.random() * 2.0,
          size: fp.size,
          variant: fp.variant,
          palette: fp.palette,
          phase: Math.random() * Math.PI * 2,
          swayAmp: 36 + Math.random() * 26,
          age: 0,
          life: 3.8 + Math.random() * 1.8,
          canSettle: true,
        });
      }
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
      canSettle: Boolean(opts.canSettle),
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

  _findClosestPeony(nx, ny) {
    let best = null;
    let bestD = Infinity;
    for (const p of this.peonies) {
      const d = Math.hypot(nx - p.nx, ny - p.ny);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return { peony: best, dist: bestD };
  }

  _triggerPeonyBloom(sx, sy) {
    const { nx, ny } = this._screenToNorm(sx, sy);
    const inside = nx >= 0.02 && nx <= 0.98 && ny >= 0.02 && ny <= 0.96;
    const { peony } = this._findClosestPeony(nx, ny);

    if (inside && peony) {
      peony.swellVel += 1.95;
      peony.glow = 1.0;

      for (const other of this.peonies) {
        if (other === peony) continue;
        const dist = Math.hypot(other.nx - peony.nx, other.ny - peony.ny);
        if (dist < 0.28) {
          other.swellVel += 0.52 * (1 - dist / 0.28);
          other.glow = Math.max(other.glow, 0.35);
        }
      }

      const pt = this._localToScreen(peony.nx, peony.ny);
      this.tiltVel += (nx - 0.5) * 0.42;
      this.bounceVel += 0.34;

      this.fragranceRings.push({
        x: pt.x,
        y: pt.y,
        age: 0,
        life: 0.95,
        maxR: 68,
        delay: 0,
        alpha: 0.58,
      });
      this.fragranceRings.push({
        x: pt.x,
        y: pt.y,
        age: 0,
        life: 1.35,
        maxR: 112,
        delay: 0.14,
        alpha: 0.36,
      });

      for (let i = 0; i < 14; i++) {
        const spread = (Math.random() - 0.5) * 58;
        this.sparkles.push({
          x: pt.x + spread,
          y: pt.y + (Math.random() - 0.5) * 32,
          vx: (Math.random() - 0.5) * 24,
          vy: -(24 + Math.random() * 48),
          size: 1.7 + Math.random() * 2.8,
          age: 0,
          life: 1.15 + Math.random() * 0.75,
        });
      }

      const detachCount = 3 + Math.floor(Math.random() * 2);
      for (let i = 0; i < detachCount; i++) {
        this._spawnSingleFallingPetal(
          pt.x + (Math.random() - 0.5) * 36,
          pt.y + (Math.random() - 0.5) * 24,
          {
            vx: (Math.random() - 0.5) * 26,
            vy: 30 + Math.random() * 32,
            size: 11 + Math.random() * 8,
            swayAmp: 40 + Math.random() * 26,
            life: 4.4 + Math.random() * 1.8,
            canSettle: true,
          }
        );
      }

      this.onBloomTap(peony.idx);
    } else {
      this.fragranceRings.push({
        x: sx,
        y: sy,
        age: 0,
        life: 0.9,
        maxR: 56,
        delay: 0,
        alpha: 0.4,
      });
      this._spawnSingleFallingPetal(sx, sy, {
        vx: (Math.random() - 0.5) * 18,
        vy: 30 + Math.random() * 24,
        size: 11 + Math.random() * 6,
        life: 3.6 + Math.random() * 1.4,
        canSettle: true,
      });
      this.onBloomTap(0);
    }
  }

  _bindEvents() {
    this._onResize = () => this._resize();
    window.addEventListener('resize', this._onResize);

    this._onPointerDown = (e) => {
      if (!this.blooming) return;
      const { nx, ny } = this._screenToNorm(e.clientX, e.clientY);
      const inside = nx >= 0.02 && nx <= 0.98 && ny >= 0.02 && ny <= 0.96;
      const { peony } = inside ? this._findClosestPeony(nx, ny) : { peony: null };

      this.pointerX = e.clientX;
      this.pointerY = e.clientY;
      this.prevPointerX = e.clientX;
      this.prevPointerY = e.clientY;

      this.dragState = {
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        travel: 0,
        shakeAccum: 0,
        lastShakePetalAt: 0,
        holdStart: performance.now(),
        holdPeony: peony,
        inside,
      };
    };

    this._onMove = (e) => {
      // #2 Pointer parallax component
      this.targetParallaxX = (e.clientX / Math.max(1, this.width) - 0.5) * 18;
      this.targetParallaxY = (e.clientY / Math.max(1, this.height) - 0.5) * 12;

      // #1 Update wind field velocity & brush settled floor petals!
      if (this.prevPointerX > -500) {
        const wdx = e.clientX - this.prevPointerX;
        const wdy = e.clientY - this.prevPointerY;
        this.windX = Math.max(-420, Math.min(420, wdx * 16));
        this.windY = Math.max(-420, Math.min(420, wdy * 16));
        this.windLastMove = performance.now();
        if (this.blooming && Math.hypot(wdx, wdy) > 2) {
          this._sweepFloorPetals(e.clientX, e.clientY, this.windX, this.windY, 118);
        }
      }
      this.pointerX = e.clientX;
      this.pointerY = e.clientY;
      this.prevPointerX = e.clientX;
      this.prevPointerY = e.clientY;

      if (!this.blooming) return;

      // Active tactile drag-to-cradle & continuous petal shedding while shaking!
      if (this.dragState) {
        const dx = e.clientX - this.dragState.startX;
        const dy = e.clientY - this.dragState.startY;
        const stepX = e.clientX - this.dragState.lastX;
        const stepY = e.clientY - this.dragState.lastY;
        const stepDist = Math.hypot(stepX, stepY);
        this.dragState.travel += stepDist;
        this.dragState.lastX = e.clientX;
        this.dragState.lastY = e.clientY;

        if (this.dragState.inside && this.dragState.travel > 8) {
          this.dragOffsetX = Math.max(-34, Math.min(34, dx * 0.28));
          this.dragOffsetY = Math.max(-20, Math.min(20, dy * 0.18));
          this.tiltPos = Math.max(-0.22, Math.min(0.22, dx * 0.002));
          this.tiltVel = 0;

          this.dragState.shakeAccum += stepDist;
          const nowShake = performance.now();
          if (
            this.dragState.shakeAccum >= 26 &&
            nowShake - this.dragState.lastShakePetalAt > 55
          ) {
            this.dragState.shakeAccum -= 26;
            this.dragState.lastShakePetalAt = nowShake;
            const shedCount = 1 + (Math.random() > 0.45 ? 1 : 0);
            for (let i = 0; i < shedCount; i++) {
              const p =
                this.peonies[Math.floor(Math.random() * this.peonies.length)];
              const pt = this._localToScreen(p.nx, p.ny);
              p.swellVel += 0.42;
              this._spawnSingleFallingPetal(
                pt.x + (Math.random() - 0.5) * 30,
                pt.y + (Math.random() - 0.5) * 20,
                {
                  vx: Math.max(-95, Math.min(95, -stepX * 2.2)) + (Math.random() - 0.5) * 28,
                  vy: 38 + Math.random() * 44,
                  size: 11 + Math.random() * 9,
                  swayAmp: 38 + Math.random() * 26,
                  life: 4.2 + Math.random() * 1.8,
                  canSettle: i === 0,
                }
              );
            }
            if (Math.random() > 0.45) {
              const sp = this.peonies[Math.floor(Math.random() * this.peonies.length)];
              const spt = this._localToScreen(sp.nx, sp.ny);
              this.sparkles.push({
                x: spt.x + (Math.random() - 0.5) * 32,
                y: spt.y + (Math.random() - 0.5) * 20,
                vx: (Math.random() - 0.5) * 24,
                vy: -(18 + Math.random() * 28),
                size: 1.6 + Math.random() * 2.2,
                age: 0,
                life: 0.9 + Math.random() * 0.5,
              });
            }
          }
        }
      }

      // Hover spotlight & gentle pollen shimmer trail over real peonies
      const { nx, ny } = this._screenToNorm(e.clientX, e.clientY);
      const inside = nx >= 0.03 && nx <= 0.97 && ny >= 0.03 && ny <= 0.96;
      let hoveredPeony = null;
      if (inside) {
        const { peony, dist } = this._findClosestPeony(nx, ny);
        if (peony && dist < peony.nr * 1.45) {
          hoveredPeony = peony;
        }
      }
      for (const p of this.peonies) {
        p.hoverTarget = p === hoveredPeony ? 1 : 0;
      }

      if (hoveredPeony) {
        const now = performance.now();
        if (now - this.lastShimmerAt > 65) {
          this.lastShimmerAt = now;
          this.sparkles.push({
            x: e.clientX + (Math.random() - 0.5) * 14,
            y: e.clientY + (Math.random() - 0.5) * 14,
            vx: (Math.random() - 0.5) * 16,
            vy: -(16 + Math.random() * 24),
            size: 1.5 + Math.random() * 2.1,
            age: 0,
            life: 0.75 + Math.random() * 0.45,
          });
        }
      }
    };

    this._onPointerUp = (e) => {
      if (!this.dragState) return;
      const st = this.dragState;
      const holdMs = performance.now() - st.holdStart;
      this.dragState = null;

      // #6 Press-and-Hold release: grand triple scent wave & lush bloom snap!
      if (st.inside && st.holdPeony && st.travel < 14 && holdMs >= 240) {
        const peony = st.holdPeony;
        const pt = this._localToScreen(peony.nx, peony.ny);
        peony.swellVel += 1.45;
        peony.glow = 1.0;
        this.bounceVel += 0.34;

        this.fragranceRings.push(
          { x: pt.x, y: pt.y, age: 0, life: 1.0, maxR: 76, delay: 0, alpha: 0.62 },
          { x: pt.x, y: pt.y, age: 0, life: 1.35, maxR: 128, delay: 0.14, alpha: 0.42 },
          { x: pt.x, y: pt.y, age: 0, life: 1.7, maxR: 178, delay: 0.28, alpha: 0.26 }
        );

        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * Math.PI * 2 + Math.random() * 0.2;
          const spd = 22 + Math.random() * 44;
          this.sparkles.push({
            x: pt.x + Math.cos(a) * 18,
            y: pt.y + Math.sin(a) * 18,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd - 26,
            size: 1.9 + Math.random() * 2.8,
            age: 0,
            life: 1.25 + Math.random() * 0.75,
          });
        }

        for (let i = 0; i < 5; i++) {
          this._spawnSingleFallingPetal(
            pt.x + (Math.random() - 0.5) * 44,
            pt.y + (Math.random() - 0.5) * 28,
            {
              vx: (Math.random() - 0.5) * 38,
              vy: 28 + Math.random() * 34,
              size: 11 + Math.random() * 9,
              swayAmp: 40 + Math.random() * 26,
              life: 4.5 + Math.random() * 1.8,
              canSettle: i < 2,
            }
          );
        }
        this.onPeonyHoldRelease(peony.idx);
        return;
      }

      if (st.travel < 12) {
        this._triggerPeonyBloom(e.clientX, e.clientY);
      } else if (st.inside && st.travel > 32) {
        for (let i = 0; i < 4; i++) {
          const p = this.peonies[Math.floor(Math.random() * this.peonies.length)];
          const pt = this._localToScreen(p.nx, p.ny);
          this._spawnSingleFallingPetal(pt.x, pt.y, {
            vx: (e.clientX - st.startX) * 0.14 + (Math.random() - 0.5) * 20,
            vy: 30 + Math.random() * 34,
            size: 11 + Math.random() * 8,
            canSettle: i === 0,
          });
        }
        this.bounceVel += 0.25;
        this.onSwipeRelease();
      }
    };

    this._onDeviceMotion = (e) => {
      if (!this.blooming) return;
      const acc = e.accelerationIncludingGravity;
      if (!acc) return;
      const mag = Math.hypot(acc.x || 0, acc.y || 0);
      const now = performance.now();
      if (mag > 18 && now - (this._lastMotionShake || 0) > 380) {
        this._lastMotionShake = now;
        this.tiltVel += (Math.random() > 0.5 ? 1 : -1) * 0.45;
        this.bounceVel += 0.3;
        // Also scatter floor petals back upward on phone shake!
        this._sweepFloorPetals(
          this.width * 0.5,
          this.height - 20,
          (Math.random() - 0.5) * 180,
          -140,
          this.width
        );
        for (let i = 0; i < 4; i++) {
          const p = this.peonies[Math.floor(Math.random() * this.peonies.length)];
          const pt = this._localToScreen(p.nx, p.ny);
          this._spawnSingleFallingPetal(pt.x, pt.y, {
            vx: (Math.random() - 0.5) * 44,
            vy: 36 + Math.random() * 42,
            size: 11 + Math.random() * 9,
            canSettle: i === 0,
          });
        }
      }
    };

    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onMove, { passive: true });
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
    window.addEventListener('devicemotion', this._onDeviceMotion, { passive: true });
  }

  _applyWindToParticle(pt, dt, strength = 1.0) {
    if (performance.now() - this.windLastMove > 180) return;
    const dx = pt.x - this.pointerX;
    const dy = pt.y - this.pointerY;
    const dist = Math.hypot(dx, dy);
    const radius = 155;
    if (dist > radius || dist < 1) return;
    const falloff = Math.pow(1 - dist / radius, 1.45) * strength;
    // Directional breeze + gentle perpendicular swirl vortex
    const swirlX = -dy / dist;
    const swirlY = dx / dist;
    const swirlAmt = Math.hypot(this.windX, this.windY) * 0.28;
    pt.vx += (this.windX * 0.65 + swirlX * swirlAmt) * falloff * dt * 5.2;
    pt.vy += (this.windY * 0.65 + swirlY * swirlAmt) * falloff * dt * 5.2;
    if (typeof pt.vrot === 'number') {
      pt.vrot += (this.windX * 0.008) * falloff * dt * 3;
    }
  }

  _drawGlowAura(ctx, cx, cy, size, alpha) {
    // #4 Soft warm candlelight breathing modulated by Nilüfer's song energy
    const e = this.audioEnergy;
    const auraR = size * (0.8 + e * 0.2);
    const g = ctx.createRadialGradient(
      cx,
      cy - size * 0.08,
      size * 0.04,
      cx,
      cy - size * 0.08,
      auraR
    );
    g.addColorStop(0, `rgba(255, 224, 194, ${(0.36 + e * 0.2) * alpha})`);
    g.addColorStop(0.38, `rgba(242, 162, 180, ${(0.18 + e * 0.12) * alpha})`);
    g.addColorStop(0.72, `rgba(148, 62, 94, ${(0.06 + e * 0.05) * alpha})`);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy - size * 0.08, auraR, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(cx, cy - size * 0.08);
    ctx.rotate(this.time * (0.036 + e * 0.015));
    const rayLen = auraR * (0.9 + e * 0.14);
    for (let i = 0; i < 12; i++) {
      ctx.rotate((Math.PI * 2) / 12);
      const rg = ctx.createLinearGradient(0, 0, 0, -rayLen);
      rg.addColorStop(0, `rgba(255, 232, 200, ${(0.062 + e * 0.058) * alpha})`);
      rg.addColorStop(1, 'rgba(255, 232, 200, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(-rayLen * 0.14, -rayLen);
      ctx.lineTo(rayLen * 0.14, -rayLen);
      ctx.lineTo(6, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _drawBokeh(ctx, offsetX, offsetY) {
    const e = this.audioEnergy;
    for (const b of this.bokeh) {
      const x =
        b.x * this.width + Math.sin(this.time * 0.4 + b.twinkle) * 14 + offsetX;
      const y = b.y * this.height + offsetY;
      const pulse = 0.65 + 0.35 * Math.sin(this.time * 1.4 + b.twinkle) + e * 0.35;
      const a = Math.min(0.55, b.alpha * pulse);
      const rad = b.r * (2.1 + e * 0.45);
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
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
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /**
   * Broad, soft, cupped flower petals (taç yaprak)
   * with NO pointed leaf tip and NO central midrib vein.
   */
  _drawFlowerPetal(ctx, size, palette, rot, tilt, variant = 0) {
    ctx.save();
    ctx.rotate(rot);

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

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.lineWidth = Math.max(0.7, size * 0.055);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -size * 0.08, size * 0.58, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();

    ctx.restore();
  }

  _updateAmbientPetalList(list, dt, alphaScale, windStrength, pOffX, pOffY) {
    const ctx = this.ctx;
    for (const pt of list) {
      this._applyWindToParticle(pt, dt, windStrength);
      // Relax softly back to gentle ambient drift velocity
      pt.vx = lerp(pt.vx, pt.baseVx, 1 - Math.exp(-1.4 * dt));
      pt.vy = lerp(pt.vy, pt.baseVy, 1 - Math.exp(-1.4 * dt));
      pt.vrot = lerp(pt.vrot, Math.sign(pt.vrot || 1) * 0.85, 1 - Math.exp(-1.2 * dt));

      pt.x += (pt.vx + Math.sin(this.time * 0.92 + pt.phase) * pt.swayAmp) * dt;
      pt.y += pt.vy * dt;
      pt.rot += pt.vrot * dt;
      pt.tilt += pt.vtilt * dt;

      if (pt.y > this.height + 36) {
        pt.y = -28;
        pt.x = Math.random() * this.width;
      }
      if (pt.y < -60) {
        pt.y = this.height + 24;
      }
      if (pt.x < -44) pt.x = this.width + 28;
      if (pt.x > this.width + 44) pt.x = -28;

      ctx.save();
      ctx.translate(pt.x + pOffX, pt.y + pOffY);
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

    // Decay wind smoothly when pointer pauses
    if (performance.now() - this.windLastMove > 140) {
      this.windX *= 0.86;
      this.windY *= 0.86;
    }

    // #2 Combine pointer parallax + iPhone 14 gyroscope 2.5D tilt
    const combinedPX = this.targetParallaxX + this.gyroX * 22;
    const combinedPY = this.targetParallaxY + this.gyroY * 14;
    const smooth = 1 - Math.exp(-5.4 * dt);
    this.anchorX = lerp(this.anchorX, this.targetAnchorX, smooth);
    this.anchorY = lerp(this.anchorY, this.targetAnchorY, smooth);
    this.drawH = lerp(this.drawH, this.targetDrawH, smooth);
    this.parallaxX = lerp(this.parallaxX, combinedPX, smooth);
    this.parallaxY = lerp(this.parallaxY, combinedPY, smooth);

    // Notify main.js for subtle 2.5D corner Polaroid parallax
    this.onParallaxUpdate({ px: this.parallaxX * 0.45, py: this.parallaxY * 0.45 });

    // Tactile whole-bouquet springs
    this.bounceVel += (-26 * this.bouncePos - 4.4 * this.bounceVel) * dt;
    this.bouncePos += this.bounceVel * dt;
    if (!this.dragState) {
      this.tiltVel += (-20 * this.tiltPos - 4.0 * this.tiltVel) * dt;
      this.tiltPos += this.tiltVel * dt;
      this.dragOffsetX = lerp(this.dragOffsetX, 0, smooth);
      this.dragOffsetY = lerp(this.dragOffsetY, 0, smooth);
    }

    // #6 Press-and-hold peony blooming progression
    const now = performance.now();
    const holdingPeony =
      this.dragState &&
      this.dragState.inside &&
      this.dragState.travel < 14 &&
      now - this.dragState.holdStart > 180
        ? this.dragState.holdPeony
        : null;

    for (const p of this.peonies) {
      p.swellVel += (-34 * p.swellPos - 4.6 * p.swellVel) * dt;
      p.swellPos += p.swellVel * dt;
      p.glow = Math.max(0, p.glow - dt * 0.95);
      p.hoverGlow = lerp(p.hoverGlow, p.hoverTarget, 1 - Math.exp(-7.0 * dt));

      if (p === holdingPeony) {
        p.holdBloom = Math.min(1, p.holdBloom + dt * 0.85);
        p.glow = Math.max(p.glow, 0.35 + p.holdBloom * 0.65);
        if (now - p.lastHoldSparkleAt > 110) {
          p.lastHoldSparkleAt = now;
          const pt = this._localToScreen(p.nx, p.ny);
          this.sparkles.push({
            x: pt.x + (Math.random() - 0.5) * 42,
            y: pt.y + (Math.random() - 0.5) * 28,
            vx: (Math.random() - 0.5) * 22,
            vy: -(24 + Math.random() * 34),
            size: 1.6 + Math.random() * 2.2,
            age: 0,
            life: 1.0 + Math.random() * 0.5,
          });
        }
      } else {
        p.holdBloom = lerp(p.holdBloom, 0, 1 - Math.exp(-6.5 * dt));
      }
    }

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // 1. Floating warm bokeh (deep layer: 0.42x parallax)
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
    this._drawBokeh(ctx, this.parallaxX * 0.42, this.parallaxY * 0.42);

    // 2. Audio-reactive candlelight aura & sunbeams (0.48x parallax)
    const auraX = this.anchorX + this.parallaxX * 0.48;
    const auraY = this.anchorY + this.parallaxY * 0.48;
    const auraAlpha = this.blooming ? clamp01(this.bloomTime / 0.95) * 0.94 : 0.28;
    this._drawGlowAura(ctx, auraX, auraY, this.drawH, auraAlpha);

    // 3. Back-layer drifting taç yaprak (0.72x parallax)
    this._updateAmbientPetalList(
      this.backPetals,
      dt,
      this.blooming ? 0.92 : 0.44,
      0.45,
      this.parallaxX * 0.72,
      this.parallaxY * 0.72
    );

    // 4. Settled sweepable floor petal bed (gentle romantic floor accent)
    for (let i = 0; i < this.floorPetals.length; i++) {
      const fp = this.floorPetals[i];
      fp.age += dt;
      ctx.save();
      ctx.translate(fp.x + this.parallaxX * 0.9, fp.y);
      ctx.scale(1.1, 0.42);
      ctx.globalAlpha = 0.62;
      this._drawFlowerPetal(ctx, fp.size, fp.palette, fp.rot, 0.2, fp.variant);
      ctx.restore();
    }

    // 5. Living peony bouquet (1.0x parallax + subtle 2.5D foreshortening & opposite shadow)
    const cx = this.anchorX + this.parallaxX + this.dragOffsetX;
    const cy = this.anchorY + this.parallaxY + this.dragOffsetY;

    if (this.blooming && this.imgLoaded) {
      const enterP = clamp01(this.bloomTime / 1.15);
      const enterEased = easeOutCubic(enterP);

      const floatY = Math.sin(this.time * 0.88) * 5.0 + (1 - enterEased) * 34;
      const swayRot =
        Math.sin(this.time * 0.65) * 0.012 + this.tiltPos + this.gyroX * 0.035;
      const breathScale =
        lerp(0.8, 1.0, enterEased) *
        (1 +
          Math.sin(this.time * 1.05) * 0.007 +
          this.audioEnergy * 0.012 +
          this.bouncePos * 0.08);
      // Subtle 2.5D perspective squeeze when tilted horizontally
      const perspX = 1 - Math.abs(this.parallaxX) * 0.0012;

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
      ctx.scale(breathScale * perspX, breathScale);
      ctx.globalAlpha = clamp01(enterP * 1.35);

      // Opposite-offset dynamic depth drop shadow
      ctx.shadowColor = 'rgba(10, 2, 10, 0.56)';
      ctx.shadowBlur = 40;
      ctx.shadowOffsetX = -this.parallaxX * 0.55;
      ctx.shadowOffsetY = 18 - this.parallaxY * 0.4;
      ctx.drawImage(this.img, -w * 0.5, -h * 0.5, w, h);
      ctx.shadowColor = 'transparent';

      // Draw alive, swelling, glowing individual peonies directly over the bouquet!
      for (const p of this.peonies) {
        const totalSwell = p.swellPos * 0.21 + p.hoverGlow * 0.055 + p.holdBloom * 0.32;
        const activeSwell = Math.abs(totalSwell) > 0.004;
        const activeGlow = p.glow > 0.01 || p.hoverGlow > 0.02 || p.holdBloom > 0.02;
        if (!activeSwell && !activeGlow) continue;

        const px = (p.nx - 0.5) * w;
        const py = (p.ny - 0.5) * h;

        if (p.sprite && activeSwell) {
          const sw = p.spriteFracW * w;
          const sh = p.spriteFracH * h;
          const bloomS = 1 + totalSwell;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(p.swellPos * 0.065 + p.holdBloom * 0.09);
          ctx.scale(bloomS, bloomS);
          ctx.drawImage(p.sprite, -sw * 0.5, -sh * 0.5, sw, sh);
          ctx.restore();
        }

        if (activeGlow) {
          const intensity = clamp01(
            p.glow * 0.58 + p.hoverGlow * 0.22 + p.holdBloom * 0.36
          );
          const gr = p.nr * w * (1.75 + p.holdBloom * 0.45);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const gg = ctx.createRadialGradient(px, py, gr * 0.06, px, py, gr);
          gg.addColorStop(0, `rgba(255, 234, 204, ${intensity})`);
          gg.addColorStop(0.42, `rgba(255, 190, 208, ${intensity * 0.48})`);
          gg.addColorStop(1, 'rgba(255, 190, 208, 0)');
          ctx.fillStyle = gg;
          ctx.beginPath();
          ctx.arc(px, py, gr, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      ctx.restore();

      const noteScreen = this._localToScreen(NOTE_ANCHOR_NORM.nx, NOTE_ANCHOR_NORM.ny);
      this.onNoteAnchorUpdate({
        x: noteScreen.x,
        y: noteScreen.y,
        rotDeg: (swayRot * 180) / Math.PI,
        visible: enterP > 0.42,
      });
    } else {
      this.onNoteAnchorUpdate({ x: 0, y: 0, rotDeg: 0, visible: false });
    }

    // 6. Concentric champagne-gold fragrance rings
    for (let i = this.fragranceRings.length - 1; i >= 0; i--) {
      const rp = this.fragranceRings[i];
      if (rp.delay > 0) {
        rp.delay -= dt;
        continue;
      }
      rp.age += dt;
      if (rp.age >= rp.life) {
        this.fragranceRings.splice(i, 1);
        continue;
      }
      const t = rp.age / rp.life;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 230, 206, ${(1 - t) * rp.alpha})`;
      ctx.lineWidth = 1.5 - t * 0.5;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, 12 + easeOutCubic(t) * rp.maxR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 7. Foreground drifting taç yaprak (1.48x parallax + full wind field)
    this._updateAmbientPetalList(
      this.frontPetals,
      dt,
      this.blooming ? 1.0 : 0.4,
      1.05,
      this.parallaxX * 0.48,
      this.parallaxY * 0.48
    );

    // 8. Opening-cascade, detached, shower & heart-finale taç yaprak
    const floorLineY = this.height - 20;
    for (let i = this.fallingPetals.length - 1; i >= 0; i--) {
      const bp = this.fallingPetals[i];
      bp.age += dt;
      this._applyWindToParticle(bp, dt, 1.15);
      // Soft air drag on strong wind kicks while keeping natural downward fall
      bp.vx *= Math.pow(0.55, dt);
      if (bp.vy < 42) bp.vy += 120 * dt;

      const sway = Math.sin(this.time * 1.45 + bp.phase) * bp.swayAmp * dt;
      bp.x += bp.vx * dt + sway;
      bp.y += bp.vy * dt;
      bp.rot += bp.vrot * dt;
      bp.tilt += bp.vtilt * dt;

      // Gently settle eligible petals onto the bottom floor bed
      if (
        bp.canSettle &&
        bp.vy > 0 &&
        bp.y >= floorLineY - Math.random() * 18 &&
        this.floorPetals.length < MAX_FLOOR_PETALS
      ) {
        this.fallingPetals.splice(i, 1);
        this.floorPetals.push({
          x: Math.max(18, Math.min(this.width - 18, bp.x)),
          y: floorLineY - Math.random() * 20,
          rot: bp.rot,
          size: bp.size,
          variant: bp.variant,
          palette: bp.palette,
          age: 0,
        });
        continue;
      }

      if (bp.age >= bp.life || bp.y > this.height + 64) {
        this.fallingPetals.splice(i, 1);
        continue;
      }

      const t = bp.age / bp.life;
      const fadeIn = clamp01(bp.age / 0.25);
      const fadeOut = t > 0.72 ? 1 - (t - 0.72) / 0.28 : 1;
      ctx.save();
      ctx.translate(bp.x + this.parallaxX * 0.35, bp.y + this.parallaxY * 0.35);
      ctx.globalAlpha = fadeIn * clamp01(fadeOut) * 0.94;
      this._drawFlowerPetal(ctx, bp.size, bp.palette, bp.rot, bp.tilt, bp.variant);
      ctx.restore();
    }

    // 9. Golden stardust / rising floral scent motes (wind-responsive!)
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const sp = this.sparkles[i];
      sp.age += dt;
      if (sp.age >= sp.life) {
        this.sparkles.splice(i, 1);
        continue;
      }
      this._applyWindToParticle(sp, dt, 0.75);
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
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
    if (this._onDeviceMotion) {
      window.removeEventListener('devicemotion', this._onDeviceMotion);
    }
  }
}
