// Photorealistic Layered Peony Bouquet Engine (V17)
// Powered by Colab Depth-Anything-V2 + SAM-ViT-Huge 12-Bloom Layers
// + Inpainted Foliage Backing + 11 Macro RealVisXL Peony Petals
// + True Bouquet-Object <-> Petal Collision, Resting, Deflection & Breeze Physics

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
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

// Fallback color palettes used ONLY during the brief ms before petal WebPs finish loading
const FALLBACK_PETALS = {
  blush: { claw: '#e895ae', body: '#f7c2d2', rim: '#fff5f8' },
  ivory: { claw: '#e5d1ca', body: '#faf0eb', rim: '#ffffff' },
  rose: { claw: '#c95c7c', body: '#e895ae', rim: '#ffe0ea' },
  coral: { claw: '#e39684', body: '#f7c7b8', rim: '#fff4ee' },
};
const COLOR_KEYS = ['blush', 'ivory', 'rose', 'coral'];

// Anchor position where the real miniature poem card tucks onto the bouquet's linen fold
const NOTE_ANCHOR_NORM = { nx: 0.65, ny: 0.72 };
const MAX_FLOOR_PETALS = 34;
const MAX_RESTING_PETALS = 10;
const MAX_RESTING_PER_PEONY = 2;
const MID_LAYER_Z_SPLIT = 0.72; // Petals on layer 1 drift BETWEEN back blooms (z<0.72) and front blooms (z>=0.72)

// Denemelik: Altın ateşböcekleri + parmak izi ışıltısı (kaldırmak için false yap)
const ENABLE_FIREFLIES_TRAIL = true;

export class BouquetCanvas {
  constructor(
    canvas,
    {
      onBloomTap,
      onBloomDoubleTap,
      onPeonyHoldRelease,
      onSwipeRelease,
      onNoteAnchorUpdate,
      onParallaxUpdate,
    } = {}
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onBloomTap = onBloomTap || (() => {});
    this.onBloomDoubleTap = onBloomDoubleTap || (() => {});
    this.onPeonyHoldRelease = onPeonyHoldRelease || (() => {});
    this.onSwipeRelease = onSwipeRelease || (() => {});
    this.onNoteAnchorUpdate = onNoteAnchorUpdate || (() => {});
    this.onParallaxUpdate = onParallaxUpdate || (() => {});
    this.lastTapAt = 0;
    this.lastTapX = 0;
    this.lastTapY = 0;
    this.fireflies = [];
    this.trailMotes = [];
    this.lastTrailAt = 0;
    this._initFireflies();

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

    // Base fallback artwork (zero flash while layered assets stream in)
    this.imgLoaded = false;
    this.imgAspect = 796 / 934;
    this.imgW = 796;
    this.imgH = 934;
    this.img = new Image();
    this.img.decoding = 'async';
    this.img.onload = () => {
      this.imgLoaded = true;
      if (this.img.naturalHeight > 0) {
        this.imgW = this.img.naturalWidth;
        this.imgH = this.img.naturalHeight;
        this.imgAspect = this.imgW / this.imgH;
      }
      this._computeLayout();
    };
    this.img.src = './assets/bouquet.webp';

    // Layered photorealistic assets (V17 Colab overhaul)
    this.layersReady = false;
    this.baseImg = null;
    this.peonies = [];
    this.petalsByColor = { blush: [], ivory: [], rose: [], coral: [] };
    this.allPetalSprites = [];
    this.petalsLoaded = false;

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

    // #1 Interactive Wind Field (swirls petals, rustles blooms & sweeps floor/resting petals)
    this.windX = 0;
    this.windY = 0;
    this.pointerX = -999;
    this.pointerY = -999;
    this.windLastMove = 0;
    this.prevPointerX = -999;
    this.prevPointerY = -999;
    this.lastShimmerAt = 0;
    this.lastBrushPeonyAt = 0;

    // Current transformed bouquet rectangle (updated every frame)
    this.lastRect = { cx: 0, cy: 0, w: 0, h: 0, rot: 0, scale: 1 };

    // Layered visual collections
    this.bokeh = [];
    this.backPetals = [];
    this.frontPetals = [];
    this.fallingPetals = [];
    this.restingPetals = []; // Petals physically caught & resting on real peony blooms!
    this.floorPetals = [];
    this.sparkles = [];
    this.fragranceRings = [];

    this._initParticles();
    this._resize();
    this._bindEvents();
    this._loadLayeredAssets();

    this._raf = requestAnimationFrame((ts) => this._frame(ts));
  }

  _loadImgAsync(src) {
    return new Promise((resolve) => {
      const im = new Image();
      im.decoding = 'async';
      im.onload = () => resolve(im);
      im.onerror = () => resolve(null);
      im.src = src;
    });
  }

