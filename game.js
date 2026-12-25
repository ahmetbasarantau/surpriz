// "Ahmet'i Döv" V3 — 48-Frame Natural LivePortrait + Organic Textured Injury & Blood Engine
// Lazy-loaded when clicking the discreet monochrome outline icon next to ♪.
// Voice recording slots are intentionally left empty so the user can drop in
// their own short clips later (no synthetic game SFX per request).

export const VOICE_CLIPS = {
  slap: [], // e.g. ["./assets/ahmet/voices/slap-1.mp3"]
  water: [],
  throw: [],
  pinch: [],
  heal: [],
  ko: [],
};

const CORE_FRAMES = [
  'idle', 'blink-half', 'blink',
  'slap-left-1', 'slap-left-2', 'slap-left-3', 'slap-left-4',
  'slap-right-1', 'slap-right-2', 'slap-right-3', 'slap-right-4',
];

const EXTRA_FRAMES = [
  'look-left', 'look-right', 'smirk', 'nervous',
  'hook-left-1', 'hook-left-2', 'hook-left-3', 'hook-left-4',
  'hook-right-1', 'hook-right-2', 'hook-right-3', 'hook-right-4',
  'jab-nose-1', 'jab-nose-2', 'jab-nose-3', 'jab-nose-4',
  'uppercut-1', 'uppercut-2', 'uppercut-3', 'uppercut-4',
  'hurt-1', 'hurt-2', 'beg-1', 'beg-2', 'annoyed-1', 'annoyed-2',
  'surprised-1', 'surprised-2',
  'wet-1', 'wet-2', 'wet-3',
  'dizzy-1', 'dizzy-2', 'dizzy-3',
  'happy-1', 'happy-2', 'happy-3',
];

const DEFAULT_LMK = {
  le: [0.429, 0.411],
  re: [0.568, 0.404],
  nose: [0.495, 0.498],
  ml: [0.447, 0.555],
  mr: [0.575, 0.549],
};

// Direct directional mapping verified from V3 landmarks.json:
// slap-left/hook-left turn nose to viewer's LEFT (x ~ 0.399-0.419).
// slap-right/hook-right turn nose to viewer's RIGHT (x ~ 0.572-0.589).
const ANIMS = {
  slapLeft: [
    { frame: 'slap-left-1', hold: 40, fade: 30 },
    { frame: 'slap-left-2', hold: 112, fade: 40 },
    { frame: 'slap-left-3', hold: 158, fade: 68 },
    { frame: 'slap-left-4', hold: 205, fade: 92 },
    { frame: 'idle', hold: 0, fade: 150 },
  ],
  slapRight: [
    { frame: 'slap-right-1', hold: 40, fade: 30 },
    { frame: 'slap-right-2', hold: 112, fade: 40 },
    { frame: 'slap-right-3', hold: 158, fade: 68 },
    { frame: 'slap-right-4', hold: 205, fade: 92 },
    { frame: 'idle', hold: 0, fade: 150 },
  ],
  hookLeft: [
    { frame: 'hook-left-1', hold: 46, fade: 32 },
    { frame: 'hook-left-2', hold: 138, fade: 46 },
    { frame: 'hook-left-3', hold: 185, fade: 76 },
    { frame: 'hook-left-4', hold: 230, fade: 105 },
    { frame: 'hurt-1', hold: 220, fade: 120 },
    { frame: 'idle', hold: 0, fade: 175 },
  ],
  hookRight: [
    { frame: 'hook-right-1', hold: 46, fade: 32 },
    { frame: 'hook-right-2', hold: 138, fade: 46 },
    { frame: 'hook-right-3', hold: 185, fade: 76 },
    { frame: 'hook-right-4', hold: 230, fade: 105 },
    { frame: 'hurt-1', hold: 220, fade: 120 },
    { frame: 'idle', hold: 0, fade: 175 },
  ],
  jabNose: [
    { frame: 'jab-nose-1', hold: 46, fade: 34 },
    { frame: 'jab-nose-2', hold: 132, fade: 46 },
    { frame: 'jab-nose-3', hold: 180, fade: 74 },
    { frame: 'jab-nose-4', hold: 225, fade: 98 },
    { frame: 'idle', hold: 0, fade: 165 },
  ],
  jabAnnoyed: [
    { frame: 'jab-nose-1', hold: 50, fade: 38 },
    { frame: 'jab-nose-2', hold: 115, fade: 48 },
    { frame: 'jab-nose-3', hold: 160, fade: 75 },
    { frame: 'annoyed-1', hold: 520, fade: 130 },
    { frame: 'annoyed-2', hold: 460, fade: 140 },
    { frame: 'idle', hold: 0, fade: 200 },
  ],
  uppercut: [
    { frame: 'uppercut-1', hold: 50, fade: 36 },
    { frame: 'uppercut-2', hold: 148, fade: 50 },
    { frame: 'uppercut-3', hold: 192, fade: 78 },
    { frame: 'uppercut-4', hold: 230, fade: 104 },
    { frame: 'hurt-2', hold: 240, fade: 125 },
    { frame: 'idle', hold: 0, fade: 185 },
  ],
  wet: [
    { frame: 'wet-1', hold: 95, fade: 55 },
    { frame: 'wet-2', hold: 340, fade: 105 },
    { frame: 'wet-3', hold: 620, fade: 140 },
    { frame: 'annoyed-1', hold: 540, fade: 150 },
    { frame: 'idle', hold: 0, fade: 210 },
  ],
  surprised: [
    { frame: 'surprised-1', hold: 95, fade: 55 },
    { frame: 'surprised-2', hold: 290, fade: 90 },
    { frame: 'idle', hold: 0, fade: 165 },
  ],
  happy: [
    { frame: 'happy-1', hold: 110, fade: 70 },
    { frame: 'happy-2', hold: 290, fade: 95 },
    { frame: 'happy-3', hold: 720, fade: 120 },
    { frame: 'happy-1', hold: 200, fade: 110 },
    { frame: 'idle', hold: 0, fade: 185 },
  ],
  blink: [
    { frame: 'blink-half', hold: 42, fade: 32 },
    { frame: 'blink', hold: 88, fade: 36 },
    { frame: 'blink-half', hold: 42, fade: 32 },
    { frame: 'idle', hold: 0, fade: 55 },
  ],
  lookLeft: [
    { frame: 'look-left', hold: 820, fade: 220 },
    { frame: 'idle', hold: 0, fade: 240 },
  ],
  lookRight: [
    { frame: 'look-right', hold: 820, fade: 220 },
    { frame: 'idle', hold: 0, fade: 240 },
  ],
  smirk: [
    { frame: 'smirk', hold: 920, fade: 210 },
    { frame: 'idle', hold: 0, fade: 240 },
  ],
  nervous: [
    { frame: 'nervous', hold: 860, fade: 210 },
    { frame: 'look-left', hold: 440, fade: 190 },
    { frame: 'idle', hold: 0, fade: 230 },
  ],
  annoyed: [
    { frame: 'annoyed-1', hold: 560, fade: 190 },
    { frame: 'annoyed-2', hold: 640, fade: 190 },
    { frame: 'idle', hold: 0, fade: 240 },
  ],
  hurt: [
    { frame: 'hurt-1', hold: 560, fade: 210 },
    { frame: 'hurt-2', hold: 620, fade: 210 },
    { frame: 'idle', hold: 0, fade: 260 },
  ],
  beg: [
    { frame: 'beg-1', hold: 780, fade: 210 },
    { frame: 'beg-2', hold: 820, fade: 220 },
    { frame: 'idle', hold: 0, fade: 260 },
  ],
};

const DIZZY_LOOP = [
  { frame: 'dizzy-1', hold: 400, fade: 190 },
  { frame: 'dizzy-2', hold: 340, fade: 180 },
  { frame: 'dizzy-3', hold: 400, fade: 190 },
  { frame: 'dizzy-2', hold: 340, fade: 180 },
];

const QUOTES = {
  slap: [
    'Ayy tamam hak ettim!',
    'Yavaş vur be canım 😭',
    'Yine ne yaptım ya?!',
    'Tamam suçluyum sustum!',
    'Aferin stres attın mı?',
  ],
  nose: [
    'BURNUM!! Kırıldı galiba 😭',
    'Off burnum kanadı ya!',
    'Tam ortadan indirdin!',
  ],
  eye: [
    'Gözüm morardı kesin...',
    'Ayy gözümü göremedim!',
    'Çift görüyorum şu an!',
  ],
  chin: [
    'APARKAT MI ATTIN?!',
    'Çenem kaydı resmen!',
    'Dudağım patladı ya 😵',
  ],
  beg: [
    'Nolur vurma artık 🥺',
    'Tamam pes, barışalım mı?',
  ],
  combo: [
    'DUR Bİ NEFES ALAYIM!!',
    'Yeter pes ediyorum 😂',
    'İMDAT MELİKE ÇILDIRDI!',
  ],
  water: [
    'SU BUZ GİBİ YA!!',
    'Kanlar yıkandı bari 💦',
    'Saçım bozuldu ya!',
  ],
  slipper: [
    'Terlik yasaktı!! 🩴',
    'Anne modu açıldı...',
    'Vay tam isabet!',
  ],
  pillow: [
    'Yastık acıtmadı ki eheh',
    'Bir daha at yumuşacıktı!',
    'Her yer tüy oldu ya!',
  ],
  tomato: [
    'Domates lekesi çıkmaz şimdi!',
    'Salça mı yapıyosun beni 🍅',
    'Yıka beni bari!',
  ],
  plush: [
    'Aww bu çok tatlıydı 🥺',
    'Peluşla dövülünce geçiyo!',
    'Geri atmam, benim oldu ❤️',
  ],
  pinch: [
    'Yanağımı bırak gıdıklanıyorum 😂',
    'Ayy uzadı yanağım!',
    'Teyze gibi sıkma ya!',
  ],
  heal: [
    'Öpünce hemen geçti 🥺',
    'Oh mis gibi oldum 💕',
    'Yara bandı yakıştı mı?',
  ],
  ko: [
    'Tamam pes ettim, affet beni 🥺',
    'Yıldızlar dönüyooor...',
  ],
};

const COMIC_WORDS = ['ÇAT!', 'BAM!', 'KROŞE!', 'POW!', 'GÜM!'];

const ITEM_META = {
  slipper: { emoji: '🩴', damage: 13, size: 52, spin: 12 },
  pillow: { emoji: '🛏️', damage: 5, size: 60, spin: 5 },
  tomato: { emoji: '🍅', damage: 9, size: 46, spin: 10 },
  plush: { emoji: '🧸', damage: -8, size: 52, spin: 4 },
};

