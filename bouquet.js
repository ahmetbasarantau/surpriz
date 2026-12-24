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

// Sarah Bernhardt blush, ivory-cream, dusty rose & coral-peach peony petal palettes
const PEONY_PETALS = [
  { base: '#f09ab2', mid: '#f9cad6', edge: '#fff5f8' },
  { base: '#ead8d2', mid: '#fcf4f0', edge: '#ffffff' },
  { base: '#d96988', mid: '#f0a6bc', edge: '#ffe8ef' },
  { base: '#e89687', mid: '#f8c5b6', edge: '#fff4ee' },
  { base: '#f3b0c4', mid: '#fbd9e4', edge: '#fff9fb' },
  { base: '#c95676', mid: '#e890aa', edge: '#ffdbe6' },
];

export class BouquetCanvas {
  constructor(canvas, { onBloomTap } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onBloomTap = onBloomTap || (() => {});

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.time = 0;
    this.lastTs = performance.now();
    this.blooming = false;
    this.bloomTime = 0;
    this.cardVisible = true;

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
    this.anchorY = this.height * 0.5;
    this.targetAnchorX = this.anchorX;
    this.targetAnchorY = this.anchorY;
    this.drawH = 420;
    this.targetDrawH = 420;

    // Spring-bounce & warm glow pulse on flower taps
    this.bouncePos = 0;
    this.bounceVel = 0;
    this.glowBoost = 0;

    // Subtle pointer parallax
    this.parallaxX = 0;
    this.parallaxY = 0;
    this.targetParallaxX = 0;
    this.targetParallaxY = 0;

    // Layered particle collections
    this.bokeh = [];
    this.backPetals = [];
    this.frontPetals = [];
    this.burstPetals = [];
    this.sparkles = [];
    this.tapRipples = [];

    this._initParticles();
    this._resize();
    this._bindEvents();

    this._raf = requestAnimationFrame((ts) => this._frame(ts));
  }

  _initParticles() {
    const rng = seededRng(55992);

    // Ambient warm golden candlelight bokeh
    for (let i = 0; i < 44; i++) {
      this.bokeh.push({
        x: rng(),
        y: rng(),
        r: 2.5 + rng() * 14,
        vy: -(0.006 + rng() * 0.015),
        vx: (rng() - 0.5) * 0.005,
        alpha: 0.08 + rng() * 0.24,
        twinkle: rng() * Math.PI * 2,
        warm: rng() > 0.3,
      });
    }

    // Soft background plane drifting petals
    for (let i = 0; i < 18; i++) {
      this.backPetals.push(this._makeAmbientPetal(rng, true));
    }

    // Crisp foreground plane drifting petals
    for (let i = 0; i < 24; i++) {
      this.frontPetals.push(this._makeAmbientPetal(rng, false));
    }
  }

  _makeAmbientPetal(rng, isBack) {
    return {
      x: rng() * this.width,
      y: rng() * this.height,
      vx: (rng() - 0.5) * (isBack ? 18 : 28),
      vy: (isBack ? 16 : 26) + rng() * (isBack ? 24 : 38),
      rot: rng() * Math.PI * 2,
      vrot: (rng() - 0.5) * 1.9,
      flip: rng() * Math.PI * 2,
      vflip: 1.0 + rng() * 2.1,
      size: (isBack ? 7 : 10) + rng() * (isBack ? 6 : 9),
      palette: PEONY_PETALS[Math.floor(rng() * PEONY_PETALS.length)],
      phase: rng() * Math.PI * 2,
      swayAmp: (isBack ? 18 : 30) + rng() * 20,
      alpha: isBack ? 0.42 : 0.78,
    };
  }