  async _loadLayeredAssets() {
    try {
      const res = await fetch('./assets/bouquet/bouquet_manifest.json?v=17');
      if (!res.ok) return;
      const man = await res.json();
      if (man.width && man.height) {
        this.imgW = man.width;
        this.imgH = man.height;
        this.imgAspect = man.width / man.height;
      }

      const basePromise = this._loadImgAsync('./assets/bouquet/bouquet_base.webp?v=17');
      const peonyList = Array.isArray(man.peonies) ? man.peonies : [];
      const peonyPromises = peonyList.map((rec) =>
        this._loadImgAsync(`./assets/bouquet/${rec.file}?v=17`).then((sp) => ({
          rec,
          sp,
        }))
      );

      const petalList = Array.isArray(man.petals) ? man.petals : [];
      const petalPromises = petalList.map((rec) =>
        this._loadImgAsync(`./assets/bouquet/${rec.file}?v=17`).then((sp) => ({
          rec,
          sp,
        }))
      );

      const [baseImg, loadedPeonies, loadedPetals] = await Promise.all([
        basePromise,
        Promise.all(peonyPromises),
        Promise.all(petalPromises),
      ]);

      // Store curated photorealistic macro petal sprites grouped by botanical color
      const byCol = { blush: [], ivory: [], rose: [], coral: [] };
      const allP = [];
      for (const { rec, sp } of loadedPetals) {
        if (!sp) continue;
        const cKey = byCol[rec.color] ? rec.color : 'blush';
        byCol[cKey].push(sp);
        allP.push({ sprite: sp, color: cKey });
      }
      if (allP.length > 0) {
        this.petalsByColor = byCol;
        this.allPetalSprites = allP;
        this.petalsLoaded = true;
        // Upgrade existing ambient & active petals immediately to photorealistic sprites
        for (const pt of [...this.backPetals, ...this.frontPetals, ...this.fallingPetals]) {
          if (!pt.sprite) {
            const pick = this._pickPetalSprite(pt.color);
            pt.sprite = pick.sprite;
            pt.color = pick.color;
          }
        }
      }

      // Build back-to-front depth-sorted live peony objects with independent stem springs
      const built = [];
      for (const { rec, sp } of loadedPeonies) {
        if (!sp) continue;
        built.push({
          id: rec.id,
          idx: rec.id,
          color: rec.color || 'blush',
          nx: rec.nx,
          ny: rec.ny,
          nr: rec.nr,
          z: rec.z,
          bbox: rec.bbox,
          inBase: Boolean(rec.inBase),
          sprite: sp,
          phase: rec.id * 1.13 + (rec.z || 0.5) * 3.1,
          // Independent 2D stem flex + nod/rotation + swell springs
          ox: 0,
          oy: 0,
          ovx: 0,
          ovy: 0,
          rotPos: 0,
          rotVel: 0,
          swellPos: 0,
          swellVel: 0,
          glow: 0,
          hoverGlow: 0,
          hoverTarget: 0,
          holdBloom: 0,
          lastHoldSparkleAt: 0,
          // Live screen-space bounds updated every frame for real bloom <-> petal physics
          screenX: 0,
          screenY: 0,
          screenR: 48,
        });
      }
      built.sort((a, b) => a.z - b.z);

      if (baseImg && built.length === peonyList.length && built.length >= 10) {
        this.baseImg = baseImg;
        this.peonies = built;
        this.layersReady = true;
        this.imgLoaded = true;
        this._computeLayout();
      }
    } catch {
      // Keep fallback bouquet.webp seamlessly on network glitch
    }
  }