const GRID_X = 8;
const GRID_Y = 10;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeOutCubic(t) {
  const c = clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 3);
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function lerpLmk(a, b, t) {
  const la = a || DEFAULT_LMK;
  const lb = b || la;
  const out = {};
  for (const k of ['le', 're', 'nose', 'ml', 'mr']) {
    const pa = la[k] || DEFAULT_LMK[k];
    const pb = lb[k] || pa;
    out[k] = [lerp(pa[0], pb[0], t), lerp(pa[1], pb[1], t)];
  }
  return out;
}

export class AhmetGame {
  constructor({ overlayEl, onClose, onToggleMusic }) {
    this.overlay = overlayEl;
    this.onClose = onClose || (() => {});
    this.onToggleMusic = onToggleMusic || (() => {});

    this.canvas = overlayEl.querySelector('#game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.hpFill = overlayEl.querySelector('#game-hp-fill');
    this.hpText = overlayEl.querySelector('#game-hp-text');
    this.comboBadge = overlayEl.querySelector('#game-combo-badge');
    this.speechEl = overlayEl.querySelector('#game-speech');
    this.loadingEl = overlayEl.querySelector('#game-loading');
    this.koBanner = overlayEl.querySelector('#game-ko-banner');
    this.reviveBtn = overlayEl.querySelector('#game-revive-btn');
    this.backBtn = overlayEl.querySelector('#game-back-btn');
    this.musicBtn = overlayEl.querySelector('#game-music-btn');
    this.throwEmojiEl = overlayEl.querySelector('#game-throw-emoji');
    this.toolBtns = Array.from(overlayEl.querySelectorAll('[data-tool]'));
    this.trayItems = Array.from(overlayEl.querySelectorAll('[data-item]'));
    this.waterBtn = overlayEl.querySelector('#game-water-btn');
    this.throwBtn = overlayEl.querySelector('#game-throw-btn');
    this.healBtn = overlayEl.querySelector('#game-heal-btn');

    // Offscreen compositor canvas for temporal cross-fade + source-atop injuries
    this.portraitCanvas = document.createElement('canvas');
    this.portraitCanvas.width = 512;
    this.portraitCanvas.height = 510;
    this.pCtx = this.portraitCanvas.getContext('2d');

    // Reusable 128x128 organic mottled capillary/bruise grain canvas
    this.bruiseTexCanvas = this._buildBruiseTexture();
    this.bruiseStampCanvas = document.createElement('canvas');
    this.bruiseStampCanvas.width = 128;
    this.bruiseStampCanvas.height = 128;
    this.bCtx = this.bruiseStampCanvas.getContext('2d');

    this.sprites = {};
    this.landmarks = {};
    this.spritesReady = false;
    this.loadingPromise = null;
    this.imgAspect = 1.003;

    this.running = false;
    this.rafId = null;
    this.lastTs = 0;
    this.time = 0;

    // Game state
    this.hp = 100;
    this.ko = false;
    this.combo = 0;
    this.comboTimer = 0;
    this.activeTool = 'slap';
    this.selectedItem = 'slipper';
    this.wetLevel = 0;
    this.bandaids = [];

    // Anatomical persistent injury state (0..1 per zone)
    this.injury = {
      leftEye: 0,
      rightEye: 0,
      leftCheek: 0,
      rightCheek: 0,
      nose: 0,
      mouth: 0,
      forehead: 0,
      noseBlood: 0,
      mouthBlood: 0,
      leftBrowBlood: 0,
      rightBrowBlood: 0,
      foreheadBlood: 0,
      leftCheekScrape: 0,
      rightCheekScrape: 0,
    };

    // Frame sequencer + temporal cross-fade state
    this.prevFrame = 'idle';
    this.currFrame = 'idle';
    this.fadeT = 1;
    this.fadeDur = 0.08;
    this.animQueue = [];
    this.animIdx = 0;
    this.animStepTimer = 0;
    this.dizzyIdx = 0;
    this.dizzyTimer = 0;
    this.idleActionTimer = 2.2;
    this.heavyHitTimer = 0;

    // Physics / springs
    this.recoilX = 0;
    this.recoilY = 0;
    this.recoilVx = 0;
    this.recoilVy = 0;
    this.recoilRot = 0;
    this.recoilVrot = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.camZoom = 1;
    this.shakeMag = 0;
    this.hitstop = 0;

    // Soft-mesh vertices (UV space)
    this.verts = [];
    for (let j = 0; j <= GRID_Y; j++) {
      for (let i = 0; i <= GRID_X; i++) {
        this.verts.push({
          u: i / GRID_X,
          v: j / GRID_Y,
          dx: 0,
          dy: 0,
          vx: 0,
          vy: 0,
        });
      }
    }

    // Gesture state
    this.gesture = null;
    this.pinch = null;

    // Dynamic FX collections
    this.blushMarks = [];
    this.tomatoMarks = [];
    this.waterDrops = [];
    this.bloodDrops = [];
    this.pinkStreaks = []; // diluted pink water-blood streaks after splash
    this.kissMarks = [];
    this.particles = [];
    this.bloodParticles = [];
    this.impactArcs = [];
    this.feathers = [];
    this.hearts = [];
    this.comicPops = [];
    this.projectiles = [];
    this.waterStreams = [];

    this.speechTimer = 0;
    this.lastSpeechAt = 0;

    this._bindEvents();
  }

  // Build organic mottled capillary/bruise grain texture once at startup
  _buildBruiseTexture() {
    const size = 128;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    g.clearRect(0, 0, size, size);

    // Pseudo-random seeded blobs for organic mottled hematomas
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 68; i++) {
      const x = 18 + rand() * (size - 36);
      const y = 18 + rand() * (size - 36);
      const r = 6 + rand() * 20;
      const a = 0.08 + rand() * 0.22;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(255, 255, 255, ${a})`);
      gr.addColorStop(1, 'rgba(255, 255, 255, 0)');
      g.fillStyle = gr;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }

    // Subtle capillary speckles
    for (let i = 0; i < 160; i++) {
      const x = 14 + rand() * (size - 28);
      const y = 14 + rand() * (size - 28);
      const r = 0.8 + rand() * 2.1;
      g.fillStyle = `rgba(255, 255, 255, ${0.06 + rand() * 0.16})`;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }

    return c;
  }

  _playVoiceSlot(slot) {
    const list = VOICE_CLIPS[slot];
    if (!Array.isArray(list) || list.length === 0) return;
    try {
      const src = pickRandom(list);
      const a = new Audio(src);
      a.volume = 0.92;
      a.play().catch(() => {});
    } catch {
      // Ignore if clip missing or blocked
    }
  }

  async _loadSprites() {
    if (this.spritesReady) return;
    if (this.loadingPromise) return this.loadingPromise;

    this.loadingEl.hidden = false;
    this.loadingEl.textContent = 'Ahmet hazırlanıyor... ✨';

    const loadOne = (name) =>
      new Promise((resolve) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          this.sprites[name] = img;
          if (name === 'idle' && img.naturalHeight > 0) {
            this.imgAspect = img.naturalWidth / img.naturalHeight;
            this.portraitCanvas.height = Math.round(512 / this.imgAspect);
            this._resize();
          }
          resolve();
        };
        img.onerror = () => resolve();
        img.src = `./assets/ahmet/${name}.webp?v=13`;
      });

    this.loadingPromise = (async () => {
      // Phase 1: landmarks + 11 core frames for fast startup
      const lmkPromise = fetch('./assets/ahmet/landmarks.json?v=13')
        .then((r) => (r.ok ? r.json() : {}))
        .then((d) => {
          this.landmarks = d;
        })
        .catch(() => {
          this.landmarks = {};
        });

      await Promise.all([lmkPromise, ...CORE_FRAMES.map(loadOne)]);
      this.spritesReady = true;
      this.loadingEl.hidden = true;

      // Phase 2: immediately stream remaining 37 frames in parallel in background
      Promise.all(EXTRA_FRAMES.map(loadOne)).catch(() => {});
    })();

    return this.loadingPromise;
  }

  async open(musicPlaying) {
    this.overlay.hidden = false;
    requestAnimationFrame(() => {
      this.overlay.classList.add('is-open');
    });
    this.syncMusicState(musicPlaying);
    this._resize();
    this._updateHud();

    this.running = true;
    this.lastTs = performance.now();
    this._rafLoop = (ts) => this._frame(ts);
    this.rafId = requestAnimationFrame(this._rafLoop);

    await this._loadSprites();
    if (this.hp > 0) {
      this._say('Dokun veya kaydır… yavaş vur 😅', true);
    }
  }

  close() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.overlay.classList.remove('is-open');
    this.overlay.classList.remove('is-heavy-hit');
    setTimeout(() => {
      if (!this.running) {
        this.overlay.hidden = true;
      }
    }, 340);
    this.onClose();
  }

  syncMusicState(playing) {
    this.musicBtn.classList.toggle('is-playing', Boolean(playing));
    this.musicBtn.classList.toggle('is-muted', !playing);
    this.musicBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
  }

  _resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const isMobile = this.width < 600;
    const maxW = isMobile ? Math.min(this.width * 0.96, 420) : Math.min(540, this.width * 0.62);
    const maxH = this.height * (isMobile ? 0.60 : 0.68);
    this.drawH = Math.min(maxH, maxW / this.imgAspect);
    this.drawW = this.drawH * this.imgAspect;
    this.cx = this.width * 0.5;
    this.cy = this.height * (isMobile ? 0.56 : 0.57);
  }

  _bindEvents() {
    this._onResize = () => this._resize();
    window.addEventListener('resize', this._onResize);

    this.backBtn.addEventListener('click', () => this.close());
    this.musicBtn.addEventListener('click', () => {
      const playing = this.onToggleMusic();
      this.syncMusicState(playing);
    });

    this.toolBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeTool = btn.dataset.tool;
        this.toolBtns.forEach((b) => {
          const act = b === btn;
          b.classList.toggle('is-active', act);
          b.setAttribute('aria-pressed', act ? 'true' : 'false');
        });
      });
    });

    this.trayItems.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedItem = btn.dataset.item;
        this.throwEmojiEl.textContent = ITEM_META[this.selectedItem].emoji;
        this.trayItems.forEach((b) =>
          b.classList.toggle('is-selected', b === btn)
        );
        this.throwItem(this.selectedItem);
      });
    });

    this.waterBtn.addEventListener('click', () => this.launchWater());
    this.throwBtn.addEventListener('click', () => this.throwItem(this.selectedItem));
    this.healBtn.addEventListener('click', () => this.heal());
    this.reviveBtn.addEventListener('click', () => this.heal(true));

    this._onPointerDown = (e) => {
      if (!this.running || !this.spritesReady) return;
      const x = e.clientX;
      const y = e.clientY;
      if (this.activeTool === 'pinch') {
        const uv = this._screenToUV(x, y);
        if (uv.u >= -0.05 && uv.u <= 1.05 && uv.v >= -0.05 && uv.v <= 1.05) {
          this.pinch = {
            startX: x,
            startY: y,
            curX: x,
            curY: y,
            u: clamp(uv.u, 0, 1),
            v: clamp(uv.v, 0, 1),
          };
          this._playAnim('happy', true);
          this._say(pickRandom(QUOTES.pinch));
          this._playVoiceSlot('pinch');
        }
        return;
      }
      this.gesture = {
        id: e.pointerId,
        sx: x,
        sy: y,
        cx: x,
        cy: y,
        triggered: false,
      };
    };

    this._onPointerMove = (e) => {
      if (this.pinch) {
        this.pinch.curX = e.clientX;
        this.pinch.curY = e.clientY;
        if (Math.random() > 0.72) {
          this.hearts.push({
            x: e.clientX + (Math.random() - 0.5) * 20,
            y: e.clientY - 10,
            vx: (Math.random() - 0.5) * 32,
            vy: -(48 + Math.random() * 40),
            size: 10 + Math.random() * 8,
            age: 0,
            life: 1.0,
            color: '#ffd6a5',
          });
        }
        return;
      }

      if (!this.gesture || this.gesture.triggered || e.pointerId !== this.gesture.id) {
        return;
      }
      const dx = e.clientX - this.gesture.sx;
      const dy = e.clientY - this.gesture.sy;
      this.gesture.cx = e.clientX;
      this.gesture.cy = e.clientY;
      const dist = Math.hypot(dx, dy);
      if (dist >= 36) {
        this.gesture.triggered = true;
        if (dy < -28 && Math.abs(dy) > Math.abs(dx) * 0.9) {
          this._executeStrike({
            x: this.gesture.sx,
            y: this.gesture.sy,
            kind: 'uppercut',
            dirX: dx * 0.01,
            dirY: -1,
            heavy: true,
          });
        } else if (dx < 0) {
          this._executeStrike({
            x: this.gesture.sx,
            y: this.gesture.sy,
            kind: 'hook-left',
            dirX: -1,
            dirY: 0.12,
            heavy: true,
          });
        } else {
          this._executeStrike({
            x: this.gesture.sx,
            y: this.gesture.sy,
            kind: 'hook-right',
            dirX: 1,
            dirY: 0.12,
            heavy: true,
          });
        }
      }
    };

    this._onPointerUp = (e) => {
      if (this.pinch) {
        this.pinch = null;
        this.recoilVx += (Math.random() - 0.5) * 90;
      }
      if (this.gesture && e.pointerId === this.gesture.id) {
        if (!this.gesture.triggered) {
          this._executeStrike({
            x: this.gesture.sx,
            y: this.gesture.sy,
            kind: 'tap',
            dirX: this.gesture.sx >= this.cx ? -1 : 1,
            dirY: 0.15,
            heavy: false,
          });
        }
        this.gesture = null;
      }
    };

    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove, { passive: true });
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
  }

  _screenToUV(x, y) {
    const left = this.cx + this.recoilX - this.drawW * 0.5;
    const top = this.cy + this.recoilY - this.drawH * 0.5;
    return {
      u: (x - left) / this.drawW,
      v: (y - top) / this.drawH,
    };
  }

  _uvToScreen(u, v) {
    const left = this.cx + this.recoilX - this.drawW * 0.5;
    const top = this.cy + this.recoilY - this.drawH * 0.5;
    return {
      x: left + u * this.drawW,
      y: top + v * this.drawH,
    };
  }

  _getFrameLmk(name) {
    return this.landmarks[name] || this.landmarks.idle || DEFAULT_LMK;
  }

  _getLiveLmk() {
    const a = this._getFrameLmk(this.prevFrame);
    const b = this._getFrameLmk(this.currFrame);
    return lerpLmk(a, b, easeOutCubic(this.fadeT));
  }

  _transitionTo(name, fadeMs = 80) {
    const target = this.sprites[name] ? name : 'idle';
    if (target === this.currFrame && this.fadeT >= 1) return;
    this.prevFrame = this.currFrame;
    this.currFrame = target;
    this.fadeT = 0;
    this.fadeDur = Math.max(0.025, fadeMs / 1000);
  }

  _playAnim(key, force = false) {
    if (this.ko && key !== 'happy') return;
    const seq = ANIMS[key];
    if (!seq || seq.length === 0) return;
    if (!force && this.animQueue.length > 0 && key === 'blink') return;
    // Fallback cleanly if an extra frame is still streaming
    this.animQueue = seq;
    this.animIdx = 0;
    const step = seq[0];
    this.animStepTimer = step.hold / 1000;
    this._transitionTo(step.frame, step.fade);
  }

  _say(text, force = false) {
    const now = performance.now();
    if (!force && now - this.lastSpeechAt < 650) return;
    this.lastSpeechAt = now;
    this.speechEl.textContent = text;
    this.speechEl.hidden = false;
    requestAnimationFrame(() => {
      this.speechEl.classList.add('is-visible');
    });
    this.speechTimer = 2.15;
  }

  _applyDamage(amount) {
    this.hp = clamp(this.hp - amount, 0, 100);
    if (this.hp <= 0 && !this.ko) {
      this.ko = true;
      this.animQueue = [];
      this.dizzyIdx = 0;
      this.dizzyTimer = 0.25;
      this._transitionTo('dizzy-1', 170);
      this.koBanner.hidden = false;
      this._say(pickRandom(QUOTES.ko), true);
      this._playVoiceSlot('ko');
    } else if (this.hp > 0 && this.ko) {
      this.ko = false;
      this.koBanner.hidden = true;
    }
    this._updateHud();
  }

  _updateHud() {
    this.hpFill.style.width = `${this.hp}%`;
    this.hpFill.classList.toggle('is-low', this.hp <= 30);
    this.hpText.textContent = `${Math.round(this.hp)}%`;

    if (this.combo >= 2) {
      this.comboBadge.hidden = false;
      const frenzy = this.combo >= 10;
      this.comboBadge.textContent = frenzy
        ? `x${this.combo} ÇILGIN!`
        : `x${this.combo}`;
      this.comboBadge.classList.toggle('is-frenzy', frenzy);
      this.overlay.classList.toggle('is-frenzy', frenzy);
    } else {
      this.comboBadge.hidden = true;
      this.overlay.classList.remove('is-frenzy');
    }
  }

  _indentMesh(u, v, dirX, dirY, strength = 0.08) {
    for (const vt of this.verts) {
      const d = Math.hypot(vt.u - u, vt.v - v);
      if (d < 0.34) {
        const w = Math.pow(1 - d / 0.34, 1.8) * strength;
        vt.vx += dirX * w * 18;
        vt.vy += dirY * w * 18;
      }
    }
  }

  _spawnBloodDrop(u, v, speedScale = 1) {
    this.bloodDrops.push({
      u: clamp(u, 0.24, 0.76),
      v: clamp(v, 0.18, 0.78),
      startV: clamp(v, 0.18, 0.78),
      r: 0.0046 + Math.random() * 0.0045,
      speed: (0.016 + Math.random() * 0.022) * speedScale,
      maxTrail: 0.042 + Math.random() * 0.095,
      age: 0,
      life: 16 + Math.random() * 8,
    });
    if (this.bloodDrops.length > 16) this.bloodDrops.shift();
  }

  _spawnBloodMist(x, y, dirX, dirY, count = 12) {
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * 1.15;
      const baseA = Math.atan2(dirY, dirX) + spread;
      const spd = 95 + Math.random() * 240;
      this.bloodParticles.push({
        x,
        y,
        vx: Math.cos(baseA) * spd,
        vy: Math.sin(baseA) * spd - 45,
        size: 1.6 + Math.random() * 3.6,
        color: Math.random() > 0.35 ? '#8f0a17' : '#52040b',
        age: 0,
        life: 0.35 + Math.random() * 0.34,
      });
    }
  }

  _detectHitZone(uv) {
    const lm = this._getLiveLmk();
    const eyeSpan = Math.max(0.08, Math.hypot(lm.re[0] - lm.le[0], lm.re[1] - lm.le[1]));
    const midEyeY = (lm.le[1] + lm.re[1]) * 0.5;
    const mouthX = (lm.ml[0] + lm.mr[0]) * 0.5;
    const mouthY = (lm.ml[1] + lm.mr[1]) * 0.5;

    if (Math.hypot(uv.u - lm.le[0], uv.v - lm.le[1]) < eyeSpan * 0.42) return 'leftEye';
    if (Math.hypot(uv.u - lm.re[0], uv.v - lm.re[1]) < eyeSpan * 0.42) return 'rightEye';
    if (uv.v < midEyeY - eyeSpan * 0.25 && Math.abs(uv.u - lm.nose[0]) < eyeSpan * 0.95) {
      return 'forehead';
    }
    if (Math.hypot(uv.u - lm.nose[0], uv.v - lm.nose[1]) < eyeSpan * 0.36) return 'nose';
    if (
      Math.abs(uv.u - mouthX) < eyeSpan * 0.62 &&
      uv.v > mouthY - eyeSpan * 0.22 &&
      uv.v < mouthY + eyeSpan * 0.72
    ) {
      return 'mouth';
    }
    return uv.u < lm.nose[0] ? 'leftCheek' : 'rightCheek';
  }

  _executeStrike({ x, y, kind, dirX, dirY, heavy }) {
    const uv = this._screenToUV(x, y);
    const zone = this._detectHitZone(uv);
    const lm = this._getLiveLmk();

    this.combo = this.comboTimer > 0 ? this.combo + 1 : 1;
    this.comboTimer = 1.45;
    const isFinisher = this.combo > 0 && this.combo % 5 === 0;
    const strong = heavy || isFinisher || this.combo >= 10;
    const mult = strong ? 1.42 : 1.0;

    let animKey = 'slapLeft';
    let dmg = strong ? 10 : 6;
    let quotePool = QUOTES.slap;
    let bloodSpawned = false;
    let recoilSign = -1;

    if (kind === 'uppercut') {
      animKey = 'uppercut';
      recoilSign = 0;
      dmg = 12;
      quotePool = QUOTES.chin;
      this.injury.mouth = clamp(this.injury.mouth + 0.36, 0, 1);
      this.injury.mouthBlood = clamp(this.injury.mouthBlood + 0.44, 0, 1);
      this.injury.noseBlood = clamp(this.injury.noseBlood + 0.18, 0, 1);
      this._spawnBloodDrop((lm.ml[0] + lm.mr[0]) * 0.52, (lm.ml[1] + lm.mr[1]) * 0.5 + 0.014, 1.25);
      bloodSpawned = true;
    } else if (kind === 'hook-left') {
      // Swiped RIGHT -> LEFT: head whips toward viewer's LEFT (hookLeft)
      animKey = 'hookLeft';
      recoilSign = -1;
      dmg = 11;
      this.injury.rightCheek = clamp(this.injury.rightCheek + 0.34, 0, 1);
      this.injury.rightCheekScrape = clamp(this.injury.rightCheekScrape + 0.30, 0, 1);
      this.injury.rightEye = clamp(this.injury.rightEye + 0.28, 0, 1);
      if (this.injury.rightEye >= 0.38) {
        this.injury.rightBrowBlood = clamp(this.injury.rightBrowBlood + 0.42, 0, 1);
        this._spawnBloodDrop(lm.re[0] + 0.04, lm.re[1] - 0.025, 1.15);
        bloodSpawned = true;
      }
      quotePool = this.injury.rightEye > 0.42 ? QUOTES.eye : QUOTES.slap;
    } else if (kind === 'hook-right') {
      // Swiped LEFT -> RIGHT: head whips toward viewer's RIGHT (hookRight)
      animKey = 'hookRight';
      recoilSign = 1;
      dmg = 11;
      this.injury.leftCheek = clamp(this.injury.leftCheek + 0.34, 0, 1);
      this.injury.leftCheekScrape = clamp(this.injury.leftCheekScrape + 0.30, 0, 1);
      this.injury.leftEye = clamp(this.injury.leftEye + 0.28, 0, 1);
      if (this.injury.leftEye >= 0.38) {
        this.injury.leftBrowBlood = clamp(this.injury.leftBrowBlood + 0.42, 0, 1);
        this._spawnBloodDrop(lm.le[0] - 0.04, lm.le[1] - 0.025, 1.15);
        bloodSpawned = true;
      }
      quotePool = this.injury.leftEye > 0.42 ? QUOTES.eye : QUOTES.slap;
    } else {
      // Anatomical tap zone strike
      if (zone === 'leftEye') {
        animKey = 'slapRight';
        recoilSign = 1;
        quotePool = QUOTES.eye;
        this.injury.leftEye = clamp(this.injury.leftEye + 0.30 * mult, 0, 1);
        if (this.injury.leftEye >= 0.40) {
          this.injury.leftBrowBlood = clamp(this.injury.leftBrowBlood + 0.38, 0, 1);
          this._spawnBloodDrop(lm.le[0] - 0.036, lm.le[1] - 0.024);
          bloodSpawned = true;
        }
      } else if (zone === 'rightEye') {
        animKey = 'slapLeft';
        recoilSign = -1;
        quotePool = QUOTES.eye;
        this.injury.rightEye = clamp(this.injury.rightEye + 0.30 * mult, 0, 1);
        if (this.injury.rightEye >= 0.40) {
          this.injury.rightBrowBlood = clamp(this.injury.rightBrowBlood + 0.38, 0, 1);
          this._spawnBloodDrop(lm.re[0] + 0.036, lm.re[1] - 0.024);
          bloodSpawned = true;
        }
      } else if (zone === 'nose') {
        animKey = 'jabNose';
        recoilSign = 0;
        quotePool = QUOTES.nose;
        this.injury.nose = clamp(this.injury.nose + 0.34 * mult, 0, 1);
        this.injury.noseBlood = clamp(this.injury.noseBlood + 0.38 * mult, 0, 1);
        this._spawnBloodDrop(lm.nose[0] + (Math.random() - 0.5) * 0.014, lm.nose[1] + 0.015, 1.15);
        bloodSpawned = true;
      } else if (zone === 'forehead') {
        animKey = 'jabNose';
        recoilSign = 0;
        this.injury.forehead = clamp(this.injury.forehead + 0.32 * mult, 0, 1);
        if (this.injury.forehead >= 0.25) {
          this.injury.foreheadBlood = clamp(this.injury.foreheadBlood + 0.38, 0, 1);
          this._spawnBloodDrop(lm.nose[0] + 0.014, lm.le[1] - 0.072);
          bloodSpawned = true;
        }
      } else if (zone === 'mouth') {
        animKey = 'uppercut';
        recoilSign = 0;
        quotePool = QUOTES.chin;
        this.injury.mouth = clamp(this.injury.mouth + 0.32 * mult, 0, 1);
        if (this.injury.mouth >= 0.26) {
          this.injury.mouthBlood = clamp(this.injury.mouthBlood + 0.38, 0, 1);
          this._spawnBloodDrop((lm.ml[0] + lm.mr[0]) * 0.5 + 0.018, (lm.ml[1] + lm.mr[1]) * 0.5 + 0.016);
          bloodSpawned = true;
        }
      } else if (zone === 'leftCheek') {
        animKey = 'slapRight';
        recoilSign = 1;
        this.injury.leftCheek = clamp(this.injury.leftCheek + 0.28 * mult, 0, 1);
        if (this.injury.leftCheek >= 0.55) {
          this.injury.leftCheekScrape = clamp(this.injury.leftCheekScrape + 0.30, 0, 1);
        }
      } else {
        animKey = 'slapLeft';
        recoilSign = -1;
        this.injury.rightCheek = clamp(this.injury.rightCheek + 0.28 * mult, 0, 1);
        if (this.injury.rightCheek >= 0.55) {
          this.injury.rightCheekScrape = clamp(this.injury.rightCheekScrape + 0.30, 0, 1);
        }
      }
    }

    // Play smooth 4-6 frame LivePortrait sequence
    this._playAnim(animKey, true);

    // Hitstop, camera zoom punch & heavy crimson edge flash
    this.hitstop = strong ? 0.052 : 0.030;
    this.shakeMag = Math.min(22, (strong ? 13 : 7) + this.combo * 0.65);
    this.camZoom = strong ? 1.072 : 1.028;

    this.recoilVx += recoilSign * (strong ? 460 : 330);
    this.recoilVy += kind === 'uppercut' ? -280 : -80;
    this.recoilVrot += recoilSign * (strong ? 4.1 : 2.9);
    this.squashX = kind === 'uppercut' ? 0.90 : strong ? 1.13 : 1.09;
    this.squashY = kind === 'uppercut' ? 1.12 : strong ? 0.88 : 0.92;

    if (strong || isFinisher) {
      this.heavyHitTimer = 0.20;
      this.overlay.classList.add('is-heavy-hit');
      this.impactArcs.push({
        x: clamp(x, 60, this.width - 60),
        y: clamp(y, 70, this.height - 90),
        rot:
          kind === 'uppercut'
            ? -Math.PI * 0.5
            : kind === 'hook-left'
            ? Math.PI * 0.92
            : 0.08,
        r: 72 + Math.random() * 26,
        age: 0,
        life: 0.26,
      });
    }

    this._indentMesh(
      clamp(uv.u, 0.16, 0.84),
      clamp(uv.v, 0.16, 0.74),
      dirX,
      dirY,
      strong ? 0.14 : 0.10
    );

    if (uv.u >= 0.22 && uv.u <= 0.78 && uv.v >= 0.2 && uv.v <= 0.72) {
      this.blushMarks.push({ u: uv.u, v: uv.v, age: 0, life: 5.4 });
      if (this.blushMarks.length > 5) this.blushMarks.shift();
    }

    if (bloodSpawned || strong) {
      this._spawnBloodMist(
        x,
        y,
        dirX || -0.3,
        dirY || -0.4,
        isFinisher ? 16 : bloodSpawned ? 10 : 6
      );
    }

    this.comicPops.push({
      x: clamp(x, 68, this.width - 68),
      y: clamp(y - 18, 84, this.height - 100),
      word:
        kind === 'uppercut'
          ? 'APARKAT!'
          : isFinisher
          ? 'BOOM!'
          : pickRandom(COMIC_WORDS),
      rot: (Math.random() - 0.5) * 0.36,
      age: 0,
      life: 0.44,
    });

    for (let i = 0; i < (strong ? 14 : 9); i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 115 + Math.random() * 220;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 2.5 + Math.random() * 4.5,
        color: i % 2 === 0 ? '#ffe6a7' : '#ff9eb5',
        age: 0,
        life: 0.30 + Math.random() * 0.22,
      });
    }

    if (this.combo >= 6 && this.combo % 4 === 0) {
      this._say(pickRandom(QUOTES.combo), true);
    } else {
      this._say(pickRandom(quotePool));
    }

    this._playVoiceSlot('slap');
    this._applyDamage(dmg);
  }

  launchWater() {
    this._playAnim('surprised', true);
    this.waterStreams.push({
      sx: 52,
      sy: this.height - 90,
      tx: this.cx + (Math.random() - 0.5) * this.drawW * 0.26,
      ty: this.cy - this.drawH * 0.08,
      t: 0,
      dur: 0.32,
    });
    this._playVoiceSlot('water');
  }

  _onWaterHit(tx, ty) {
    this.wetLevel = 1.0;
    this.tomatoMarks = [];

    // Spawn brief diluted pink-water streaks if there was active bleeding
    const hadBlood =
      this.injury.noseBlood > 0.1 ||
      this.injury.mouthBlood > 0.1 ||
      this.injury.leftBrowBlood > 0.1 ||
      this.injury.rightBrowBlood > 0.1 ||
      this.injury.foreheadBlood > 0.1 ||
      this.bloodDrops.length > 0;
    if (hadBlood) {
      const lm = this._getLiveLmk();
      for (let i = 0; i < 6; i++) {
        this.pinkStreaks.push({
          u: clamp(lm.nose[0] + (Math.random() - 0.5) * 0.22, 0.28, 0.72),
          v: clamp(lm.nose[1] + (Math.random() - 0.3) * 0.14, 0.26, 0.62),
          len: 0.08 + Math.random() * 0.11,
          age: 0,
          life: 2.2 + Math.random() * 1.2,
        });
      }
    }

    this.bloodDrops = [];
    this.injury.noseBlood *= 0.22;
    this.injury.mouthBlood *= 0.22;
    this.injury.leftBrowBlood *= 0.22;
    this.injury.rightBrowBlood *= 0.22;
    this.injury.foreheadBlood *= 0.22;

    this.shakeMag = Math.max(this.shakeMag, 9);
    this.recoilVy += 120;
    this.squashX = 1.06;
    this.squashY = 0.94;
    this._playAnim('wet', true);
    this._say(pickRandom(QUOTES.water), true);
    this._applyDamage(4);

    for (let i = 0; i < 30; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 260;
      this.particles.push({
        x: tx,
        y: ty,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 60,
        size: 3.5 + Math.random() * 6,
        color:
          i % 2 === 0
            ? 'rgba(182, 232, 255, 0.9)'
            : 'rgba(255, 255, 255, 0.85)',
        age: 0,
        life: 0.5 + Math.random() * 0.4,
      });
    }

    for (let i = 0; i < 24; i++) {
      this.waterDrops.push({
        u: 0.24 + Math.random() * 0.52,
        v: 0.16 + Math.random() * 0.56,
        r: 3 + Math.random() * 5.2,
        speed: 0.05 + Math.random() * 0.11,
        age: 0,
        life: 4.5 + Math.random() * 3.0,
      });
    }
  }

  throwItem(type) {
    const meta = ITEM_META[type] || ITEM_META.slipper;
    if (!this.ko && type !== 'plush') {
      this._playAnim('surprised', true);
    }
    this.projectiles.push({
      type,
      emoji: meta.emoji,
      size: meta.size,
      damage: meta.damage,
      spin: meta.spin,
      sx: this.width - 54,
      sy: this.height * 0.56,
      tx: this.cx + (Math.random() - 0.5) * this.drawW * 0.26,
      ty: this.cy - this.drawH * (0.04 + Math.random() * 0.14),
      t: 0,
      dur: 0.42,
      phase: 'fly',
      vx: 0,
      vy: 0,
      x: 0,
      y: 0,
      rot: 0,
    });
    this._playVoiceSlot('throw');
  }

  _onProjectileHit(pr) {
    const uv = this._screenToUV(pr.tx, pr.ty);
    if (pr.type === 'plush') {
      this._playAnim('happy', true);
      this._applyDamage(pr.damage);
      this._say(pickRandom(QUOTES.plush), true);
      for (let i = 0; i < 14; i++) {
        this.hearts.push({
          x: pr.tx + (Math.random() - 0.5) * 44,
          y: pr.ty,
          vx: (Math.random() - 0.5) * 70,
          vy: -(60 + Math.random() * 70),
          size: 12 + Math.random() * 9,
          age: 0,
          life: 1.2 + Math.random() * 0.5,
          color: '#ff9eb5',
        });
      }
      return;
    }

    this.combo = this.comboTimer > 0 ? this.combo + 1 : 1;
    this.comboTimer = 1.4;
    this.shakeMag = Math.max(this.shakeMag, pr.type === 'slipper' ? 14 : 9);
    this.recoilVx -= 340;
    this.recoilVrot -= 2.9;
    this.squashX = 1.1;
    this.squashY = 0.90;
    this._indentMesh(
      clamp(uv.u, 0.2, 0.8),
      clamp(uv.v, 0.2, 0.75),
      -0.9,
      0.2,
      0.11
    );

    if (pr.type === 'slipper') {
      this._playAnim('hookLeft', true);
      this.injury.rightCheek = clamp(this.injury.rightCheek + 0.36, 0, 1);
      this.injury.rightCheekScrape = clamp(this.injury.rightCheekScrape + 0.25, 0, 1);
      this.injury.noseBlood = clamp(this.injury.noseBlood + 0.16, 0, 1);
      this.heavyHitTimer = 0.15;
      this.overlay.classList.add('is-heavy-hit');
      this.comicPops.push({
        x: pr.tx,
        y: pr.ty - 20,
        word: 'ŞLAPP!',
        rot: -0.18,
        age: 0,
        life: 0.52,
      });
    } else if (pr.type === 'pillow') {
      this._playAnim('jabAnnoyed', true);
      for (let i = 0; i < 24; i++) {
        this.feathers.push({
          x: pr.tx + (Math.random() - 0.5) * 32,
          y: pr.ty + (Math.random() - 0.5) * 24,
          vx: (Math.random() - 0.5) * 210,
          vy: -(40 + Math.random() * 110),
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 3.2,
          size: 7 + Math.random() * 9,
          age: 0,
          life: 1.6 + Math.random() * 1.1,
        });
      }
    } else if (pr.type === 'tomato') {
      this._playAnim('jabNose', true);
      this.tomatoMarks.push({
        u: clamp(uv.u, 0.25, 0.75),
        v: clamp(uv.v, 0.22, 0.66),
        r: 0.08 + Math.random() * 0.04,
        drip: 0,
      });
      if (this.tomatoMarks.length > 4) this.tomatoMarks.shift();
    }

    this._say(pickRandom(QUOTES[pr.type]), true);
    this._applyDamage(pr.damage);
  }

  heal(fullRevive = false) {
    this.hp = fullRevive ? 100 : clamp(this.hp + 38, 0, 100);
    this.ko = false;
    this.koBanner.hidden = true;
    this.combo = 0;
    this.comboTimer = 0;
    this.tomatoMarks = [];
    this.waterDrops = [];
    this.bloodDrops = [];
    this.pinkStreaks = [];
    this.blushMarks = [];
    this.wetLevel = 0;

    const hadNose = this.injury.nose > 0.2 || this.injury.noseBlood > 0.2;
    const hadCheek = this.injury.leftCheek > 0.2 || this.injury.rightCheek > 0.2;
    this.injury.noseBlood = 0;
    this.injury.mouthBlood = 0;
    this.injury.leftBrowBlood = 0;
    this.injury.rightBrowBlood = 0;
    this.injury.foreheadBlood = 0;
    const keep = fullRevive ? 0 : 0.30;
    this.injury.leftEye *= keep;
    this.injury.rightEye *= keep;
    this.injury.leftCheek *= keep;
    this.injury.rightCheek *= keep;
    this.injury.leftCheekScrape *= keep;
    this.injury.rightCheekScrape *= keep;
    this.injury.nose *= keep;
    this.injury.mouth *= keep;
    this.injury.forehead *= keep;

    this.bandaids = [];
    if (hadNose) {
      this.bandaids.push({ anchor: 'nose', rot: -0.06, scale: 1.0 });
    }
    if (hadCheek || !hadNose) {
      this.bandaids.push({
        anchor: this.injury.rightCheek >= this.injury.leftCheek ? 'rightCheek' : 'leftCheek',
        rot: -0.24,
        scale: 0.92,
      });
    }

    this.kissMarks.push({
      u: 0.36 + Math.random() * 0.28,
      v: 0.48 + Math.random() * 0.14,
      age: 0,
      life: 4.5,
    });

    this._playAnim('happy', true);
    this.recoilVy -= 60;
    this._say(pickRandom(QUOTES.heal), true);
    this._playVoiceSlot('heal');
    this._updateHud();

    for (let i = 0; i < 18; i++) {
      this.hearts.push({
        x: this.cx + (Math.random() - 0.5) * this.drawW * 0.65,
        y: this.cy + (Math.random() - 0.5) * this.drawH * 0.3,
        vx: (Math.random() - 0.5) * 48,
        vy: -(55 + Math.random() * 75),
        size: 12 + Math.random() * 10,
        age: 0,
        life: 1.4 + Math.random() * 0.7,
        color: i % 2 === 0 ? '#ff8fa3' : '#ffd89b',
      });
    }
  }

  // Stamp organic mottled bruise grain using reusable offscreen canvas
  _drawOrganicBruise(pCtx, cx, cy, rx, ry, rot, alpha, colorRgb, mode = 'multiply') {
    if (alpha <= 0.01) return;
    const bCtx = this.bCtx;
    const s = 128;
    bCtx.clearRect(0, 0, s, s);
    bCtx.globalCompositeOperation = 'source-over';

    // Fill soft base radial gradient
    const gr = bCtx.createRadialGradient(s * 0.5, s * 0.5, 4, s * 0.5, s * 0.5, s * 0.48);
    gr.addColorStop(0, `rgba(${colorRgb}, ${Math.min(1, alpha)})`);
    gr.addColorStop(0.58, `rgba(${colorRgb}, ${Math.min(1, alpha * 0.62)})`);
    gr.addColorStop(1, `rgba(${colorRgb}, 0)`);
    bCtx.fillStyle = gr;
    bCtx.fillRect(0, 0, s, s);

    // Modulate with organic capillary grain so skin looks naturally mottled (not flat circle)
    bCtx.globalCompositeOperation = 'destination-in';
    bCtx.globalAlpha = 0.85;
    bCtx.drawImage(this.bruiseTexCanvas, 0, 0);
    // Keep soft core cohesion
    bCtx.globalAlpha = 0.42;
    bCtx.fillStyle = gr;
    bCtx.fillRect(0, 0, s, s);
    bCtx.globalAlpha = 1;
    bCtx.globalCompositeOperation = 'source-over';

    pCtx.save();
    pCtx.globalCompositeOperation = mode;
    pCtx.translate(cx, cy);
    pCtx.rotate(rot);
    pCtx.drawImage(this.bruiseStampCanvas, -rx, -ry, rx * 2, ry * 2);
    pCtx.restore();
  }

  // Realistic jagged skin fissure with inflamed rim & dark crimson interior
  _drawSkinFissure(pCtx, x0, y0, x1, y1, intensity, seed = 1) {
    if (intensity <= 0.05) return;
    const a = Math.min(0.95, intensity * 1.15);
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / len;
    const ny = dx / len;

    const trace = (ctx) => {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      const segs = 5;
      for (let i = 1; i < segs; i++) {
        const t = i / segs;
        const j = Math.sin(t * 9.3 + seed * 3.1) * 1.6;
        ctx.lineTo(x0 + dx * t + nx * j, y0 + dy * t + ny * j);
      }
      ctx.lineTo(x1, y1);
      ctx.stroke();
    };

    pCtx.save();
    pCtx.globalCompositeOperation = 'source-atop';
    pCtx.lineCap = 'round';
    pCtx.lineJoin = 'round';

    // Inflamed reddened rim
    pCtx.strokeStyle = `rgba(164, 34, 42, ${a * 0.48})`;
    pCtx.lineWidth = 4.6;
    trace(pCtx);

    // Glossy blood edge
    pCtx.strokeStyle = `rgba(148, 12, 24, ${a * 0.85})`;
    pCtx.lineWidth = 2.4;
    trace(pCtx);

    // Dark recessed cut core
    pCtx.strokeStyle = `rgba(44, 3, 8, ${a})`;
    pCtx.lineWidth = 1.25;
    trace(pCtx);

    pCtx.restore();
  }

  _drawBloodTrickle(pCtx, sx, sy, length, width, wobbleSeed = 1) {
    if (length <= 2) return;
    pCtx.save();
    pCtx.globalCompositeOperation = 'source-atop';
    pCtx.lineCap = 'round';
    pCtx.lineJoin = 'round';

    const steps = 7;
    let prevX = sx;
    let prevY = sy;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const wob = Math.sin(t * 5.8 + wobbleSeed) * width * 0.7;
      const curX = sx + wob;
      const curY = sy + length * t;
      const segW = width * (1.28 - t * 0.42 + Math.sin(t * 8.4 + wobbleSeed) * 0.14);

      pCtx.strokeStyle = 'rgba(158, 15, 28, 0.86)';
      pCtx.lineWidth = segW * 1.42;
      pCtx.beginPath();
      pCtx.moveTo(prevX, prevY);
      pCtx.lineTo(curX, curY);
      pCtx.stroke();

      pCtx.strokeStyle = 'rgba(82, 4, 11, 0.95)';
      pCtx.lineWidth = segW * 0.76;
      pCtx.beginPath();
      pCtx.moveTo(prevX, prevY);
      pCtx.lineTo(curX, curY);
      pCtx.stroke();

      prevX = curX;
      prevY = curY;
    }

    // Wet pooling teardrop tip
    pCtx.fillStyle = 'rgba(82, 4, 11, 0.96)';
    pCtx.beginPath();
    pCtx.ellipse(prevX, prevY, width * 0.92, width * 1.22, 0, 0, Math.PI * 2);
    pCtx.fill();

    // Specular wet highlight
    pCtx.fillStyle = 'rgba(255, 224, 224, 0.60)';
    pCtx.beginPath();
    pCtx.ellipse(prevX - width * 0.24, prevY - width * 0.34, width * 0.24, width * 0.36, -0.3, 0, Math.PI * 2);
    pCtx.fill();

    pCtx.restore();
  }

  _drawBandAid(pCtx, cx, cy, rot, bw, bh) {
    pCtx.save();
    pCtx.globalCompositeOperation = 'source-atop';
    pCtx.translate(cx, cy);
    pCtx.rotate(rot);

    pCtx.fillStyle = 'rgba(22, 10, 8, 0.28)';
    pCtx.beginPath();
    pCtx.roundRect(-bw * 0.5, -bh * 0.5 + 2.2, bw, bh, bh * 0.42);
    pCtx.fill();

    const grad = pCtx.createLinearGradient(0, -bh * 0.5, 0, bh * 0.5);
    grad.addColorStop(0, '#ead0b3');
    grad.addColorStop(0.5, '#dfbda0');
    grad.addColorStop(1, '#cfa987');
    pCtx.fillStyle = grad;
    pCtx.strokeStyle = 'rgba(148, 108, 80, 0.52)';
    pCtx.lineWidth = 1;
    pCtx.beginPath();
    pCtx.roundRect(-bw * 0.5, -bh * 0.5, bw, bh, bh * 0.42);
    pCtx.fill();
    pCtx.stroke();

    pCtx.fillStyle = 'rgba(248, 236, 222, 0.85)';
    pCtx.beginPath();
    pCtx.roundRect(-bw * 0.2, -bh * 0.42, bw * 0.4, bh * 0.84, 3);
    pCtx.fill();

    pCtx.fillStyle = 'rgba(128, 92, 68, 0.32)';
    for (const side of [-1, 1]) {
      for (let r = -1; r <= 1; r++) {
        pCtx.beginPath();
        pCtx.arc(side * bw * 0.33, r * bh * 0.22, 0.9, 0, Math.PI * 2);
        pCtx.fill();
      }
    }

    pCtx.restore();
  }

  _composePortrait() {
    const pw = this.portraitCanvas.width;
    const ph = this.portraitCanvas.height;
    const pCtx = this.pCtx;
    pCtx.clearRect(0, 0, pw, ph);

    const imgPrev = this.sprites[this.prevFrame] || this.sprites.idle;
    const imgCurr = this.sprites[this.currFrame] || this.sprites.idle;
    if (!imgCurr) return;

    const alpha = easeOutCubic(this.fadeT);
    pCtx.globalCompositeOperation = 'source-over';
    if (alpha < 0.995 && imgPrev && imgPrev !== imgCurr) {
      pCtx.globalAlpha = 1;
      pCtx.drawImage(imgPrev, 0, 0, pw, ph);
      pCtx.globalAlpha = alpha;
      pCtx.drawImage(imgCurr, 0, 0, pw, ph);
      pCtx.globalAlpha = 1;
    } else {
      pCtx.globalAlpha = 1;
      pCtx.drawImage(imgCurr, 0, 0, pw, ph);
    }

    // All injuries/blood are strictly clipped to portrait silhouette (source-atop)
    const lm = this._getLiveLmk();
    const eyeDist = Math.max(0.08, Math.hypot(lm.re[0] - lm.le[0], lm.re[1] - lm.le[1])) * pw;
    const px = (pt) => pt[0] * pw;
    const py = (pt) => pt[1] * ph;
    const inj = this.injury;

    // 1. Fresh mottled slap erythema
    for (const m of this.blushMarks) {
      const a = (1 - m.age / m.life) * 0.42;
      this._drawOrganicBruise(pCtx, m.u * pw, m.v * ph, eyeDist * 0.46, eyeDist * 0.36, 0.18, a, '192, 46, 56', 'multiply');
    }

    // 2. Persistent mottled cheek bruising & light scrapes
    for (const side of ['left', 'right']) {
      const val = side === 'left' ? inj.leftCheek : inj.rightCheek;
      const scr = side === 'left' ? inj.leftCheekScrape : inj.rightCheekScrape;
      const sgn = side === 'left' ? -1 : 1;
      const cx = px(side === 'left' ? lm.le : lm.re) + sgn * eyeDist * 0.22;
      const cy = py(lm.nose) + eyeDist * 0.16;

      if (val > 0.04) {
        this._drawOrganicBruise(pCtx, cx, cy, eyeDist * 0.48, eyeDist * 0.38, sgn * 0.22, val * 0.64, '148, 42, 62', 'multiply');
        if (val > 0.40) {
          this._drawOrganicBruise(pCtx, cx - sgn * 4, cy + 4, eyeDist * 0.30, eyeDist * 0.24, sgn * 0.16, (val - 0.36) * 0.72, '78, 32, 62', 'multiply');
        }
      }
      if (scr > 0.05) {
        this._drawSkinFissure(pCtx, cx - sgn * 8, cy - 10, cx + sgn * 10, cy - 3, scr * 0.7, side === 'left' ? 2 : 5);
        this._drawSkinFissure(pCtx, cx - sgn * 5, cy - 4, cx + sgn * 11, cy + 2, scr * 0.55, side === 'left' ? 3 : 7);
      }
    }

    // 3. Periorbital black eyes + 3D puffed lower eyelid highlight + brow laceration & temple blood
    for (const side of ['left', 'right']) {
      const val = side === 'left' ? inj.leftEye : inj.rightEye;
      const browBld = side === 'left' ? inj.leftBrowBlood : inj.rightBrowBlood;
      const ex = px(side === 'left' ? lm.le : lm.re);
      const ey = py(side === 'left' ? lm.le : lm.re);
      const sgn = side === 'left' ? -1 : 1;

      if (val > 0.04) {
        // Outer yellowish-olive healing halo
        this._drawOrganicBruise(pCtx, ex + sgn * 5, ey + eyeDist * 0.16, eyeDist * 0.50, eyeDist * 0.36, sgn * 0.18, val * 0.44, '124, 104, 38', 'multiply');
        // Deep mottled plum-purple under-eye hematoma
        this._drawOrganicBruise(pCtx, ex + sgn * 2, ey + eyeDist * 0.12, eyeDist * 0.38, eyeDist * 0.28, sgn * 0.12, val * 0.82, '66, 26, 56', 'multiply');
        // Dark swelling crease
        this._drawOrganicBruise(pCtx, ex, ey + eyeDist * 0.06, eyeDist * 0.28, eyeDist * 0.16, sgn * 0.08, val * 0.62, '38, 16, 34', 'multiply');
        // Subtle 3D puffed lower-eyelid specular ridge
        if (val > 0.28) {
          pCtx.save();
          pCtx.globalCompositeOperation = 'screen';
          const hg = pCtx.createRadialGradient(ex, ey + eyeDist * 0.11, 1, ex, ey + eyeDist * 0.11, eyeDist * 0.22);
          hg.addColorStop(0, `rgba(255, 224, 214, ${Math.min(0.16, val * 0.18)})`);
          hg.addColorStop(1, 'rgba(255, 224, 214, 0)');
          pCtx.fillStyle = hg;
          pCtx.beginPath();
          pCtx.ellipse(ex, ey + eyeDist * 0.11, eyeDist * 0.22, eyeDist * 0.07, sgn * 0.06, 0, Math.PI * 2);
          pCtx.fill();
          pCtx.restore();
        }
      }
      if (browBld > 0.05) {
        this._drawSkinFissure(
          pCtx,
          ex + sgn * eyeDist * 0.14,
          ey - eyeDist * 0.24,
          ex + sgn * eyeDist * 0.37,
          ey - eyeDist * 0.18,
          browBld,
          side === 'left' ? 1.7 : 4.1
        );
        this._drawBloodTrickle(
          pCtx,
          ex + sgn * eyeDist * 0.29,
          ey - eyeDist * 0.19,
          eyeDist * (0.28 + browBld * 0.56),
          2.1,
          side === 'left' ? 2.1 : 4.3
        );
      }
    }

    // 4. Forehead abrasion & vertical trickle
    if (inj.forehead > 0.05) {
      const fx = px(lm.nose) + eyeDist * 0.09;
      const fy = (py(lm.le) + py(lm.re)) * 0.5 - eyeDist * 0.60;
      this._drawOrganicBruise(pCtx, fx, fy, eyeDist * 0.38, eyeDist * 0.24, -0.1, inj.forehead * 0.52, '136, 38, 48', 'multiply');
      if (inj.foreheadBlood > 0.05) {
        this._drawSkinFissure(pCtx, fx - 10, fy - 2, fx + 9, fy + 4, inj.foreheadBlood * 0.9, 6.2);
        this._drawBloodTrickle(pCtx, fx - 3, fy + 4, eyeDist * (0.20 + inj.foreheadBlood * 0.36), 1.9, 1.3);
      }
    }

    // 5. Realistic nose bruise & nostril-to-philtrum nosebleed
    if (inj.nose > 0.05) {
      this._drawOrganicBruise(pCtx, px(lm.nose), py(lm.nose) - eyeDist * 0.05, eyeDist * 0.24, eyeDist * 0.28, 0, inj.nose * 0.60, '138, 32, 44', 'multiply');
    }
    if (inj.noseBlood > 0.05) {
      const nx = px(lm.nose);
      const ny = py(lm.nose) + eyeDist * 0.06;
      this._drawBloodTrickle(pCtx, nx + eyeDist * 0.09, ny, eyeDist * (0.19 + inj.noseBlood * 0.44), 2.5, 0.8);
      if (inj.noseBlood > 0.34) {
        this._drawBloodTrickle(pCtx, nx - eyeDist * 0.08, ny + 1, eyeDist * (0.11 + (inj.noseBlood - 0.3) * 0.34), 1.9, 3.1);
      }
    }

    // 6. Split lower lip fissure & chin blood trickle
    if (inj.mouth > 0.05) {
      const mx = (px(lm.ml) + px(lm.mr)) * 0.5;
      const my = (py(lm.ml) + py(lm.mr)) * 0.5;
      this._drawOrganicBruise(pCtx, mx + eyeDist * 0.09, my + eyeDist * 0.05, eyeDist * 0.30, eyeDist * 0.18, 0.08, inj.mouth * 0.56, '112, 20, 34', 'multiply');
      if (inj.mouthBlood > 0.05) {
        this._drawSkinFissure(pCtx, mx + eyeDist * 0.07, my + eyeDist * 0.03, mx + eyeDist * 0.17, my + eyeDist * 0.11, inj.mouthBlood, 8.4);
        this._drawBloodTrickle(pCtx, mx + eyeDist * 0.12, my + eyeDist * 0.09, eyeDist * (0.17 + inj.mouthBlood * 0.46), 2.2, 5.1);
      }
    }

    // 7. Diluted pink water-blood streaks after splashing water on active wounds
    for (const ps of this.pinkStreaks) {
      const a = (1 - ps.age / ps.life) * 0.36;
      pCtx.save();
      pCtx.globalCompositeOperation = 'source-atop';
      const sx = ps.u * pw;
      const sy = ps.v * ph;
      const len = ps.len * ph * Math.min(1, ps.age * 2.5 + 0.25);
      pCtx.strokeStyle = `rgba(182, 56, 70, ${a})`;
      pCtx.lineWidth = 3.2;
      pCtx.lineCap = 'round';
      pCtx.beginPath();
      pCtx.moveTo(sx, sy);
      pCtx.lineTo(sx + Math.sin(ps.u * 19) * 3, sy + len);
      pCtx.stroke();
      pCtx.restore();
    }

    // 8. Active running blood drops + thin fading trails
    for (const bd of this.bloodDrops) {
      const fadeA = clamp((1 - bd.age / bd.life) * 1.6, 0, 1);
      const sx = bd.u * pw;
      const sy = bd.startV * ph;
      const cy = bd.v * ph;
      if (cy > sy + 2) {
        pCtx.save();
        pCtx.globalCompositeOperation = 'source-atop';
        pCtx.strokeStyle = `rgba(112, 9, 19, ${0.65 * fadeA})`;
        pCtx.lineWidth = bd.r * pw * 0.9;
        pCtx.lineCap = 'round';
        pCtx.beginPath();
        pCtx.moveTo(sx, sy);
        pCtx.lineTo(sx, cy);
        pCtx.stroke();

        pCtx.fillStyle = `rgba(82, 4, 11, ${0.94 * fadeA})`;
        pCtx.beginPath();
        pCtx.ellipse(sx, cy, bd.r * pw * 0.85, bd.r * pw * 1.18, 0, 0, Math.PI * 2);
        pCtx.fill();

        pCtx.fillStyle = `rgba(255, 224, 224, ${0.62 * fadeA})`;
        pCtx.beginPath();
        pCtx.arc(sx - bd.r * pw * 0.25, cy - bd.r * pw * 0.3, bd.r * pw * 0.26, 0, Math.PI * 2);
        pCtx.fill();
        pCtx.restore();
      }
    }

    // 9. Woven fabric band-aids locked to nose/cheek landmarks after heal
    for (const ba of this.bandaids) {
      if (ba.anchor === 'nose') {
        this._drawBandAid(pCtx, px(lm.nose), py(lm.nose) - eyeDist * 0.08, ba.rot, eyeDist * 0.56, eyeDist * 0.19);
      } else if (ba.anchor === 'leftCheek') {
        this._drawBandAid(pCtx, px(lm.le) - eyeDist * 0.22, py(lm.nose) + eyeDist * 0.14, ba.rot, eyeDist * 0.50 * ba.scale, eyeDist * 0.18 * ba.scale);
      } else {
        this._drawBandAid(pCtx, px(lm.re) + eyeDist * 0.22, py(lm.nose) + eyeDist * 0.14, -ba.rot, eyeDist * 0.50 * ba.scale, eyeDist * 0.18 * ba.scale);
      }
    }

    // Clean silhouette clip so multiply bruises never bleed outside hair/shirt alpha
    pCtx.globalCompositeOperation = 'destination-in';
    pCtx.globalAlpha = 1;
    pCtx.drawImage(imgCurr, 0, 0, pw, ph);
    pCtx.globalCompositeOperation = 'source-over';
  }

  _drawMeshSprite(ctx, img) {
    const baseLeft = this.cx + this.recoilX - this.drawW * 0.5;
    const baseTop = this.cy + this.recoilY - this.drawH * 0.5;
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;

    ctx.save();
    ctx.translate(this.cx + this.recoilX, this.cy + this.recoilY);
    ctx.rotate(this.recoilRot);
    ctx.scale(this.squashX * this.camZoom, this.squashY * this.camZoom);
    ctx.translate(-(this.cx + this.recoilX), -(this.cy + this.recoilY));

    const getV = (i, j) => this.verts[j * (GRID_X + 1) + i];

    for (let j = 0; j < GRID_Y; j++) {
      for (let i = 0; i < GRID_X; i++) {
        const v00 = getV(i, j);
        const v10 = getV(i + 1, j);
        const v01 = getV(i, j + 1);
        const v11 = getV(i + 1, j + 1);

        const x00 = baseLeft + (v00.u + v00.dx) * this.drawW;
        const y00 = baseTop + (v00.v + v00.dy) * this.drawH;
        const x10 = baseLeft + (v10.u + v10.dx) * this.drawW;
        const y10 = baseTop + (v10.v + v10.dy) * this.drawH;
        const x01 = baseLeft + (v01.u + v01.dx) * this.drawW;
        const y01 = baseTop + (v01.v + v01.dy) * this.drawH;
        const x11 = baseLeft + (v11.u + v11.dx) * this.drawW;
        const y11 = baseTop + (v11.v + v11.dy) * this.drawH;

        const sx0 = v00.u * iw;
        const sy0 = v00.v * ih;
        const sx1 = v10.u * iw;
        const sy1 = v01.v * ih;

        this._drawTexturedTriangle(ctx, img, sx0, sy0, sx1, sy0, sx0, sy1, x00, y00, x10, y10, x01, y01);
        this._drawTexturedTriangle(ctx, img, sx1, sy0, sx1, sy1, sx0, sy1, x10, y10, x11, y11, x01, y01);
      }
    }

    ctx.restore();
  }

  _drawTexturedTriangle(ctx, img, sx0, sy0, sx1, sy1, sx2, sy2, x0, y0, x1, y1, x2, y2) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.closePath();
    ctx.clip();

    const denom = sx0 * (sy2 - sy1) - sx1 * sy2 + sx2 * sy1 + (sx1 - sx2) * sy0;
    if (Math.abs(denom) < 0.0001) {
      ctx.restore();
      return;
    }
    const m11 = -(sy0 * (x2 - x1) - sy1 * x2 + sy2 * x1 + (sy1 - sy2) * x0) / denom;
    const m12 = (sy1 * y2 + sy0 * (y1 - y2) - sy2 * y1 + (sy2 - sy1) * y0) / denom;
    const m21 = (sx0 * (x2 - x1) - sx1 * x2 + sx2 * x1 + (sx1 - sx2) * x0) / denom;
    const m22 = -(sx1 * y2 + sx0 * (y1 - y2) - sx2 * y1 + (sx2 - sx1) * y0) / denom;
    const dx = (sx0 * (sy2 * x1 - sy1 * x2) + sy0 * (sx1 * x2 - sx2 * x1) + (sx2 * sy1 - sx1 * sy2) * x0) / denom;
    const dy = (sx0 * (sy2 * y1 - sy1 * y2) + sy0 * (sx1 * y2 - sx2 * y1) + (sx2 * sy1 - sx1 * sy2) * y0) / denom;

    ctx.transform(m11, m12, m21, m22, dx, dy);
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  }

  _drawHeart(ctx, x, y, size, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, size * 0.35);
    ctx.bezierCurveTo(-size, -size * 0.2, -size * 0.65, -size * 0.9, 0, -size * 0.3);
    ctx.bezierCurveTo(size * 0.65, -size * 0.9, size, -size * 0.2, 0, size * 0.35);
    ctx.fill();
    ctx.restore();
  }

  _frame(ts) {
    if (!this.running) return;
    this.rafId = requestAnimationFrame(this._rafLoop);
    const rawDt = Math.min((ts - this.lastTs) / 1000, 0.05);
    this.lastTs = ts;

    if (this.hitstop > 0) {
      this.hitstop -= rawDt;
      return;
    }

    const dt = rawDt;
    this.time += dt;

    if (this.fadeT < 1) {
      this.fadeT = Math.min(1, this.fadeT + dt / this.fadeDur);
    }

    if (this.heavyHitTimer > 0) {
      this.heavyHitTimer -= dt;
      if (this.heavyHitTimer <= 0) {
        this.overlay.classList.remove('is-heavy-hit');
      }
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this._updateHud();
      }
    }

    if (this.speechTimer > 0) {
      this.speechTimer -= dt;
      if (this.speechTimer <= 0) {
        this.speechEl.classList.remove('is-visible');
      }
    }

    // Dynamic HP-aware living idle & animation sequencer
    if (this.ko) {
      this.dizzyTimer -= dt;
      if (this.dizzyTimer <= 0) {
        this.dizzyIdx = (this.dizzyIdx + 1) % DIZZY_LOOP.length;
        const st = DIZZY_LOOP[this.dizzyIdx];
        this.dizzyTimer = st.hold / 1000;
        this._transitionTo(st.frame, st.fade);
      }
    } else if (this.animQueue.length > 0) {
      this.animStepTimer -= dt;
      if (this.animStepTimer <= 0) {
        this.animIdx += 1;
        if (this.animIdx < this.animQueue.length) {
          const st = this.animQueue[this.animIdx];
          this.animStepTimer = st.hold / 1000;
          this._transitionTo(st.frame, st.fade);
        } else {
          this.animQueue = [];
        }
      }
    } else {
      this.idleActionTimer -= dt;
      if (this.idleActionTimer <= 0) {
        const r = Math.random();
        if (this.hp > 65) {
          if (r < 0.42) this._playAnim('blink');
          else if (r < 0.62) this._playAnim('lookLeft');
          else if (r < 0.80) this._playAnim('lookRight');
          else this._playAnim('smirk');
          this.idleActionTimer = 2.4 + Math.random() * 2.1;
        } else if (this.hp > 35) {
          if (r < 0.34) this._playAnim('blink');
          else if (r < 0.62) this._playAnim('nervous');
          else if (r < 0.84) this._playAnim('annoyed');
          else this._playAnim('hurt');
          this.idleActionTimer = 2.2 + Math.random() * 1.9;
        } else {
          if (r < 0.36) this._playAnim('hurt');
          else if (r < 0.72) {
            this._playAnim('beg');
            if (Math.random() > 0.5) this._say(pickRandom(QUOTES.beg));
          } else {
            this._playAnim('blink');
          }
          this.idleActionTimer = 2.0 + Math.random() * 1.8;
        }
      }
    }

    this.wetLevel = Math.max(0, this.wetLevel - dt * 0.08);

    // Update FX timers
    for (let i = this.blushMarks.length - 1; i >= 0; i--) {
      this.blushMarks[i].age += dt;
      if (this.blushMarks[i].age >= this.blushMarks[i].life) {
        this.blushMarks.splice(i, 1);
      }
    }

    for (let i = this.pinkStreaks.length - 1; i >= 0; i--) {
      this.pinkStreaks[i].age += dt;
      if (this.pinkStreaks[i].age >= this.pinkStreaks[i].life) {
        this.pinkStreaks.splice(i, 1);
      }
    }

    for (let i = this.bloodDrops.length - 1; i >= 0; i--) {
      const bd = this.bloodDrops[i];
      bd.age += dt;
      if (bd.v - bd.startV < bd.maxTrail) {
        bd.v += bd.speed * dt;
      }
      if (bd.age >= bd.life || bd.v > 0.92) {
        this.bloodDrops.splice(i, 1);
      }
    }

    // Whole-body recoil springs + subtle HP-aware breathing
    const breathAmp = this.hp < 40 ? 0.012 : 0.004;
    const breath = Math.sin(this.time * (this.hp < 40 ? 4.3 : 1.9)) * breathAmp;
    this.recoilVx += (-98 * this.recoilX - 11.5 * this.recoilVx) * dt;
    this.recoilVy += (-98 * this.recoilY - 11.5 * this.recoilVy) * dt;
    this.recoilX += this.recoilVx * dt;
    this.recoilY += this.recoilVy * dt;
    this.recoilVrot += (-86 * this.recoilRot - 10.5 * this.recoilVrot) * dt;
    this.recoilRot += this.recoilVrot * dt;
    this.squashX = lerp(this.squashX, 1 + breath, 1 - Math.exp(-12 * dt));
    this.squashY = lerp(this.squashY, 1 - breath * 0.6, 1 - Math.exp(-12 * dt));
    this.camZoom = lerp(this.camZoom, 1, 1 - Math.exp(-10 * dt));
    this.shakeMag *= Math.pow(0.02, dt);

    // Soft-mesh vertex springs + cheek-pinch pull
    const pPull = this.pinch
      ? {
          dx: clamp((this.pinch.curX - this.pinch.startX) / this.drawW, -0.18, 0.18),
          dy: clamp((this.pinch.curY - this.pinch.startY) / this.drawH, -0.16, 0.16),
        }
      : null;

    for (const vt of this.verts) {
      let tx = 0;
      let ty = 0;
      if (this.pinch && pPull) {
        const d = Math.hypot(vt.u - this.pinch.u, vt.v - this.pinch.v);
        if (d < 0.28) {
          const w = Math.pow(1 - d / 0.28, 1.5);
          tx = pPull.dx * w;
          ty = pPull.dy * w;
        }
      }
      vt.vx += (-122 * (vt.dx - tx) - 11.5 * vt.vx) * dt;
      vt.vy += (-122 * (vt.dy - ty) - 11.5 * vt.vy) * dt;
      vt.dx += vt.vx * dt;
      vt.dy += vt.vy * dt;
    }

    // Clear & apply screen shake
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    const sx = (Math.random() - 0.5) * this.shakeMag;
    const sy = (Math.random() - 0.5) * this.shakeMag;
    ctx.save();
    ctx.translate(sx, sy);

    // Soft pedestal glow
    const glow = ctx.createRadialGradient(
      this.cx,
      this.cy,
      this.drawW * 0.1,
      this.cx,
      this.cy,
      this.drawW * 0.85
    );
    glow.addColorStop(0, 'rgba(255, 214, 190, 0.18)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(this.cx, this.cy, this.drawW * 0.85, 0, Math.PI * 2);
    ctx.fill();

    // Composite frame cross-fade + organic source-atop injuries, then deform via soft-mesh
    if (this.spritesReady) {
      this._composePortrait();
      this._drawMeshSprite(ctx, this.portraitCanvas);
    }

    // Tomato splatter marks
    for (const tm of this.tomatoMarks) {
      tm.drip = Math.min(0.18, tm.drip + dt * 0.02);
      const pt = this._uvToScreen(tm.u, tm.v);
      const rad = tm.r * this.drawW;
      ctx.save();
      ctx.fillStyle = 'rgba(198, 36, 44, 0.84)';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(pt.x - rad * 0.25, pt.y, rad * 0.5, tm.drip * this.drawH, rad * 0.25);
      ctx.fill();
      ctx.restore();
    }

    // Kiss decals
    for (let i = this.kissMarks.length - 1; i >= 0; i--) {
      const km = this.kissMarks[i];
      km.age += dt;
      if (km.age >= km.life) {
        this.kissMarks.splice(i, 1);
        continue;
      }
      const pt = this._uvToScreen(km.u, km.v);
      ctx.save();
      ctx.globalAlpha = 1 - km.age / km.life;
      ctx.font = '24px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('💋', pt.x, pt.y);
      ctx.restore();
    }

    // Trickling glossy water droplets
    for (let i = this.waterDrops.length - 1; i >= 0; i--) {
      const wd = this.waterDrops[i];
      wd.age += dt;
      wd.v += wd.speed * dt;
      if (wd.age >= wd.life || wd.v > 1.05) {
        this.waterDrops.splice(i, 1);
        continue;
      }
      const pt = this._uvToScreen(wd.u, wd.v);
      ctx.save();
      ctx.globalAlpha = Math.min(0.88, (1 - wd.age / wd.life) * 1.4);
      ctx.fillStyle = 'rgba(184, 232, 255, 0.72)';
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y, wd.r * 0.72, wd.r * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.arc(pt.x - wd.r * 0.2, pt.y - wd.r * 0.35, wd.r * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Orbiting 3D stars above head when KO
    if (this.ko && this.spritesReady) {
      const headPt = this._uvToScreen(0.5, 0.14);
      for (let i = 0; i < 5; i++) {
        const a = this.time * 2.8 + (i / 5) * Math.PI * 2;
        const ox = Math.cos(a) * this.drawW * 0.32;
        const oy = Math.sin(a) * 14;
        const sc = 0.75 + (Math.sin(a) + 1) * 0.22;
        ctx.save();
        ctx.font = `${Math.round(22 * sc)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⭐', headPt.x + ox, headPt.y + oy);
        ctx.restore();
      }
    }

    // Curved impact swipe arcs
    for (let i = this.impactArcs.length - 1; i >= 0; i--) {
      const ar = this.impactArcs[i];
      ar.age += dt;
      if (ar.age >= ar.life) {
        this.impactArcs.splice(i, 1);
        continue;
      }
      const t = ar.age / ar.life;
      ctx.save();
      ctx.translate(ar.x, ar.y);
      ctx.rotate(ar.rot);
      ctx.globalAlpha = (1 - t) * 0.92;
      ctx.strokeStyle = 'rgba(255, 240, 214, 0.9)';
      ctx.lineWidth = 10 * (1 - t * 0.65);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, ar.r * (0.7 + t * 0.55), -0.65, 0.65);
      ctx.stroke();
      ctx.restore();
    }