  _computeLayout() {
    const w = this.width;
    const h = this.height;
    const isDesktop = w >= 860;

    if (isDesktop) {
      this.targetAnchorX = this.cardVisible ? w * 0.34 : w * 0.5;
      this.targetAnchorY = h * 0.485;
      const maxHByHeight = h * 0.79;
      const maxHByWidth = (w * (this.cardVisible ? 0.44 : 0.54)) / this.imgAspect;
      this.targetDrawH = Math.min(maxHByHeight, maxHByWidth, 680);
    } else {
      // Mobile: full bouquet framed cleanly above the poem card with balanced margins
      this.targetAnchorX = w * 0.5;
      this.targetAnchorY = this.cardVisible ? h * 0.345 : h * 0.47;
      const maxHByHeight = h * (this.cardVisible ? 0.53 : 0.72);
      const maxHByWidth = (w * 0.9) / this.imgAspect;
      this.targetDrawH = Math.min(maxHByHeight, maxHByWidth);
    }
    this.targetDrawH = Math.max(this.targetDrawH, 220);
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

  setCardVisible(visible) {
    this.cardVisible = Boolean(visible);
    this._computeLayout();
  }

  startBloom() {
    this.blooming = true;
    this.bloomTime = 0;
    this._computeLayout();
  }

  spawnBurstAt(x, y, count = 28) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 75 + Math.random() * 240;
      this.burstPetals.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 105,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 5.8,
        flip: Math.random() * Math.PI * 2,
        vflip: 2.6 + Math.random() * 4.8,
        size: 8 + Math.random() * 11,
        palette: PEONY_PETALS[Math.floor(Math.random() * PEONY_PETALS.length)],
        phase: Math.random() * Math.PI * 2,
        gravity: 130 + Math.random() * 55,
        drag: 0.62,
        age: 0,
        life: 1.8 + Math.random() * 1.4,
      });
    }
    for (let i = 0; i < Math.floor(count * 0.7); i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 190;
      this.sparkles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 55,
        size: 2.0 + Math.random() * 3.4,
        age: 0,
        life: 0.75 + Math.random() * 0.7,
      });
    }
  }

  /**
   * Lush cascading waterfall of realistic peony petals triggered immediately
   * when clicking "Mührü Aç ✨".
   */
  triggerOpeningPetalFall() {
    const count = 82;
    for (let i = 0; i < count; i++) {
      const spreadX = Math.random() * this.width;
      const startY = -30 - Math.random() * (this.height * 0.72);
      this.burstPetals.push({
        x: spreadX,
        y: startY,
        vx: (Math.random() - 0.5) * 65,
        vy: 95 + Math.random() * 145,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 3.8,
        flip: Math.random() * Math.PI * 2,
        vflip: 1.8 + Math.random() * 3.6,
        size: 9 + Math.random() * 13,
        palette: PEONY_PETALS[Math.floor(Math.random() * PEONY_PETALS.length)],
        phase: Math.random() * Math.PI * 2,
        gravity: 34 + Math.random() * 26,
        drag: 0.85,
        swayAmp: 36 + Math.random() * 34,
        age: 0,
        life: 4.0 + Math.random() * 2.2,
      });
    }

    for (let i = 0; i < 28; i++) {
      this.sparkles.push({
        x: this.width * (0.12 + Math.random() * 0.76),
        y: this.height * (0.04 + Math.random() * 0.6),
        vx: (Math.random() - 0.5) * 28,
        vy: 18 + Math.random() * 44,
        size: 2.2 + Math.random() * 3.6,
        age: 0,
        life: 1.6 + Math.random() * 1.1,
      });
    }
  }

  triggerPetalShower() {
    const count = 86;
    for (let i = 0; i < count; i++) {
      this.burstPetals.push({
        x: Math.random() * this.width,
        y: -24 - Math.random() * 260,
        vx: (Math.random() - 0.5) * 80,
        vy: 92 + Math.random() * 155,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 4.4,
        flip: Math.random() * Math.PI * 2,
        vflip: 2.0 + Math.random() * 3.8,
        size: 9 + Math.random() * 13,
        palette: PEONY_PETALS[Math.floor(Math.random() * PEONY_PETALS.length)],
        phase: Math.random() * Math.PI * 2,
        gravity: 38 + Math.random() * 28,
        drag: 0.86,
        swayAmp: 34 + Math.random() * 32,
        age: 0,
        life: 3.8 + Math.random() * 2.0,
      });
    }
    for (let i = 0; i < 28; i++) {
      this.sparkles.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height * 0.7,
        vx: (Math.random() - 0.5) * 24,
        vy: 16 + Math.random() * 38,
        size: 2.2 + Math.random() * 3.4,
        age: 0,
        life: 1.4 + Math.random() * 1.0,
      });
    }
  }

  _bindEvents() {
    this._onResize = () => this._resize();
    window.addEventListener('resize', this._onResize);

    this._onMove = (e) => {
      this.targetParallaxX = (e.clientX / Math.max(1, this.width) - 0.5) * 24;
      this.targetParallaxY = (e.clientY / Math.max(1, this.height) - 0.5) * 16;
    };
    window.addEventListener('pointermove', this._onMove, { passive: true });

    this._onPointerDown = (e) => {
      if (!this.blooming) return;
      const x = e.clientX;
      const y = e.clientY;
      this.spawnBurstAt(x, y, 28);
      this.tapRipples.push({ x, y, age: 0, life: 0.8 });

      // Bounce the peony bouquet gently if tapped near it
      const d = Math.hypot(x - this.anchorX, y - this.anchorY);
      if (d < this.drawH * 0.65) {
        this.bounceVel += 0.38;
        this.glowBoost = 1.0;
      }
      this.onBloomTap(x, y);
    };
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
  }

  _drawGlowAura(ctx, cx, cy, size, alpha) {
    const auraR = size * 0.78;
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
    ctx.rotate(this.time * 0.04);
    for (let i = 0; i < 12; i++) {
      ctx.rotate((Math.PI * 2) / 12);
      const rg = ctx.createLinearGradient(0, 0, 0, -auraR * 0.94);
      rg.addColorStop(0, `rgba(255, 232, 200, ${0.07 * alpha})`);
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
   * Draws a lush, cupped, softly ruffled curved peony petal with gradient depth
   * and a delicate translucent silk edge highlight.
   */
  _drawPeonyPetal(ctx, size, palette, rot, flip) {
    ctx.save();
    ctx.rotate(rot);
    const scaleX = Math.cos(flip) * 0.62 + 0.38;
    ctx.scale(scaleX, 1);

    const g = ctx.createLinearGradient(0, size * 0.85, 0, -size * 0.95);
    g.addColorStop(0, palette.base);
    g.addColorStop(0.52, palette.mid);
    g.addColorStop(1, palette.edge);

    ctx.fillStyle = g;
    ctx.beginPath();
    // Narrow curved peony base widening into a softly ruffled scalloped tip
    ctx.moveTo(0, size * 0.92);
    ctx.bezierCurveTo(
      -size * 0.42,
      size * 0.62,
      -size * 0.96,
      size * 0.08,
      -size * 0.78,
      -size * 0.54
    );
    ctx.quadraticCurveTo(-size * 0.46, -size * 0.98, -size * 0.14, -size * 0.84);
    ctx.quadraticCurveTo(0, -size * 1.04, size * 0.18, -size * 0.84);
    ctx.quadraticCurveTo(size * 0.5, -size * 0.96, size * 0.8, -size * 0.5);
    ctx.bezierCurveTo(
      size * 0.98,
      size * 0.08,
      size * 0.44,
      size * 0.62,
      0,
      size * 0.92
    );
    ctx.closePath();
    ctx.fill();

    // Subtle translucent satin sheen vein
    ctx.strokeStyle = 'rgba(255, 250, 252, 0.34)';
    ctx.lineWidth = Math.max(0.6, size * 0.05);
    ctx.beginPath();
    ctx.moveTo(0, size * 0.74);
    ctx.quadraticCurveTo(-size * 0.06, 0, 0, -size * 0.62);
    ctx.stroke();

    ctx.restore();
  }

  _updateAmbientPetalList(list, dt, alphaScale) {
    const ctx = this.ctx;
    for (const pt of list) {
      pt.x += (pt.vx + Math.sin(this.time * 1.05 + pt.phase) * pt.swayAmp) * dt;
      pt.y += pt.vy * dt;
      pt.rot += pt.vrot * dt;
      pt.flip += pt.vflip * dt;

      if (pt.y > this.height + 28) {
        pt.y = -24;
        pt.x = Math.random() * this.width;
      }
      if (pt.x < -36) pt.x = this.width + 24;
      if (pt.x > this.width + 36) pt.x = -24;

      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.globalAlpha = pt.alpha * alphaScale;
      this._drawPeonyPetal(ctx, pt.size, pt.palette, pt.rot, pt.flip);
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

    // Smooth layout & parallax transitions
    const smooth = 1 - Math.exp(-5.2 * dt);
    this.anchorX = lerp(this.anchorX, this.targetAnchorX, smooth);
    this.anchorY = lerp(this.anchorY, this.targetAnchorY, smooth);
    this.drawH = lerp(this.drawH, this.targetDrawH, smooth);
    this.parallaxX = lerp(this.parallaxX, this.targetParallaxX, smooth);
    this.parallaxY = lerp(this.parallaxY, this.targetParallaxY, smooth);

    // Elastic tap spring physics
    this.bounceVel += (-30 * this.bouncePos - 4.8 * this.bounceVel) * dt;
    this.bouncePos += this.bounceVel * dt;
    this.glowBoost = Math.max(0, this.glowBoost - dt * 1.25);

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
      ? clamp01(this.bloomTime / 0.95) * (0.94 + this.glowBoost * 0.28)
      : 0.28;
    this._drawGlowAura(ctx, cx, cy, this.drawH, auraAlpha);

    // 3. Back-layer drifting petals (behind the bouquet for rich depth)
    this._updateAmbientPetalList(this.backPetals, dt, this.blooming ? 0.95 : 0.45);

    // 4. Living lush peony-heavy bouquet artwork
    if (this.blooming && this.imgLoaded) {
      const enterP = clamp01(this.bloomTime / 1.15);
      const enterEased = easeOutCubic(enterP);

      const floatY = Math.sin(this.time * 0.92) * 5.2 + (1 - enterEased) * 38;
      const swayRot = Math.sin(this.time * 0.68) * 0.015;
      const breathScale =
        lerp(0.78, 1.0, enterEased) *
        (1 + Math.sin(this.time * 1.1) * 0.008 + this.bouncePos * 0.12);

      const w = this.drawH * this.imgAspect;
      const h = this.drawH;

      ctx.save();
      ctx.translate(cx, cy + floatY);
      ctx.rotate(swayRot);
      ctx.scale(breathScale, breathScale);
      ctx.globalAlpha = clamp01(enterP * 1.35);

      // Soft warm drop shadow behind the bouquet so peonies float with depth
      ctx.shadowColor = 'rgba(10, 2, 10, 0.56)';
      ctx.shadowBlur = 38;
      ctx.shadowOffsetY = 18;
      ctx.drawImage(this.img, -w * 0.5, -h * 0.5, w, h);

      // Subtle rose-gold glow bloom on tap
      if (this.glowBoost > 0.02) {
        ctx.shadowColor = 'transparent';
        const hg = ctx.createRadialGradient(0, -h * 0.1, h * 0.04, 0, -h * 0.1, h * 0.52);
        hg.addColorStop(0, `rgba(255, 224, 200, ${this.glowBoost * 0.24})`);
        hg.addColorStop(1, 'rgba(255, 224, 200, 0)');
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(0, -h * 0.1, h * 0.52, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 5. Soft tap ripples
    for (let i = this.tapRipples.length - 1; i >= 0; i--) {
      const rp = this.tapRipples[i];
      rp.age += dt;
      if (rp.age >= rp.life) {
        this.tapRipples.splice(i, 1);
        continue;
      }
      const t = rp.age / rp.life;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 224, 204, ${(1 - t) * 0.45})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, 14 + easeOutCubic(t) * 68, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 6. Foreground drifting peony petals
    this._updateAmbientPetalList(this.frontPetals, dt, this.blooming ? 1.0 : 0.42);

    // 7. Interactive burst petals, opening cascade & flower shower
    for (let i = this.burstPetals.length - 1; i >= 0; i--) {
      const bp = this.burstPetals[i];
      bp.age += dt;
      if (bp.age >= bp.life || bp.y > this.height + 60) {
        this.burstPetals.splice(i, 1);
        continue;
      }
      bp.vy += (bp.gravity ?? 120) * dt;
      bp.vx *= Math.pow(bp.drag ?? 0.68, dt);
      const sway = bp.swayAmp ? Math.sin(this.time * 1.9 + bp.phase) * bp.swayAmp * dt : 0;
      bp.x += bp.vx * dt + sway;
      bp.y += bp.vy * dt;
      bp.rot += bp.vrot * dt;
      bp.flip += bp.vflip * dt;
      const t = bp.age / bp.life;
      const fadeOut = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1;
      ctx.save();
      ctx.translate(bp.x, bp.y);
      ctx.globalAlpha = clamp01(fadeOut) * 0.94;
      this._drawPeonyPetal(ctx, bp.size, bp.palette, bp.rot, bp.flip);
      ctx.restore();
    }

    // 8. Golden stardust sparkles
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
