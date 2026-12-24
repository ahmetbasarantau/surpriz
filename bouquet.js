function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeOutBack(t) {
  const c1 = 1.65;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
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

const PETAL_COLORS = [
  '#d9486b',
  '#f07a96',
  '#ffb3c6',
  '#ffe3ec',
  '#f4b299',
  '#ffd8be',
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

    // Smooth responsive anchor state
    this.anchorX = this.width * 0.5;
    this.anchorY = this.height * 0.5;
    this.targetAnchorX = this.anchorX;
    this.targetAnchorY = this.anchorY;
    this.scale = 1;
    this.targetScale = 1;

    // Subtle pointer parallax
    this.parallaxX = 0;
    this.parallaxY = 0;
    this.targetParallaxX = 0;
    this.targetParallaxY = 0;

    // Particle collections
    this.bokeh = [];
    this.ambientPetals = [];
    this.burstPetals = [];
    this.sparkles = [];

    // Botanical composition (defined in normalized florist coordinates around (0,0) = ribbon waist)
    this.eucalyptusStems = this._buildEucalyptus();
    this.leafSprigs = this._buildLeafSprigs();
    this.cipsoClusters = this._buildCipso();
    this.blooms = this._buildHeroBlooms();

    this._initParticles();
    this._resize();
    this._bindEvents();

    this._raf = requestAnimationFrame((ts) => this._frame(ts));
  }

  _buildEucalyptus() {
    return [
      { angle: -1.12, len: 245, curve: -36, delay: 0.12, pairs: 5, tint: '#5a8275' },
      { angle: -0.78, len: 278, curve: -24, delay: 0.18, pairs: 6, tint: '#689385' },
      { angle: -0.44, len: 295, curve: -18, delay: 0.22, pairs: 6, tint: '#4f7568' },
      { angle: -0.1, len: 310, curve: 14, delay: 0.26, pairs: 6, tint: '#6b9485' },
      { angle: 0.22, len: 298, curve: 22, delay: 0.2, pairs: 6, tint: '#52786a' },
      { angle: 0.55, len: 278, curve: 32, delay: 0.16, pairs: 6, tint: '#6b9080' },
      { angle: 0.88, len: 256, curve: 38, delay: 0.24, pairs: 5, tint: '#4e7365' },
      { angle: 1.18, len: 228, curve: 44, delay: 0.28, pairs: 5, tint: '#5d8476' },
    ];
  }

  _buildLeafSprigs() {
    return [
      { x: -125, y: -120, angle: -1.05, size: 1.15, delay: 0.2 },
      { x: -155, y: -62, angle: -1.35, size: 1.0, delay: 0.28 },
      { x: -82, y: -190, angle: -0.55, size: 1.08, delay: 0.32 },
      { x: 0, y: -232, angle: -0.05, size: 0.96, delay: 0.34 },
      { x: 88, y: -188, angle: 0.52, size: 1.1, delay: 0.3 },
      { x: 148, y: -88, angle: 1.24, size: 1.08, delay: 0.25 },
      { x: 120, y: -145, angle: 0.92, size: 0.98, delay: 0.36 },
      { x: -24, y: -96, angle: -0.35, size: 0.95, delay: 0.22 },
      { x: 32, y: -90, angle: 0.38, size: 0.92, delay: 0.24 },
    ];
  }

  _buildCipso() {
    const rng = seededRng(202612);
    const sprays = [
      { x: -102, y: -178, r: 44, count: 14, delay: 0.58 },
      { x: -46, y: -214, r: 48, count: 15, delay: 0.64 },
      { x: 42, y: -212, r: 46, count: 15, delay: 0.62 },
      { x: 108, y: -172, r: 44, count: 14, delay: 0.68 },
      { x: -138, y: -102, r: 36, count: 11, delay: 0.72 },
      { x: 140, y: -98, r: 36, count: 11, delay: 0.74 },
      { x: -8, y: -138, r: 42, count: 12, delay: 0.7 },
    ];
    return sprays.map((sp) => {
      const dots = [];
      for (let i = 0; i < sp.count; i++) {
        const a = rng() * Math.PI * 2;
        const d = Math.sqrt(rng()) * sp.r;
        dots.push({
          ox: Math.cos(a) * d,
          oy: Math.sin(a) * d * 0.85,
          size: 3.1 + rng() * 2.8,
          phase: rng() * Math.PI * 2,
        });
      }
      return { ...sp, dots };
    });
  }

  _buildHeroBlooms() {
    // Ordered back-to-front for lush volumetric florist depth
    const list = [
      // Back crown tulips & tall blooms
      {
        type: 'tulip',
        x: -74,
        y: -196,
        radius: 36,
        tilt: -0.34,
        palette: ['#fff2e8', '#f5bcc8', '#d9768e'],
        delay: 0.78,
      },
      {
        type: 'tulip',
        x: 68,
        y: -198,
        radius: 36,
        tilt: 0.3,
        palette: ['#fff4ed', '#f7c5b4', '#e0897c'],
        delay: 0.86,
      },
      {
        type: 'peony',
        x: -2,
        y: -196,
        radius: 52,
        tilt: -0.05,
        palette: ['#ffe6ee', '#ffaec4', '#d85f83'],
        delay: 0.72,
      },
      // Mid outer layer
      {
        type: 'rose',
        x: -116,
        y: -124,
        radius: 44,
        tilt: -0.42,
        palette: ['#ff9ab3', '#cf345b', '#7b112c'],
        delay: 0.92,
      },
      {
        type: 'tulip',
        x: 118,
        y: -128,
        radius: 37,
        tilt: 0.45,
        palette: ['#fff5ee', '#f6c2cb', '#d86d88'],
        delay: 0.98,
      },
      {
        type: 'peony',
        x: -54,
        y: -140,
        radius: 50,
        tilt: -0.18,
        palette: ['#fff1e8', '#f9c2af', '#de7c6c'],
        delay: 0.82,
      },
      {
        type: 'peony',
        x: 56,
        y: -140,
        radius: 50,
        tilt: 0.16,
        palette: ['#ffe9f0', '#ffb6ca', '#d95c80'],
        delay: 0.88,
      },
      // Hero front-center velvet roses & lush peony
      {
        type: 'rose',
        x: -88,
        y: -76,
        radius: 42,
        tilt: -0.28,
        palette: ['#ffd6cb', '#e88276', '#a83c3d'],
        delay: 1.08,
      },
      {
        type: 'rose',
        x: 90,
        y: -76,
        radius: 44,
        tilt: 0.25,
        palette: ['#ff97b1', '#cb2f56', '#720f29'],
        delay: 1.12,
      },
      {
        type: 'peony',
        x: -38,
        y: -66,
        radius: 48,
        tilt: -0.12,
        palette: ['#fff4f7', '#ffc3d4', '#e06c8e'],
        delay: 1.02,
      },
      {
        type: 'rose',
        x: 42,
        y: -68,
        radius: 47,
        tilt: 0.14,
        palette: ['#ff9eb7', '#d83860', '#7e122d'],
        delay: 1.16,
      },
      // Crown jewel center crimson velvet rose
      {
        type: 'rose',
        x: 2,
        y: -108,
        radius: 55,
        tilt: 0.02,
        palette: ['#ff8fae', '#c62851', '#690d25'],
        delay: 1.24,
      },
    ];

    return list.map((b, i) => ({
      ...b,
      seed: 1000 + i * 73,
      phase: i * 0.9,
      bouncePos: 0,
      bounceVel: 0,
      glowBoost: 0,
      screenX: 0,
      screenY: 0,
      hitR: b.radius,
    }));
  }

  _initParticles() {
    const rng = seededRng(55992);
    for (let i = 0; i < 42; i++) {
      this.bokeh.push({
        x: rng(),
        y: rng(),
        r: 2 + rng() * 14,
        vy: -(0.008 + rng() * 0.018),
        vx: (rng() - 0.5) * 0.006,
        alpha: 0.08 + rng() * 0.24,
        twinkle: rng() * Math.PI * 2,
        warm: rng() > 0.35,
      });
    }

    for (let i = 0; i < 36; i++) {
      this.ambientPetals.push({
        x: rng() * this.width,
        y: rng() * this.height,
        vx: (rng() - 0.5) * 26,
        vy: 18 + rng() * 34,
        rot: rng() * Math.PI * 2,
        vrot: (rng() - 0.5) * 2.1,
        flip: rng() * Math.PI * 2,
        vflip: 1.2 + rng() * 2.0,
        size: 6 + rng() * 8,
        color: PETAL_COLORS[Math.floor(rng() * PETAL_COLORS.length)],
        phase: rng() * Math.PI * 2,
      });
    }
  }

  _computeLayout() {
    const w = this.width;
    const h = this.height;
    const isDesktop = w >= 860;

    if (isDesktop) {
      this.targetAnchorX = this.cardVisible ? w * 0.36 : w * 0.5;
      this.targetAnchorY = h * 0.67;
      this.targetScale = Math.min(w / 920, h / 640, 1.28);
    } else {
      // Mobile: bouquet framed cleanly above the poem card with side & bottom breathing room
      this.targetAnchorX = w * 0.5;
      this.targetAnchorY = this.cardVisible ? h * 0.425 : h * 0.62;
      this.targetScale = Math.min(w / 468, h / (this.cardVisible ? 820 : 620), 0.96);
    }
    this.targetScale = Math.max(this.targetScale, 0.56);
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
    this.scale = this.targetScale;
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

  spawnBurstAt(x, y, count = 24) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 65 + Math.random() * 220;
      this.burstPetals.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 95,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 6,
        flip: Math.random() * Math.PI * 2,
        vflip: 3 + Math.random() * 5,
        size: 6 + Math.random() * 9,
        color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
        age: 0,
        life: 1.5 + Math.random() * 1.1,
      });
    }
    for (let i = 0; i < Math.floor(count * 0.75); i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 180;
      this.sparkles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 50,
        size: 1.8 + Math.random() * 3.4,
        age: 0,
        life: 0.7 + Math.random() * 0.65,
      });
    }
  }

  triggerPetalShower() {
    for (let i = 0; i < 58; i++) {
      this.burstPetals.push({
        x: Math.random() * this.width,
        y: -20 - Math.random() * 140,
        vx: (Math.random() - 0.5) * 70,
        vy: 85 + Math.random() * 135,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 4.5,
        flip: Math.random() * Math.PI * 2,
        vflip: 2 + Math.random() * 3.5,
        size: 7 + Math.random() * 10,
        color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
        age: 0,
        life: 3.4 + Math.random() * 1.6,
      });
    }
    for (let i = 0; i < 24; i++) {
      this.sparkles.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height * 0.65,
        vx: (Math.random() - 0.5) * 20,
        vy: 15 + Math.random() * 35,
        size: 2.2 + Math.random() * 3.2,
        age: 0,
        life: 1.3 + Math.random() * 0.9,
      });
    }
  }

  _bindEvents() {
    this._onResize = () => this._resize();
    window.addEventListener('resize', this._onResize);

    this._onMove = (e) => {
      this.targetParallaxX = ((e.clientX / Math.max(1, this.width)) - 0.5) * 18;
      this.targetParallaxY = ((e.clientY / Math.max(1, this.height)) - 0.5) * 12;
    };
    window.addEventListener('pointermove', this._onMove, { passive: true });

    this._onPointerDown = (e) => {
      if (!this.blooming) return;
      const x = e.clientX;
      const y = e.clientY;
      this.spawnBurstAt(x, y, 22);

      // Bounce nearby hero flowers
      for (const b of this.blooms) {
        const d = Math.hypot(x - b.screenX, y - b.screenY);
        if (d < b.hitR * 1.65) {
          b.bounceVel += 0.34 * (1 - d / (b.hitR * 1.8));
          b.glowBoost = 1.0;
        }
      }
      this.onBloomTap(x, y);
    };
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
  }

  _drawGlowAura(ctx, cx, cy, s, alpha) {
    const auraR = 310 * s;
    const g = ctx.createRadialGradient(cx, cy - 115 * s, 12 * s, cx, cy - 115 * s, auraR);
    g.addColorStop(0, `rgba(255, 220, 186, ${0.34 * alpha})`);
    g.addColorStop(0.42, `rgba(240, 152, 168, ${0.18 * alpha})`);
    g.addColorStop(0.75, `rgba(146, 62, 92, ${0.06 * alpha})`);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy - 115 * s, auraR, 0, Math.PI * 2);
    ctx.fill();

    // Soft rotating golden sunbeams
    ctx.save();
    ctx.translate(cx, cy - 115 * s);
    ctx.rotate(this.time * 0.045);
    for (let i = 0; i < 10; i++) {
      ctx.rotate((Math.PI * 2) / 10);
      const rg = ctx.createLinearGradient(0, 0, 0, -auraR * 0.92);
      rg.addColorStop(0, `rgba(255, 232, 198, ${0.065 * alpha})`);
      rg.addColorStop(1, 'rgba(255, 232, 198, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(-8 * s, 0);
      ctx.lineTo(-42 * s, -auraR * 0.92);
      ctx.lineTo(42 * s, -auraR * 0.92);
      ctx.lineTo(8 * s, 0);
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
        g.addColorStop(0, `rgba(255, 232, 192, ${a})`);
        g.addColorStop(0.5, `rgba(255, 198, 176, ${a * 0.45})`);
      } else {
        g.addColorStop(0, `rgba(255, 210, 224, ${a})`);
        g.addColorStop(0.5, `rgba(220, 150, 180, ${a * 0.4})`);
      }
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, b.r * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawWrappingBack(ctx, p) {
    if (p <= 0.01) return;
    const grow = easeOutCubic(p);
    ctx.save();
    ctx.scale(grow, grow);
    ctx.globalAlpha = clamp01(p * 1.4);

    // Outer dusty-rose luxury vellum layer
    const drawFold = (pts, c1, c2, shadow = true) => {
      ctx.save();
      if (shadow) {
        ctx.shadowColor = 'rgba(18, 4, 12, 0.36)';
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 8;
      }
      const g = ctx.createLinearGradient(pts[0][0], pts[0][1], pts[2][0], pts[2][1]);
      g.addColorStop(0, c1);
      g.addColorStop(1, c2);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      ctx.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]);
      ctx.quadraticCurveTo(pts[3][0], pts[3][1], pts[4][0], pts[4][1]);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 248, 240, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    };

    // Left tall dusty-rose fan
    drawFold(
      [
        [0, 62],
        [-115, -45],
        [-188, -148],
        [-95, -242],
        [-22, -238],
      ],
      '#e9c4cb',
      '#c895a0'
    );

    // Right tall dusty-rose fan
    drawFold(
      [
        [0, 62],
        [118, -42],
        [194, -144],
        [98, -240],
        [20, -238],
      ],
      '#ecc8cf',
      '#c28f9a'
    );

    // Center cream-parchment halo sheet
    drawFold(
      [
        [0, 60],
        [-98, -165],
        [-12, -268],
        [86, -182],
        [0, 60],
      ],
      '#faf3e9',
      '#e4d3c1'
    );

    // Inner blush tissue ruffle behind blooms
    drawFold(
      [
        [0, 48],
        [-142, -98],
        [-74, -220],
        [6, -172],
        [0, 48],
      ],
      '#f8e4e6',
      '#e7c4c9',
      false
    );
    drawFold(
      [
        [0, 48],
        [146, -94],
        [76, -218],
        [-6, -172],
        [0, 48],
      ],
      '#f8e4e6',
      '#e2bcc2',
      false
    );

    ctx.restore();
  }

  _drawEucalyptus(ctx, time) {
    for (const st of this.eucalyptusStems) {
      const p = clamp01((this.bloomTime - st.delay) / 0.85);
      if (p <= 0.01) continue;
      const g = easeOutCubic(p);
      const sway = Math.sin(time * 1.15 + st.angle * 3.1) * 0.035;

      ctx.save();
      ctx.rotate(st.angle + sway);

      const len = st.len * g;
      const cx = st.curve * g;
      const tipY = -len;

      // Stem line
      ctx.strokeStyle = '#3f5f53';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 10);
      ctx.quadraticCurveTo(cx * 0.65, tipY * 0.52, cx * 0.35, tipY);
      ctx.stroke();

      // Paired rounded eucalyptus leaves
      for (let i = 1; i <= st.pairs; i++) {
        const t = i / (st.pairs + 0.55);
        if (t > g * 1.05) continue;
        const localGrowth = clamp01((g - t * 0.72) / 0.35);
        const mt = 1 - t;
        const px = 2 * mt * t * (cx * 0.65) + t * t * (cx * 0.35);
        const py = mt * mt * 10 + 2 * mt * t * (tipY * 0.52) + t * t * tipY;
        const leafSize = (18 - i * 1.4) * localGrowth;

        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(side * (0.72 + (i % 2) * 0.14));
          const lg = ctx.createRadialGradient(0, -leafSize * 0.35, 1, 0, -leafSize * 0.45, leafSize * 1.1);
          lg.addColorStop(0, '#88b3a4');
          lg.addColorStop(0.55, st.tint);
          lg.addColorStop(1, '#314f44');
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.ellipse(0, -leafSize * 0.68, leafSize * 0.62, leafSize * 0.78, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(220, 240, 232, 0.2)';
          ctx.lineWidth = 0.7;
          ctx.stroke();
          ctx.restore();
        }
      }

      ctx.restore();
    }
  }

  _drawLeafSprigs(ctx, time) {
    for (const sp of this.leafSprigs) {
      const p = clamp01((this.bloomTime - sp.delay) / 0.7);
      if (p <= 0.01) continue;
      const s = easeOutBack(p) * sp.size;
      const sway = Math.sin(time * 1.4 + sp.x * 0.02) * 0.05;

      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(sp.angle + sway);
      ctx.scale(s, s);

      const drawLeaf = (angle, len, width) => {
        ctx.save();
        ctx.rotate(angle);
        const g = ctx.createLinearGradient(0, 0, 0, -len);
        g.addColorStop(0, '#244033');
        g.addColorStop(0.6, '#3f6a52');
        g.addColorStop(1, '#719b7b');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-width, -len * 0.35, -width * 0.7, -len * 0.8, 0, -len);
        ctx.bezierCurveTo(width * 0.7, -len * 0.8, width, -len * 0.35, 0, 0);
        ctx.fill();
        ctx.strokeStyle = 'rgba(215, 240, 220, 0.24)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(0, -2);
        ctx.lineTo(0, -len * 0.82);
        ctx.stroke();
        ctx.restore();
      };

      drawLeaf(-0.48, 34, 13);
      drawLeaf(0.48, 34, 13);
      drawLeaf(0, 44, 15);
      ctx.restore();
    }
  }

  _drawCipso(ctx, time) {
    for (const cl of this.cipsoClusters) {
      const p = clamp01((this.bloomTime - cl.delay) / 0.65);
      if (p <= 0.01) continue;
      const grow = easeOutCubic(p);
      const swayX = Math.sin(time * 1.2 + cl.x * 0.03) * 4;
      const swayY = Math.cos(time * 0.9 + cl.y * 0.02) * 2.5;

      ctx.save();
      ctx.translate(cl.x + swayX, cl.y + swayY);
      ctx.globalAlpha = grow;

      // Fine airy twigs connecting to center
      ctx.strokeStyle = 'rgba(130, 162, 134, 0.55)';
      ctx.lineWidth = 0.9;
      for (const dot of cl.dots) {
        ctx.beginPath();
        ctx.moveTo(0, 18);
        ctx.quadraticCurveTo(dot.ox * 0.4, dot.oy * 0.4 + 10, dot.ox * grow, dot.oy * grow);
        ctx.stroke();
      }

      // Luminous pearl blossoms
      for (const dot of cl.dots) {
        const dx = dot.ox * grow;
        const dy = dot.oy * grow;
        const pulse = 0.9 + 0.14 * Math.sin(time * 2.3 + dot.phase);
        const r = dot.size * pulse;

        const hg = ctx.createRadialGradient(dx, dy, 0, dx, dy, r * 2.4);
        hg.addColorStop(0, 'rgba(255, 252, 248, 0.95)');
        hg.addColorStop(0.4, 'rgba(255, 236, 242, 0.45)');
        hg.addColorStop(1, 'rgba(255, 236, 242, 0)');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(dx, dy, r * 2.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fff9f5';
        ctx.beginPath();
        ctx.arc(dx, dy, r * 0.68, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#f8e0a8';
        ctx.beginPath();
        ctx.arc(dx, dy, r * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  _drawVelvetRose(ctx, r, palette, rng) {
    const [lightEdge, midVelvet, deepCore] = palette;

    // Subtle soft ambient drop shadow behind each rose for lush layering
    ctx.save();
    ctx.shadowColor = 'rgba(24, 4, 12, 0.42)';
    ctx.shadowBlur = r * 0.35;
    ctx.shadowOffsetY = r * 0.14;
    ctx.fillStyle = deepCore;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 4 concentric rings of spiraled cupped Bezier petals (outer -> inner)
    const rings = [
      { count: 7, dist: 0.46, w: 0.56, h: 0.62, rotOff: rng() * Math.PI },
      { count: 6, dist: 0.32, w: 0.48, h: 0.54, rotOff: rng() * Math.PI },
      { count: 5, dist: 0.18, w: 0.36, h: 0.44, rotOff: rng() * Math.PI },
      { count: 4, dist: 0.08, w: 0.25, h: 0.32, rotOff: rng() * Math.PI },
    ];

    rings.forEach((ring, ri) => {
      for (let i = 0; i < ring.count; i++) {
        const a = ring.rotOff + (i / ring.count) * Math.PI * 2 + ri * 0.5;
        ctx.save();
        ctx.rotate(a);
        ctx.translate(0, -ring.dist * r);

        const pw = ring.w * r;
        const ph = ring.h * r;
        const pg = ctx.createRadialGradient(0, -ph * 0.68, pw * 0.05, 0, 0, ph * 1.15);
        pg.addColorStop(0, lightEdge);
        pg.addColorStop(ri < 2 ? 0.34 : 0.22, midVelvet);
        pg.addColorStop(1, deepCore);

        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.moveTo(0, ph * 0.38);
        ctx.bezierCurveTo(-pw * 1.12, ph * 0.22, -pw * 1.05, -ph * 0.85, -pw * 0.18, -ph * 0.92);
        ctx.quadraticCurveTo(0, -ph * 1.02, pw * 0.18, -ph * 0.92);
        ctx.bezierCurveTo(pw * 1.05, -ph * 0.85, pw * 1.12, ph * 0.22, 0, ph * 0.38);
        ctx.fill();

        // Delicate luminous silk rim highlight
        ctx.strokeStyle = 'rgba(255, 240, 244, 0.32)';
        ctx.lineWidth = Math.max(0.7, r * 0.02);
        ctx.beginPath();
        ctx.moveTo(-pw * 0.68, -ph * 0.48);
        ctx.quadraticCurveTo(0, -ph * 1.0, pw * 0.68, -ph * 0.48);
        ctx.stroke();

        ctx.restore();
      }
    });

    // Tight organic velvety spiral heart at center
    ctx.fillStyle = deepCore;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 214, 226, 0.52)';
    ctx.lineWidth = Math.max(0.9, r * 0.022);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.072, 0.35, Math.PI * 1.45);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 230, 238, 0.35)';
    ctx.beginPath();
    ctx.arc(r * 0.015, -r * 0.01, r * 0.036, Math.PI * 0.9, Math.PI * 2.1);
    ctx.stroke();
  }

  _drawPeony(ctx, r, palette, rng) {
    const [creamEdge, blushMid, roseCore] = palette;

    ctx.save();
    ctx.shadowColor = 'rgba(26, 6, 14, 0.35)';
    ctx.shadowBlur = r * 0.32;
    ctx.shadowOffsetY = r * 0.12;
    ctx.fillStyle = blushMid;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const rings = [
      { count: 10, dist: 0.44, pw: 0.44, ph: 0.62, off: rng() * Math.PI },
      { count: 9, dist: 0.28, pw: 0.38, ph: 0.52, off: rng() * Math.PI },
      { count: 7, dist: 0.14, pw: 0.28, ph: 0.38, off: rng() * Math.PI },
    ];

    rings.forEach((ring, ri) => {
      for (let i = 0; i < ring.count; i++) {
        const a = ring.off + (i / ring.count) * Math.PI * 2 + ri * 0.3;
        ctx.save();
        ctx.rotate(a);
        ctx.translate(0, -ring.dist * r);

        const pw = ring.pw * r;
        const ph = ring.ph * r;
        const pg = ctx.createLinearGradient(0, -ph, 0, ph * 0.3);
        pg.addColorStop(0, creamEdge);
        pg.addColorStop(0.55, blushMid);
        pg.addColorStop(1, roseCore);

        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.moveTo(0, ph * 0.32);
        ctx.bezierCurveTo(-pw, 0, -pw * 1.1, -ph * 0.78, -pw * 0.32, -ph * 0.92);
        ctx.quadraticCurveTo(0, -ph * 0.78, pw * 0.32, -ph * 0.92);
        ctx.bezierCurveTo(pw * 1.1, -ph * 0.78, pw, 0, 0, ph * 0.32);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.restore();
      }
    });

    // Warm golden glowing stamen center
    const sg = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 0.26);
    sg.addColorStop(0, '#fff2b2');
    sg.addColorStop(0.5, '#f2b84b');
    sg.addColorStop(1, 'rgba(216, 95, 131, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const dist = r * (0.09 + (i % 2) * 0.06);
      ctx.fillStyle = '#ffe594';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * dist, Math.sin(a) * dist, r * 0.032, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawTulip(ctx, r, palette) {
    const [tipLight, midSatin, baseDeep] = palette;

    ctx.save();
    ctx.shadowColor = 'rgba(24, 6, 12, 0.34)';
    ctx.shadowBlur = r * 0.3;
    ctx.shadowOffsetY = r * 0.1;

    // Back center petal
    let g = ctx.createLinearGradient(0, -r * 1.25, 0, r * 0.55);
    g.addColorStop(0, tipLight);
    g.addColorStop(0.6, midSatin);
    g.addColorStop(1, baseDeep);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.52);
    ctx.bezierCurveTo(-r * 0.6, r * 0.22, -r * 0.52, -r * 0.96, 0, -r * 1.22);
    ctx.bezierCurveTo(r * 0.52, -r * 0.96, r * 0.6, r * 0.22, 0, r * 0.52);
    ctx.fill();

    // Left cupped petal
    g = ctx.createLinearGradient(-r * 0.6, -r, r * 0.15, r * 0.55);
    g.addColorStop(0, tipLight);
    g.addColorStop(0.55, midSatin);
    g.addColorStop(1, baseDeep);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.54);
    ctx.bezierCurveTo(-r * 0.85, r * 0.34, -r * 0.88, -r * 0.68, -r * 0.22, -r * 1.06);
    ctx.bezierCurveTo(r * 0.15, -r * 0.55, r * 0.2, r * 0.18, 0, r * 0.54);
    ctx.fill();

    // Right cupped petal
    g = ctx.createLinearGradient(r * 0.6, -r, -r * 0.15, r * 0.55);
    g.addColorStop(0, tipLight);
    g.addColorStop(0.55, midSatin);
    g.addColorStop(1, baseDeep);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.54);
    ctx.bezierCurveTo(r * 0.85, r * 0.34, r * 0.88, -r * 0.68, r * 0.22, -r * 1.06);
    ctx.bezierCurveTo(-r * 0.15, -r * 0.55, -r * 0.2, r * 0.18, 0, r * 0.54);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 250, 244, 0.36)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  _drawFrontWrapAndBow(ctx, p, time) {
    if (p <= 0.01) return;
    const grow = easeOutCubic(p);

    ctx.save();
    ctx.scale(grow, grow);
    ctx.globalAlpha = clamp01(p * 1.4);

    // Lower visible green stem bundle emerging beneath the paper cone (starts tucked behind wrap)
    ctx.save();
    for (let i = -3; i <= 3; i++) {
      ctx.strokeStyle = i % 2 === 0 ? '#3a5d4e' : '#4f7a65';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(i * 4.2, 68);
      ctx.lineTo(i * 8.5, 138);
      ctx.stroke();
    }
    ctx.restore();

    // Inner cream-blush collar tucked behind front cone flaps to hide stem convergence cleanly
    ctx.save();
    const collarG = ctx.createLinearGradient(0, -68, 0, 72);
    collarG.addColorStop(0, '#f9e7ea');
    collarG.addColorStop(1, '#dfc4c9');
    ctx.fillStyle = collarG;
    ctx.beginPath();
    ctx.moveTo(-124, -44);
    ctx.quadraticCurveTo(0, -18, 124, -44);
    ctx.lineTo(44, 82);
    ctx.lineTo(-44, 82);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Sculpted overlapping front cream-parchment wrapping cone
    ctx.save();
    ctx.shadowColor = 'rgba(18, 4, 12, 0.42)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 8;

    // Left front lap
    const lg = ctx.createLinearGradient(-150, -35, 35, 110);
    lg.addColorStop(0, '#fcf6ee');
    lg.addColorStop(0.65, '#eee0cf');
    lg.addColorStop(1, '#d8c3ad');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(-152, -38);
    ctx.quadraticCurveTo(-84, 42, -34, 92);
    ctx.lineTo(42, 92);
    ctx.quadraticCurveTo(18, 16, -152, -38);
    ctx.fill();
    ctx.strokeStyle = 'rgba(186, 146, 94, 0.25)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Right overlapping lap
    const rg = ctx.createLinearGradient(150, -35, -30, 110);
    rg.addColorStop(0, '#f8efe4');
    rg.addColorStop(0.62, '#e8d7c5');
    rg.addColorStop(1, '#cfb7a1');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(154, -36);
    ctx.quadraticCurveTo(86, 44, 34, 92);
    ctx.lineTo(-40, 92);
    ctx.quadraticCurveTo(-18, 16, 154, -36);
    ctx.fill();
    ctx.stroke();

    // Bottom blush cuff accent
    ctx.fillStyle = '#e3bcc3';
    ctx.beginPath();
    ctx.moveTo(-36, 86);
    ctx.lineTo(36, 86);
    ctx.lineTo(32, 102);
    ctx.lineTo(-32, 102);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Champagne-rose silk ribbon band & sculpted bow
    const ribbonSway = Math.sin(time * 1.4) * 5;
    const ribGrad = (x0, y0, x1, y1) => {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, '#f8e2c4');
      g.addColorStop(0.45, '#d99aa6');
      g.addColorStop(1, '#9d425b');
      return g;
    };

    // Ribbon waist band
    ctx.fillStyle = ribGrad(-46, 48, 46, 68);
    ctx.beginPath();
    ctx.roundRect(-45, 48, 90, 20, 8);
    ctx.fill();

    // Flowing hanging ribbon tails
    ctx.save();
    ctx.shadowColor = 'rgba(20, 4, 12, 0.36)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = ribGrad(-10, 62, -55, 168);
    ctx.beginPath();
    ctx.moveTo(-8, 62);
    ctx.quadraticCurveTo(-34 + ribbonSway * 0.5, 114, -52 + ribbonSway, 166);
    ctx.lineTo(-36 + ribbonSway, 156);
    ctx.lineTo(-26 + ribbonSway, 174);
    ctx.quadraticCurveTo(-14 + ribbonSway * 0.4, 118, 4, 62);
    ctx.fill();

    ctx.fillStyle = ribGrad(10, 62, 58, 168);
    ctx.beginPath();
    ctx.moveTo(8, 62);
    ctx.quadraticCurveTo(32 + ribbonSway * 0.4, 116, 54 + ribbonSway, 162);
    ctx.lineTo(36 + ribbonSway, 155);
    ctx.lineTo(28 + ribbonSway, 172);
    ctx.quadraticCurveTo(14 + ribbonSway * 0.5, 116, -2, 62);
    ctx.fill();

    // Left bow loop
    ctx.fillStyle = ribGrad(-68, 22, -4, 72);
    ctx.beginPath();
    ctx.moveTo(-4, 58);
    ctx.bezierCurveTo(-54, 18, -78, 36, -64, 68);
    ctx.bezierCurveTo(-52, 88, -24, 76, -4, 62);
    ctx.fill();

    // Right bow loop
    ctx.fillStyle = ribGrad(68, 22, 4, 72);
    ctx.beginPath();
    ctx.moveTo(4, 58);
    ctx.bezierCurveTo(54, 18, 78, 36, 64, 68);
    ctx.bezierCurveTo(52, 88, 24, 76, 4, 62);
    ctx.fill();

    // Center knot
    const kg = ctx.createRadialGradient(-4, 52, 2, 0, 58, 18);
    kg.addColorStop(0, '#ffe8cd');
    kg.addColorStop(0.55, '#d48796');
    kg.addColorStop(1, '#8c334c');
    ctx.fillStyle = kg;
    ctx.beginPath();
    ctx.roundRect(-14, 46, 28, 24, 10);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  _drawPetalShape(ctx, size, color, rot, flip) {
    ctx.save();
    ctx.rotate(rot);
    ctx.scale(Math.cos(flip) * 0.65 + 0.35, 1);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.9);
    ctx.bezierCurveTo(size * 0.8, -size * 0.5, size * 0.72, size * 0.6, 0, size * 0.95);
    ctx.bezierCurveTo(-size * 0.72, size * 0.6, -size * 0.8, -size * 0.5, 0, -size * 0.9);
    ctx.fill();
    ctx.restore();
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
    const smooth = 1 - Math.exp(-5.0 * dt);
    this.anchorX = lerp(this.anchorX, this.targetAnchorX, smooth);
    this.anchorY = lerp(this.anchorY, this.targetAnchorY, smooth);
    this.scale = lerp(this.scale, this.targetScale, smooth);
    this.parallaxX = lerp(this.parallaxX, this.targetParallaxX, smooth);
    this.parallaxY = lerp(this.parallaxY, this.targetParallaxY, smooth);

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // 1. Update & draw ambient floating bokeh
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

    // 2. Warm candlelight aura behind bouquet
    const cx = this.anchorX + this.parallaxX;
    const cy = this.anchorY + this.parallaxY;
    const auraAlpha = this.blooming ? clamp01(this.bloomTime / 1.1) * 0.95 : 0.25;
    this._drawGlowAura(ctx, cx, cy, this.scale, auraAlpha);

    // 3. Draw lush animated bouquet in Act 2
    if (this.blooming) {
      ctx.save();
      const gentleFloat = Math.sin(this.time * 0.95) * 4;
      ctx.translate(cx, cy + gentleFloat);
      ctx.scale(this.scale, this.scale);

      this._drawWrappingBack(ctx, clamp01(this.bloomTime / 0.85));
      this._drawEucalyptus(ctx, this.time);
      this._drawLeafSprigs(ctx, this.time);
      this._drawCipso(ctx, this.time);

      // Update & draw 12 hero volumetric blooms
      for (const b of this.blooms) {
        // Spring bounce physics
        b.bounceVel += (-34 * b.bouncePos - 5.2 * b.bounceVel) * dt;
        b.bouncePos += b.bounceVel * dt;
        b.glowBoost = Math.max(0, b.glowBoost - dt * 1.4);

        const p = clamp01((this.bloomTime - b.delay) / 0.88);
        if (p <= 0.01) continue;

        const bloomScale = easeOutBack(p) * (1 + b.bouncePos);
        const swayX = Math.sin(this.time * 1.05 + b.phase) * 3.2;
        const swayY = Math.cos(this.time * 0.82 + b.phase) * 2.2;
        const rot = b.tilt + Math.sin(this.time * 0.78 + b.phase) * 0.04;

        // Track screen coordinates for tap hit-testing
        b.screenX = cx + (b.x + swayX) * this.scale;
        b.screenY = cy + gentleFloat + (b.y + swayY) * this.scale;
        b.hitR = b.radius * this.scale * 1.1;

        ctx.save();
        ctx.translate(b.x + swayX, b.y + swayY);
        ctx.rotate(rot);
        ctx.scale(Math.max(0.01, bloomScale), Math.max(0.01, bloomScale));

        if (b.glowBoost > 0.02) {
          const hg = ctx.createRadialGradient(0, 0, 2, 0, 0, b.radius * 1.55);
          hg.addColorStop(0, `rgba(255, 224, 186, ${b.glowBoost * 0.5})`);
          hg.addColorStop(1, 'rgba(255, 224, 186, 0)');
          ctx.fillStyle = hg;
          ctx.beginPath();
          ctx.arc(0, 0, b.radius * 1.55, 0, Math.PI * 2);
          ctx.fill();
        }

        const rng = seededRng(b.seed);
        if (b.type === 'rose') {
          this._drawVelvetRose(ctx, b.radius, b.palette, rng);
        } else if (b.type === 'peony') {
          this._drawPeony(ctx, b.radius, b.palette, rng);
        } else {
          this._drawTulip(ctx, b.radius, b.palette);
        }
        ctx.restore();
      }

      this._drawFrontWrapAndBow(
        ctx,
        clamp01((this.bloomTime - 0.12) / 0.85),
        this.time
      );
      ctx.restore();
    }

    // 4. Ambient falling rose/sakura petals
    for (const pt of this.ambientPetals) {
      pt.x += (pt.vx + Math.sin(this.time * 1.1 + pt.phase) * 24) * dt;
      pt.y += pt.vy * dt;
      pt.rot += pt.vrot * dt;
      pt.flip += pt.vflip * dt;
      if (pt.y > this.height + 24) {
        pt.y = -20;
        pt.x = Math.random() * this.width;
      }
      if (pt.x < -30) pt.x = this.width + 20;
      if (pt.x > this.width + 30) pt.x = -20;

      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.globalAlpha = this.blooming ? 0.72 : 0.42;
      this._drawPetalShape(ctx, pt.size, pt.color, pt.rot, pt.flip);
      ctx.restore();
    }

    // 5. Interactive burst petals & flower shower
    for (let i = this.burstPetals.length - 1; i >= 0; i--) {
      const bp = this.burstPetals[i];
      bp.age += dt;
      if (bp.age >= bp.life) {
        this.burstPetals.splice(i, 1);
        continue;
      }
      bp.vy += 120 * dt;
      bp.vx *= Math.pow(0.65, dt);
      bp.x += bp.vx * dt;
      bp.y += bp.vy * dt;
      bp.rot += bp.vrot * dt;
      bp.flip += bp.vflip * dt;
      const t = bp.age / bp.life;
      ctx.save();
      ctx.translate(bp.x, bp.y);
      ctx.globalAlpha = 1 - t * t;
      this._drawPetalShape(ctx, bp.size, bp.color, bp.rot, bp.flip);
      ctx.restore();
    }

    // 6. Golden stardust sparkles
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
      const s = sp.size * (1 - t * 0.4);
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