    // Water stream flight
    for (let i = this.waterStreams.length - 1; i >= 0; i--) {
      const ws = this.waterStreams[i];
      ws.t += dt / ws.dur;
      if (ws.t >= 1) {
        this._onWaterHit(ws.tx, ws.ty);
        this.waterStreams.splice(i, 1);
        continue;
      }
      for (let k = 0; k < 4; k++) {
        const tt = Math.max(0, ws.t - k * 0.04);
        const px = lerp(ws.sx, ws.tx, tt);
        const py = lerp(ws.sy, ws.ty, tt) - Math.sin(tt * Math.PI) * 140;
        ctx.save();
        ctx.fillStyle = `rgba(176, 232, 255, ${0.9 - k * 0.18})`;
        ctx.beginPath();
        ctx.arc(px, py, 14 - k * 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Throwable projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      if (pr.phase === 'fly') {
        pr.t += dt / pr.dur;
        if (pr.t >= 1) {
          this._onProjectileHit(pr);
          pr.phase = 'bounce';
          pr.x = pr.tx;
          pr.y = pr.ty;
          pr.vx = 180 + Math.random() * 110;
          pr.vy = -210;
          if (pr.type === 'tomato' || pr.type === 'pillow') {
            this.projectiles.splice(i, 1);
            continue;
          }
        } else {
          pr.x = lerp(pr.sx, pr.tx, pr.t);
          pr.y = lerp(pr.sy, pr.ty, pr.t) - Math.sin(pr.t * Math.PI) * 120;
          pr.rot += pr.spin * dt;
        }
      } else {
        pr.vy += 680 * dt;
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        pr.rot += pr.spin * dt;
        if (pr.y > this.height + 80) {
          this.projectiles.splice(i, 1);
          continue;
        }
      }
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(pr.rot);
      ctx.font = `${pr.size}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pr.emoji, 0, 0);
      ctx.restore();
    }

    // Sparks / splash particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += 420 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.save();
      ctx.globalAlpha = 1 - p.age / p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Micro blood mist spray
    for (let i = this.bloodParticles.length - 1; i >= 0; i--) {
      const bp = this.bloodParticles[i];
      bp.age += dt;
      if (bp.age >= bp.life) {
        this.bloodParticles.splice(i, 1);
        continue;
      }
      bp.vy += 560 * dt;
      bp.x += bp.vx * dt;
      bp.y += bp.vy * dt;
      ctx.save();
      ctx.globalAlpha = (1 - bp.age / bp.life) * 0.92;
      ctx.fillStyle = bp.color;
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, bp.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Pillow feathers
    for (let i = this.feathers.length - 1; i >= 0; i--) {
      const f = this.feathers[i];
      f.age += dt;
      if (f.age >= f.life) {
        this.feathers.splice(i, 1);
        continue;
      }
      f.vy += 55 * dt;
      f.vx *= Math.pow(0.4, dt);
      f.x += (f.vx + Math.sin(this.time * 3 + f.rot) * 28) * dt;
      f.y += f.vy * dt;
      f.rot += f.vrot * dt;
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.globalAlpha = 1 - f.age / f.life;
      ctx.fillStyle = 'rgba(255, 252, 248, 0.9)';
      ctx.beginPath();
      ctx.ellipse(0, 0, f.size, f.size * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Rising hearts
    for (let i = this.hearts.length - 1; i >= 0; i--) {
      const h = this.hearts[i];
      h.age += dt;
      if (h.age >= h.life) {
        this.hearts.splice(i, 1);
        continue;
      }
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      this._drawHeart(ctx, h.x, h.y, h.size, h.color, 1 - h.age / h.life);
    }

    // Comic impact pops
    for (let i = this.comicPops.length - 1; i >= 0; i--) {
      const c = this.comicPops[i];
      c.age += dt;
      if (c.age >= c.life) {
        this.comicPops.splice(i, 1);
        continue;
      }
      const t = c.age / c.life;
      const sc = 0.75 + Math.sin(t * Math.PI) * 0.5;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.scale(sc, sc);
      ctx.globalAlpha = 1 - t * t;
      ctx.font = '800 26px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = '#3d1022';
      ctx.lineWidth = 6;
      ctx.strokeText(c.word, 0, 0);
      ctx.fillStyle = '#ffe59c';
      ctx.fillText(c.word, 0, 0);
      ctx.restore();
    }

    ctx.restore();
  }
}