  _pickPetalSprite(preferredColor = null) {
    if (this.allPetalSprites.length === 0) {
      const c = preferredColor && FALLBACK_PETALS[preferredColor] ? preferredColor : 'blush';
      return { sprite: null, color: c };
    }
    if (
      preferredColor &&
      this.petalsByColor[preferredColor] &&
      this.petalsByColor[preferredColor].length > 0
    ) {
      const arr = this.petalsByColor[preferredColor];
      return {
        sprite: arr[Math.floor(Math.random() * arr.length)],
        color: preferredColor,
      };
    }
    const pick = this.allPetalSprites[Math.floor(Math.random() * this.allPetalSprites.length)];
    return { sprite: pick.sprite, color: pick.color };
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
    const color = COLOR_KEYS[Math.floor(rng() * COLOR_KEYS.length)];
    return {
      x: rng() * this.width,
      y: rng() * this.height,
      vx: (rng() - 0.5) * (isBack ? 12 : 20),
      vy: (isBack ? 13 : 19) + rng() * (isBack ? 16 : 24),
      baseVx: (rng() - 0.5) * (isBack ? 12 : 20),
      baseVy: (isBack ? 13 : 19) + rng() * (isBack ? 16 : 24),
      rot: rng() * Math.PI * 2,
      vrot: (rng() - 0.5) * 0.95,
      pitch: rng() * Math.PI * 2,
      vpitch: 0.9 + rng() * 1.35,
      roll: rng() * Math.PI * 2,
      vroll: 0.7 + rng() * 1.25,
      size: (isBack ? 16 : 21) + rng() * (isBack ? 9 : 13),
      color,
      sprite: null,
      flipX: rng() > 0.5,
      phase: rng() * Math.PI * 2,
      swayAmp: (isBack ? 18 : 30) + rng() * 20,
      alpha: isBack ? 0.52 : 0.92,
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
    const count = 68;
    for (let i = 0; i < count; i++) {
      const layer = i % 5 === 0 ? 0 : i % 3 === 0 ? 1 : 2;
      this._spawnSingleFallingPetal(
        Math.random() * this.width,
        -36 - Math.random() * (this.height * 0.7),
        {
          vy: 42 + Math.random() * 56,
          size: (layer === 0 ? 18 : 22) + Math.random() * 15,
          life: 6.2 + Math.random() * 3.0,
          canSettle: i % 2 === 0,
          depthLayer: layer,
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
    const count = 72;
    for (let i = 0; i < count; i++) {
      const layer = i % 5 === 0 ? 0 : i % 3 === 0 ? 1 : 2;
      this._spawnSingleFallingPetal(
        Math.random() * this.width,
        -30 - Math.random() * 320,
        {
          vy: 44 + Math.random() * 58,
          size: (layer === 0 ? 18 : 22) + Math.random() * 16,
          life: 5.8 + Math.random() * 2.6,
          canSettle: i % 2 === 0,
          depthLayer: layer,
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
   * #5 Grand heart-shaped photorealistic taç yaprak burst & golden shimmer finale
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
      const outX = hx * scale * 0.16;
      const outY = hy * scale * 0.12 + 24;
      this._spawnSingleFallingPetal(px, py, {
        vx: outX + (Math.random() - 0.5) * 14,
        vy: outY + Math.random() * 20,
        size: 20 + Math.random() * 13,
        swayAmp: 28 + Math.random() * 20,
        life: 5.5 + Math.random() * 2.2,
        canSettle: i % 3 === 0,
        depthLayer: i % 4 === 0 ? 1 : 2,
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
    for (const p of this.peonies) {
      p.swellVel += 0.55 + Math.random() * 0.35;
      p.glow = Math.max(p.glow, 0.45);
    }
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

  _nudgePeony(peony, fx, fy, swell = 0, ripple = true) {
    if (!peony) return;
    peony.ovx += clamp(fx, -140, 140);
    peony.ovy += clamp(fy, -140, 140);
    peony.rotVel += clamp(fx * 0.012, -1.6, 1.6);
    if (swell) peony.swellVel += swell;

    if (!ripple) return;
    // Coupled neighbor stem ripple so surrounding flowers gently react like a real tied bouquet!
    for (const other of this.peonies) {
      if (other === peony) continue;
      const dist = Math.hypot(other.nx - peony.nx, other.ny - peony.ny);
      if (dist < 0.28) {
        const w = (1 - dist / 0.28) * 0.42;
        other.ovx += fx * w;
        other.ovy += fy * w;
        other.rotVel += fx * 0.006 * w;
        if (swell) other.swellVel += swell * w * 0.72;
        other.glow = Math.max(other.glow, 0.22 * w);
      }
    }
  }

  _releaseRestingPetalsNear(px, py, vx, vy, radius = 110, targetPeony = null) {
    for (let i = this.restingPetals.length - 1; i >= 0; i--) {
      const rp = this.restingPetals[i];
      const worldX = rp.peony.screenX + rp.relX;
      const worldY = rp.peony.screenY + rp.relY;
      const matchPeony = targetPeony && rp.peony === targetPeony;
      const near = Math.hypot(worldX - px, worldY - py) < radius;
      if (!matchPeony && !near) continue;

      this.restingPetals.splice(i, 1);
      this.fallingPetals.push({
        x: worldX,
        y: worldY - 2,
        vx: vx * 0.45 + (Math.random() - 0.5) * 44,
        vy: -(52 + Math.random() * 58) + Math.min(0, vy * 0.22),
        rot: rp.rot,
        vrot: (Math.random() - 0.5) * 3.0,
        pitch: Math.random() * Math.PI * 2,
        vpitch: 1.8 + Math.random() * 1.8,
        roll: Math.random() * Math.PI * 2,
        vroll: 1.5 + Math.random() * 1.6,
        size: rp.size,
        color: rp.color,
        sprite: rp.sprite,
        flipX: rp.flipX,
        phase: Math.random() * Math.PI * 2,
        swayAmp: 34 + Math.random() * 24,
        age: 0,
        life: 5.2 + Math.random() * 2.2,
        canSettle: true,
        depthLayer: rp.peony.z >= MID_LAYER_Z_SPLIT ? 2 : 1,
        hitCooldown: 0.55,
      });
    }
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
          vrot: (Math.random() - 0.5) * 3.4,
          pitch: Math.random() * Math.PI * 2,
          vpitch: 2.2 + Math.random() * 2.0,
          roll: Math.random() * Math.PI * 2,
          vroll: 1.8 + Math.random() * 1.8,
          size: fp.size,
          color: fp.color,
          sprite: fp.sprite,
          flipX: fp.flipX,
          phase: Math.random() * Math.PI * 2,
          swayAmp: 36 + Math.random() * 26,
          age: 0,
          life: 4.5 + Math.random() * 2.0,
          canSettle: true,
          depthLayer: 2,
          hitCooldown: 0.4,
        });
      }
    }
  }

  _spawnSingleFallingPetal(x, y, opts = {}) {
    const pick = this._pickPetalSprite(opts.color || null);
    this.fallingPetals.push({
      x,
      y,
      vx: opts.vx ?? (Math.random() - 0.5) * 28,
      vy: opts.vy ?? 38 + Math.random() * 34,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 1.55,
      pitch: Math.random() * Math.PI * 2,
      vpitch: 1.2 + Math.random() * 1.9,
      roll: Math.random() * Math.PI * 2,
      vroll: 0.9 + Math.random() * 1.6,
      size: opts.size ?? 20 + Math.random() * 14,
      color: pick.color,
      sprite: pick.sprite,
      flipX: Math.random() > 0.5,
      phase: Math.random() * Math.PI * 2,
      swayAmp: opts.swayAmp ?? 30 + Math.random() * 26,
      age: 0,
      life: opts.life ?? 4.8 + Math.random() * 2.2,
      canSettle: Boolean(opts.canSettle),
      depthLayer: opts.depthLayer ?? (Math.random() < 0.28 ? 1 : 2),
      hitCooldown: opts.hitCooldown ?? 0,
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
      peony.glow = 1.0;
      const pt = this._localToScreen(peony.nx, peony.ny);
      const pushX = (nx - 0.5) * 42;
      const pushY = 26;
      this._nudgePeony(peony, pushX, pushY, 1.95, true);
      this._releaseRestingPetalsNear(pt.x, pt.y, pushX * 2.2, -50, 96, peony);

      this.tiltVel += (nx - 0.5) * 0.38;
      this.bounceVel += 0.32;

      this.fragranceRings.push(
        { x: pt.x, y: pt.y, age: 0, life: 0.95, maxR: 68, delay: 0, alpha: 0.58 },
        { x: pt.x, y: pt.y, age: 0, life: 1.35, maxR: 112, delay: 0.14, alpha: 0.36 }
      );

      for (let i = 0; i < 14; i++) {
        this.sparkles.push({
          x: pt.x + (Math.random() - 0.5) * 58,
          y: pt.y + (Math.random() - 0.5) * 32,
          vx: (Math.random() - 0.5) * 24,
          vy: -(24 + Math.random() * 48),
          size: 1.7 + Math.random() * 2.8,
          age: 0,
          life: 1.15 + Math.random() * 0.75,
        });
      }

      // Emit 3-4 EXACT color-matched photorealistic macro petals from THIS peony!
      const detachCount = 3 + Math.floor(Math.random() * 2);
      for (let i = 0; i < detachCount; i++) {
        this._spawnSingleFallingPetal(
          pt.x + (Math.random() - 0.5) * 36,
          pt.y + (Math.random() - 0.5) * 24,
          {
            color: peony.color,
            vx: (Math.random() - 0.5) * 44,
            vy: 28 + Math.random() * 32,
            size: 20 + Math.random() * 14,
            swayAmp: 36 + Math.random() * 24,
            life: 5.2 + Math.random() * 2.2,
            canSettle: true,
            depthLayer: peony.z >= MID_LAYER_Z_SPLIT ? 2 : 1,
            hitCooldown: 0.45,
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
        size: 19 + Math.random() * 10,
        life: 4.5 + Math.random() * 1.8,
        canSettle: true,
        depthLayer: 2,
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

      // #1 Update wind field velocity & lift resting/floor petals!
      let wdx = 0;
      let wdy = 0;
      if (this.prevPointerX > -500) {
        wdx = e.clientX - this.prevPointerX;
        wdy = e.clientY - this.prevPointerY;
        this.windX = clamp(wdx * 16, -420, 420);
        this.windY = clamp(wdy * 16, -420, 420);
        this.windLastMove = performance.now();
        if (this.blooming && Math.hypot(wdx, wdy) > 2) {
          this._sweepFloorPetals(e.clientX, e.clientY, this.windX, this.windY, 118);
          this._releaseRestingPetalsNear(e.clientX, e.clientY, this.windX, this.windY, 108);
        }
      }
      this.pointerX = e.clientX;
      this.pointerY = e.clientY;
      this.prevPointerX = e.clientX;
      this.prevPointerY = e.clientY;

      if (!this.blooming) return;

      // Gentle real-time brushing against individual flowers (even without holding!)
      const now = performance.now();
      const { nx, ny } = this._screenToNorm(e.clientX, e.clientY);
      const inside = nx >= 0.03 && nx <= 0.97 && ny >= 0.03 && ny <= 0.96;
      let hoveredPeony = null;
      if (inside && this.peonies.length > 0) {
        const { peony, dist } = this._findClosestPeony(nx, ny);
        if (peony && dist < peony.nr * 1.35) {
          hoveredPeony = peony;
        }
      }
      for (const p of this.peonies) {
        p.hoverTarget = p === hoveredPeony ? 1 : 0;
      }

      if (hoveredPeony && Math.hypot(wdx, wdy) > 4 && now - this.lastBrushPeonyAt > 90) {
        this.lastBrushPeonyAt = now;
        this._nudgePeony(hoveredPeony, clamp(wdx * 3.8, -55, 55), clamp(wdy * 3.2, -45, 45), 0.14, true);
      }

      // Active tactile drag-to-cradle & color-matched petal shedding while shaking!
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
          this.dragOffsetX = clamp(dx * 0.26, -34, 34);
          this.dragOffsetY = clamp(dy * 0.18, -20, 20);
          this.tiltPos = clamp(dx * 0.002, -0.20, 0.20);
          this.tiltVel = 0;

          this.dragState.shakeAccum += stepDist;
          if (
            this.dragState.shakeAccum >= 28 &&
            now - this.dragState.lastShakePetalAt > 62
          ) {
            this.dragState.shakeAccum -= 28;
            this.dragState.lastShakePetalAt = now;
            const shedCount = 1 + (Math.random() > 0.5 ? 1 : 0);
            for (let i = 0; i < shedCount; i++) {
              const p =
                hoveredPeony && i === 0
                  ? hoveredPeony
                  : this.peonies[Math.floor(Math.random() * this.peonies.length)];
              if (!p) continue;
              const pt = this._localToScreen(p.nx, p.ny);
              this._nudgePeony(p, clamp(-stepX * 2.4, -50, 50), 16, 0.36, false);
              this._releaseRestingPetalsNear(pt.x, pt.y, -stepX * 3, -38, 72, p);
              this._spawnSingleFallingPetal(
                pt.x + (Math.random() - 0.5) * 30,
                pt.y + (Math.random() - 0.5) * 20,
                {
                  color: p.color,
                  vx: clamp(-stepX * 2.1, -90, 90) + (Math.random() - 0.5) * 26,
                  vy: 34 + Math.random() * 34,
                  size: 20 + Math.random() * 14,
                  swayAmp: 34 + Math.random() * 24,
                  life: 5.0 + Math.random() * 2.2,
                  canSettle: i === 0,
                  depthLayer: p.z >= MID_LAYER_Z_SPLIT ? 2 : 1,
                  hitCooldown: 0.45,
                }
              );
            }
            if (Math.random() > 0.45 && this.peonies.length > 0) {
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

      if (hoveredPeony && now - this.lastShimmerAt > 65) {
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

      // Denemelik: Parmak izi altın stardust parıltısı
      if (ENABLE_FIREFLIES_TRAIL && Math.hypot(wdx, wdy) > 2.2 && now - this.lastTrailAt > 26) {
        this.lastTrailAt = now;
        const n = Math.hypot(wdx, wdy) > 12 ? 2 : 1;
        for (let k = 0; k < n; k++) {
          this.trailMotes.push({
            x: e.clientX + (Math.random() - 0.5) * 12,
            y: e.clientY + (Math.random() - 0.5) * 12,
            vx: (Math.random() - 0.5) * 20 - wdx * 0.14,
            vy: -(10 + Math.random() * 22) - wdy * 0.10,
            size: 1.4 + Math.random() * 2.3,
            age: 0,
            life: 0.65 + Math.random() * 0.45,
            hue: Math.random() > 0.32 ? '#ffe5b2' : '#ffd2dc',
          });
        }
        if (this.trailMotes.length > 44) {
          this.trailMotes.splice(0, this.trailMotes.length - 44);
        }
      }
    };

    this._onPointerUp = (e) => {
      if (!this.dragState) return;
      const st = this.dragState;
      const holdMs = performance.now() - st.holdStart;
      this.dragState = null;

      // #6 Press-and-Hold release: grand triple scent wave & lush color-matched petal bloom!
      if (st.inside && st.holdPeony && st.travel < 14 && holdMs >= 240) {
        const peony = st.holdPeony;
        const pt = this._localToScreen(peony.nx, peony.ny);
        peony.glow = 1.0;
        this._nudgePeony(peony, 0, -24, 1.45, true);
        this._releaseRestingPetalsNear(pt.x, pt.y, 0, -85, 110, peony);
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
              color: peony.color,
              vx: (Math.random() - 0.5) * 46,
              vy: 26 + Math.random() * 30,
              size: 20 + Math.random() * 14,
              swayAmp: 36 + Math.random() * 26,
              life: 5.2 + Math.random() * 2.2,
              canSettle: i < 3,
              depthLayer: peony.z >= MID_LAYER_Z_SPLIT ? 2 : 1,
              hitCooldown: 0.45,
            }
          );
        }
        this.onPeonyHoldRelease(peony.idx);
        return;
      }

      if (st.travel < 12) {
        const tapNow = performance.now();
        if (
          st.inside &&
          tapNow - this.lastTapAt < 340 &&
          Math.hypot(e.clientX - this.lastTapX, e.clientY - this.lastTapY) < 46
        ) {
          this.lastTapAt = 0;
          this.triggerHeartFinale();
          this.onBloomDoubleTap();
          return;
        }
        this.lastTapAt = tapNow;
        this.lastTapX = e.clientX;
        this.lastTapY = e.clientY;
        this._triggerPeonyBloom(e.clientX, e.clientY);
      } else if (st.inside && st.travel > 32) {
        for (let i = 0; i < 4; i++) {
          const p = this.peonies[Math.floor(Math.random() * this.peonies.length)];
          if (!p) continue;
          const pt = this._localToScreen(p.nx, p.ny);
          this._nudgePeony(p, (e.clientX - st.startX) * 0.35, 10, 0.35, false);
          this._spawnSingleFallingPetal(pt.x, pt.y, {
            color: p.color,
            vx: (e.clientX - st.startX) * 0.14 + (Math.random() - 0.5) * 20,
            vy: 30 + Math.random() * 34,
            size: 20 + Math.random() * 13,
            canSettle: i < 2,
            depthLayer: p.z >= MID_LAYER_Z_SPLIT ? 2 : 1,
            hitCooldown: 0.4,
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
        this._sweepFloorPetals(
          this.width * 0.5,
          this.height - 20,
          (Math.random() - 0.5) * 180,
          -140,
          this.width
        );
        this._releaseRestingPetalsNear(
          this.width * 0.5,
          this.height * 0.45,
          (Math.random() - 0.5) * 160,
          -110,
          this.width
        );
        for (let i = 0; i < 4; i++) {
          const p = this.peonies[Math.floor(Math.random() * this.peonies.length)];
          if (!p) continue;
          const pt = this._localToScreen(p.nx, p.ny);
          this._nudgePeony(p, (Math.random() - 0.5) * 60, -18, 0.45, false);
          this._spawnSingleFallingPetal(pt.x, pt.y, {
            color: p.color,
            vx: (Math.random() - 0.5) * 44,
            vy: 34 + Math.random() * 38,
            size: 20 + Math.random() * 14,
            canSettle: i < 2,
            depthLayer: p.z >= MID_LAYER_Z_SPLIT ? 2 : 1,
            hitCooldown: 0.45,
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
    const swirlX = -dy / dist;
    const swirlY = dx / dist;
    const swirlAmt = Math.hypot(this.windX, this.windY) * 0.28;
    pt.vx += (this.windX * 0.65 + swirlX * swirlAmt) * falloff * dt * 5.2;
    pt.vy += (this.windY * 0.65 + swirlY * swirlAmt) * falloff * dt * 5.2;
    if (typeof pt.vrot === 'number') {
      pt.vrot += this.windX * 0.008 * falloff * dt * 3;
    }
    if (typeof pt.vpitch === 'number') {
      pt.vpitch += Math.abs(this.windX) * 0.005 * falloff * dt * 2;
    }
  }

  _drawGlowAura(ctx, cx, cy, size, alpha) {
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
   * True photorealistic macro peony petal with smooth 3D tumbling foreshortening!
   */
  _drawPhotoPetal(ctx, sprite, color, size, rot, pitch, roll, flipX = false) {
    ctx.save();
    ctx.rotate(rot);

    const sxMag = 0.44 + 0.56 * Math.abs(Math.cos(roll));
    const syMag = 0.40 + 0.60 * Math.abs(Math.cos(pitch));
    const skew = Math.sin(roll) * 0.14;
    ctx.transform(flipX ? -sxMag : sxMag, skew * 0.25, skew, syMag, 0, 0);

    if (sprite) {
      ctx.drawImage(sprite, -size * 0.5, -size * 0.5, size, size);
    } else {
      const pal = FALLBACK_PETALS[color] || FALLBACK_PETALS.blush;
      const g = ctx.createRadialGradient(0, size * 0.18, size * 0.04, 0, -size * 0.06, size * 0.45);
      g.addColorStop(0, pal.claw);
      g.addColorStop(0.55, pal.body);
      g.addColorStop(1, pal.rim);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.36, size * 0.30, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _updateAmbientPetalList(list, dt, alphaScale, windStrength, pOffX, pOffY) {
    const ctx = this.ctx;
    for (const pt of list) {
      this._applyWindToParticle(pt, dt, windStrength);
      pt.vx = lerp(pt.vx, pt.baseVx, 1 - Math.exp(-1.4 * dt));
      pt.vy = lerp(pt.vy, pt.baseVy, 1 - Math.exp(-1.4 * dt));
      pt.vrot = lerp(pt.vrot, Math.sign(pt.vrot || 1) * 0.72, 1 - Math.exp(-1.2 * dt));
      pt.vpitch = lerp(pt.vpitch, 1.35, 1 - Math.exp(-1.0 * dt));

      const flutter = Math.sin(pt.pitch) * Math.cos(pt.roll) * 16;
      pt.x += (pt.vx + flutter + Math.sin(this.time * 0.85 + pt.phase) * pt.swayAmp) * dt;
      pt.y += pt.vy * dt;
      pt.rot += pt.vrot * dt;
      pt.pitch += pt.vpitch * dt;
      pt.roll += pt.vroll * dt;

      if (pt.y > this.height + 44) {
        pt.y = -36;
        pt.x = Math.random() * this.width;
      }
      if (pt.y < -70) {
        pt.y = this.height + 30;
      }
      if (pt.x < -52) pt.x = this.width + 32;
      if (pt.x > this.width + 52) pt.x = -32;

      ctx.save();
      ctx.translate(pt.x + pOffX, pt.y + pOffY);
      ctx.globalAlpha = pt.alpha * alphaScale;
      this._drawPhotoPetal(ctx, pt.sprite, pt.color, pt.size, pt.rot, pt.pitch, pt.roll, pt.flipX);
      ctx.restore();
    }
  }

  _drawSinglePeony(ctx, p, w, h, hasShadow) {
    const scaleX = w / this.imgW;
    const scaleY = h / this.imgH;
    const [bx0, by0, bw, bh] = p.bbox;
    const cxLocal = (bx0 + bw * 0.5) * scaleX - w * 0.5;
    const cyLocal = (by0 + bh * 0.5) * scaleY - h * 0.5;
    const dw = bw * scaleX;
    const dh = bh * scaleY;

    // True 2.5D per-bloom depth parallax shift relative to bouquet midplane (z=0.56)
    const depthFactor = p.z - 0.56;
    const depthShiftX = this.parallaxX * depthFactor * 1.15;
    const depthShiftY = this.parallaxY * depthFactor * 0.95;

    // Subtle organic out-of-phase wind breathing on each individual flower stem!
    const swayBreatheX = Math.sin(this.time * 0.92 + p.phase) * 1.6 * (0.4 + p.z);
    const swayBreatheY = Math.cos(this.time * 0.78 + p.phase * 1.3) * 1.1 * (0.4 + p.z);

    const drawX = cxLocal + depthShiftX + p.ox + swayBreatheX;
    const drawY = cyLocal + depthShiftY + p.oy + swayBreatheY;
    const bloomS = 1 + p.swellPos * 0.20 + p.hoverGlow * 0.055 + p.holdBloom * 0.30;
    const rot =
      p.rotPos +
      p.swellPos * 0.055 +
      p.holdBloom * 0.08 +
      Math.sin(this.time * 0.85 + p.phase) * 0.012;

    ctx.save();
    ctx.translate(drawX, drawY);
    ctx.rotate(rot);
    ctx.scale(bloomS, bloomS);

    if (hasShadow) {
      ctx.shadowColor = 'rgba(14, 4, 12, 0.34)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetX = -this.parallaxX * 0.32;
      ctx.shadowOffsetY = 5 - this.parallaxY * 0.22;
    }
    ctx.drawImage(p.sprite, -dw * 0.5, -dh * 0.5, dw, dh);
    ctx.shadowColor = 'transparent';

    if (p.glow > 0.01 || p.hoverGlow > 0.02 || p.holdBloom > 0.02) {
      const intensity = clamp01(
        p.glow * 0.54 + p.hoverGlow * 0.20 + p.holdBloom * 0.34
      );
      const gr = Math.max(dw, dh) * (0.72 + p.holdBloom * 0.22);
      ctx.globalCompositeOperation = 'lighter';
      const gg = ctx.createRadialGradient(0, 0, gr * 0.06, 0, 0, gr);
      gg.addColorStop(0, `rgba(255, 234, 204, ${intensity})`);
      gg.addColorStop(0.45, `rgba(255, 190, 208, ${intensity * 0.44})`);
      gg.addColorStop(1, 'rgba(255, 190, 208, 0)');
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(0, 0, gr, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }

    ctx.restore();

    // Draw any photorealistic petals physically caught & resting ON this flower!
    for (const rp of this.restingPetals) {
      if (rp.peony !== p) continue;
      ctx.save();
      ctx.translate(drawX + rp.relX, drawY + rp.relY);
      ctx.rotate(rot * 0.65);
      // Soft contact shadow directly on the flower surface
      ctx.shadowColor = 'rgba(28, 8, 18, 0.36)';
      ctx.shadowBlur = 5;
      ctx.shadowOffsetX = 1;
      ctx.shadowOffsetY = 2;
      this._drawPhotoPetal(ctx, rp.sprite, rp.color, rp.size, rp.rot, 0.35, 0.22, rp.flipX);
      ctx.restore();
    }

    // Store live world screen coordinates for exact petal <-> bloom collision!
    const { cx, cy, rot: bRot, scale: bScale } = this.lastRect;
    const perspX = 1 - Math.abs(this.parallaxX) * 0.0012;
    const cos = Math.cos(bRot);
    const sin = Math.sin(bRot);
    const sx = drawX * bScale * perspX;
    const sy = drawY * bScale;
    p.screenX = cx + sx * cos - sy * sin;
    p.screenY = cy + sx * sin + sy * cos;
    p.screenR = Math.max(dw, dh) * 0.5 * bScale * bloomS;
  }

  _drawFallingPetalsByLayer(ctx, targetLayer) {
    for (const bp of this.fallingPetals) {
      if (bp.depthLayer !== targetLayer) continue;
      const lifeRatio = clamp01(1 - bp.age / bp.life);
      const fade = lifeRatio < 0.18 ? lifeRatio / 0.18 : 1;
      const layerAlpha = targetLayer === 0 ? 0.58 : targetLayer === 1 ? 0.88 : 0.98;
      ctx.save();
      ctx.translate(bp.x, bp.y);
      ctx.globalAlpha = fade * layerAlpha;
      this._drawPhotoPetal(ctx, bp.sprite, bp.color, bp.size, bp.rot, bp.pitch, bp.roll, bp.flipX);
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

    // #6 Per-peony independent stem flex, nod & swell spring integration
    const now = performance.now();
    const holdingPeony =
      this.dragState &&
      this.dragState.inside &&
      this.dragState.travel < 14 &&
      now - this.dragState.holdStart > 180
        ? this.dragState.holdPeony
        : null;

    for (const p of this.peonies) {
      p.ovx += (-48 * p.ox - 6.2 * p.ovx) * dt;
      p.ovy += (-48 * p.oy - 6.2 * p.ovy) * dt;
      p.ox += p.ovx * dt;
      p.oy += p.ovy * dt;
      p.rotVel += (-36 * p.rotPos - 5.2 * p.rotVel) * dt;
      p.rotPos += p.rotVel * dt;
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

    // Update falling petal physics & TRUE bouquet-object <-> petal collisions!
    const floorLineY = this.height - 22;
    for (let i = this.fallingPetals.length - 1; i >= 0; i--) {
      const bp = this.fallingPetals[i];
      bp.age += dt;
      if (bp.hitCooldown > 0) bp.hitCooldown -= dt;
      this._applyWindToParticle(bp, dt, 1.15);

      // Weightless silk aerodynamics: gentle drag + lift coupled to pitch/roll tumble
      bp.vx *= Math.pow(0.50, dt);
      if (bp.vy < 36) bp.vy += 96 * dt;
      if (bp.vy > 76) bp.vy = lerp(bp.vy, 64, 1 - Math.exp(-2.2 * dt));

      const flutterX = Math.sin(bp.pitch) * Math.cos(bp.roll) * 22 * dt;
      const sway = Math.sin(this.time * 1.32 + bp.phase) * bp.swayAmp * dt;
      bp.x += bp.vx * dt + sway + flutterX;
      bp.y += bp.vy * dt;
      bp.rot += bp.vrot * dt;
      bp.pitch += bp.vpitch * dt;
      bp.roll += bp.vroll * dt;

      // Test physical collision against live depth-sorted peony blooms!
      let caught = false;
      if (
        this.blooming &&
        this.layersReady &&
        bp.depthLayer >= 1 &&
        bp.vy > 12 &&
        bp.age > 0.28 &&
        bp.hitCooldown <= 0
      ) {
        for (let j = this.peonies.length - 1; j >= 0; j--) {
          const p = this.peonies[j];
          const dx = bp.x - p.screenX;
          const dy = bp.y - p.screenY;
          const hitR = p.screenR * 0.76;
          const dist = Math.hypot(dx, dy);
          if (dist < hitR && dist > 0.01) {
            // Physically bob that real flower!
            this._nudgePeony(p, bp.vx * 0.08, Math.min(28, bp.vy * 0.25), 0.16, false);

            // Check if upper dome gently catches & holds the falling petal
            const onThis = this.restingPetals.filter((r) => r.peony === p).length;
            if (
              bp.y < p.screenY + p.screenR * 0.15 &&
              this.restingPetals.length < MAX_RESTING_PETALS &&
              onThis < MAX_RESTING_PER_PEONY &&
              Math.random() < 0.30
            ) {
              this.restingPetals.push({
                peony: p,
                relX: clamp(dx, -p.screenR * 0.55, p.screenR * 0.55),
                relY: clamp(dy, -p.screenR * 0.52, p.screenR * 0.25),
                rot: bp.rot,
                size: Math.min(26, bp.size * 0.88),
                sprite: bp.sprite,
                color: bp.color,
                flipX: bp.flipX,
                age: 0,
              });
              this.fallingPetals.splice(i, 1);
              caught = true;
            } else {
              // Curved silky deflection off the peony's dome normal!
              const nx = dx / dist;
              const ny = dy / dist;
              const spd = Math.max(46, Math.hypot(bp.vx, bp.vy));
              bp.x = p.screenX + nx * (hitR + 2);
              bp.y = p.screenY + ny * (hitR + 2);
              bp.vx = nx * spd * 0.85 - ny * (Math.random() > 0.5 ? 24 : -24);
              bp.vy = Math.max(-18, ny * spd * 0.55 + 18);
              bp.vrot += (Math.random() - 0.5) * 2.6;
              bp.vpitch += 1.2;
              bp.hitCooldown = 0.45;
            }
            break;
          }
        }
      }
      if (caught) continue;

      // Gently settle eligible petals onto the bottom floor bed
      if (
        bp.canSettle &&
        bp.vy > 0 &&
        bp.y >= floorLineY - Math.random() * 18 &&
        this.floorPetals.length < MAX_FLOOR_PETALS
      ) {
        this.fallingPetals.splice(i, 1);
        this.floorPetals.push({
          x: clamp(bp.x, 18, this.width - 18),
          y: floorLineY - Math.random() * 20,
          rot: bp.rot,
          size: bp.size,
          color: bp.color,
          sprite: bp.sprite,
          flipX: bp.flipX,
          age: 0,
        });
        continue;
      }

      if (bp.age > bp.life || bp.y > this.height + 58) {
        this.fallingPetals.splice(i, 1);
      }
    }

    // Age resting petals lightly (stay until wind/tap/shake releases them)
    for (const rp of this.restingPetals) {
      rp.age += dt;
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

    // 3. Back-layer drifting photorealistic petals (Layer 0)
    this._updateAmbientPetalList(
      this.backPetals,
      dt,
      this.blooming ? 0.90 : 0.44,
      0.45,
      this.parallaxX * 0.72,
      this.parallaxY * 0.72
    );
    this._drawFallingPetalsByLayer(ctx, 0);

    // 4. Settled sweepable floor petal bed with perspective foreshortening & contact shadow
    for (let i = 0; i < this.floorPetals.length; i++) {
      const fp = this.floorPetals[i];
      fp.age += dt;
      ctx.save();
      ctx.translate(fp.x + this.parallaxX * 0.9, fp.y);
      ctx.fillStyle = 'rgba(10, 2, 10, 0.34)';
      ctx.beginPath();
      ctx.ellipse(0, 3, fp.size * 0.38, fp.size * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.scale(1.06, 0.46);
      ctx.globalAlpha = 0.88;
      this._drawPhotoPetal(ctx, fp.sprite, fp.color, fp.size, fp.rot, 0.18, 0.14, fp.flipX);
      ctx.restore();
    }

    // 5. Living 12-Bloom Photorealistic Peony Bouquet WITH Mid-Bouquet Petal Layer (Layer 1)!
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

      if (this.layersReady && this.baseImg) {
        // 5a. Base foliage & wrap + back-layer peonies (z < 0.72)
        ctx.save();
        ctx.translate(cx, cy + floatY);
        ctx.rotate(swayRot);
        ctx.scale(breathScale * perspX, breathScale);
        ctx.globalAlpha = clamp01(enterP * 1.35);

        ctx.shadowColor = 'rgba(10, 2, 10, 0.56)';
        ctx.shadowBlur = 40;
        ctx.shadowOffsetX = -this.parallaxX * 0.55;
        ctx.shadowOffsetY = 18 - this.parallaxY * 0.4;
        ctx.drawImage(this.baseImg, -w * 0.5, -h * 0.5, w, h);
        ctx.shadowColor = 'transparent';

        for (const p of this.peonies) {
          if (p.z < MID_LAYER_Z_SPLIT) {
            this._drawSinglePeony(ctx, p, w, h, p.z >= 0.65);
          }
        }
        ctx.restore();

        // 5b. MID-BOUQUET falling petals (Layer 1) drift BETWEEN real back & front peonies!
        this._drawFallingPetalsByLayer(ctx, 1);

        // 5c. Front hero peonies (z >= 0.72) with soft dynamic contact shadows
        ctx.save();
        ctx.translate(cx, cy + floatY);
        ctx.rotate(swayRot);
        ctx.scale(breathScale * perspX, breathScale);
        ctx.globalAlpha = clamp01(enterP * 1.35);

        for (const p of this.peonies) {
          if (p.z >= MID_LAYER_Z_SPLIT) {
            this._drawSinglePeony(ctx, p, w, h, true);
          }
        }
        ctx.restore();
      } else {
        // Seamless single-image fallback before layered assets finish loading
        ctx.save();
        ctx.translate(cx, cy + floatY);
        ctx.rotate(swayRot);
        ctx.scale(breathScale * perspX, breathScale);
        ctx.globalAlpha = clamp01(enterP * 1.35);
        ctx.shadowColor = 'rgba(10, 2, 10, 0.56)';
        ctx.shadowBlur = 40;
        ctx.shadowOffsetX = -this.parallaxX * 0.55;
        ctx.shadowOffsetY = 18 - this.parallaxY * 0.4;
        ctx.drawImage(this.img, -w * 0.5, -h * 0.5, w, h);
        ctx.restore();
        this._drawFallingPetalsByLayer(ctx, 1);
      }

      const noteScreen = this._localToScreen(NOTE_ANCHOR_NORM.nx, NOTE_ANCHOR_NORM.ny);
      this.onNoteAnchorUpdate({
        x: noteScreen.x,
        y: noteScreen.y,
        rotDeg: (swayRot * 180) / Math.PI,
        visible: enterP > 0.42,
      });
    } else {
      this._drawFallingPetalsByLayer(ctx, 1);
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

    // 7. Foreground drifting & falling photorealistic petals (Layer 2)
    this._updateAmbientPetalList(
      this.frontPetals,
      dt,
      this.blooming ? 1.0 : 0.44,
      1.05,
      this.parallaxX * 0.48,
      this.parallaxY * 0.48
    );
    this._drawFallingPetalsByLayer(ctx, 2);

    // 8. Golden pollen & seal sparkles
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
      const a = Math.sin(t * Math.PI);
      ctx.save();
      ctx.globalAlpha = a * 0.9;
      ctx.fillStyle = '#fff0d4';
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size * (1 - t * 0.35), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 9. Denemelik: Altın ateşböcekleri + parmak izi ışıltısı (stardust trail)
    if (ENABLE_FIREFLIES_TRAIL && this.blooming) {
      this._updateFirefliesAndTrail(ctx, dt);
    }
  }

  _initFireflies() {
    this.fireflies = [];
    for (let i = 0; i < 16; i++) {
      this.fireflies.push({
        angle: (i / 16) * Math.PI * 2 + Math.random() * 0.5,
        radX: 0.24 + Math.random() * 0.34,
        radY: 0.20 + Math.random() * 0.30,
        speed: (0.14 + Math.random() * 0.18) * (i % 2 === 0 ? 1 : -1),
        wobbleFreq: 0.7 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        pulseFreq: 1.1 + Math.random() * 1.4,
        size: 1.8 + Math.random() * 2.2,
      });
    }
  }

  _updateFirefliesAndTrail(ctx, dt) {
    const minDim = Math.min(this.width, this.height);
    const energyBoost = 0.65 + this.audioEnergy * 0.75;

    // Gentle golden bokeh fireflies breathing around the bouquet
    for (const ff of this.fireflies) {
      ff.angle += ff.speed * dt;
      const fx =
        this.anchorX +
        Math.cos(ff.angle) * minDim * ff.radX +
        Math.sin(this.time * ff.wobbleFreq + ff.phase) * 18 +
        this.parallaxX * 0.35;
      const fy =
        this.anchorY +
        Math.sin(ff.angle * 0.85) * minDim * ff.radY +
        Math.cos(this.time * ff.wobbleFreq * 0.8 + ff.phase) * 14 +
        this.parallaxY * 0.35;
      const pulse = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(this.time * ff.pulseFreq + ff.phase));
      const a = clamp01(pulse * 0.62 * energyBoost);
      const r = ff.size * (0.85 + pulse * 0.35);

      ctx.save();
      const grad = ctx.createRadialGradient(fx, fy, 0, fx, fy, r * 4.4);
      grad.addColorStop(0, `rgba(255, 244, 210, ${a.toFixed(3)})`);
      grad.addColorStop(0.38, `rgba(255, 214, 146, ${(a * 0.42).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(255, 200, 120, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(fx, fy, r * 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Delicate stardust finger trail
    for (let i = this.trailMotes.length - 1; i >= 0; i--) {
      const m = this.trailMotes[i];
      m.age += dt;
      if (m.age >= m.life) {
        this.trailMotes.splice(i, 1);
        continue;
      }
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      const t = m.age / m.life;
      const a = (1 - t) * Math.sin(Math.min(1, t * 4) * Math.PI * 0.5) * 0.82;
      const s = m.size * (1 - t * 0.45);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = m.hue;
      ctx.shadowColor = '#ffd89b';
      ctx.shadowBlur = 7;
      ctx.beginPath();
      ctx.arc(m.x, m.y, s, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
