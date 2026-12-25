// "Ahmet'i Döv" V4 — Pure AI-Inpainted Injury Layers (dmg1/dmg2/soot), Real Tomato Splat & Füze!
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
  missile: [],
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

const ALL_FRAMES = [...CORE_FRAMES, ...EXTRA_FRAMES];

const DEFAULT_LMK = {
  le: [0.429, 0.411],
  re: [0.568, 0.404],
  nose: [0.495, 0.498],
  ml: [0.447, 0.555],
  mr: [0.575, 0.549],
};

// Direct directional mapping verified from V3 landmarks.json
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
    { frame: 'surprised-2', hold: 320, fade: 90 },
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
    'İslerim yıkandı bari 💦',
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
  missile: [
    'FÜZE YASAKTI YA!! 🚀😵',
    'KÜL OLDUM RESMEN 💀',
    "NATO'YA ŞİKAYET EDİCEM!",
    'SU AT SU YANIYORUM!! 🔥',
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
  missile: { emoji: '🚀', damage: 24, size: 54, spin: 0 },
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

    // Offscreen compositors for temporal cross-fade & per-zone photographic AI layer masking
    this.portraitCanvas = document.createElement('canvas');
    this.portraitCanvas.width = 512;
    this.portraitCanvas.height = 510;
    this.pCtx = this.portraitCanvas.getContext('2d');

    this.layerCanvas = document.createElement('canvas');
    this.layerCanvas.width = 512;
    this.layerCanvas.height = 510;
    this.lCtx = this.layerCanvas.getContext('2d');

    // Sprite layers: clean + AI-inpainted dmg1, dmg2, soot + photorealistic fx-tomato
    this.sprites = {};
    this.dmg1 = {};
    this.dmg2 = {};
    this.soot = {};
    this.fxTomato = null;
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
    this.sootLevel = 0; // 0..1 explosion soot layer after missile hit
    this.bandaids = [];

    // Anatomical per-zone damage state (drives real AI dmg1/dmg2 layer masks!)
    this.injury = {
      leftEye: 0,
      rightEye: 0,
      leftCheek: 0,
      rightCheek: 0,
      nose: 0,
      mouth: 0,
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
    this.blastTimer = 0;
    this.blastFlash = 0;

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

    this.gesture = null;
    this.pinch = null;

    // FX collections
    this.tomatoMarks = []; // [{ u, v, scale, rot, drip }]
    this.waterDrops = [];
    this.kissMarks = [];
    this.particles = [];
    this.impactArcs = [];
    this.blastRings = [];
    this.smokePuffs = [];
    this.headSmokeTimer = 0;
    this.feathers = [];
    this.hearts = [];
    this.comicPops = [];
    this.projectiles = [];
    this.waterStreams = [];

    this.speechTimer = 0;
    this.lastSpeechAt = 0;

    this._bindEvents();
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

  _loadImg(src, targetMap, key) {
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (targetMap) targetMap[key] = img;
        if (targetMap === this.sprites && key === 'idle' && img.naturalHeight > 0) {
          this.imgAspect = img.naturalWidth / img.naturalHeight;
          const ph = Math.round(512 / this.imgAspect);
          this.portraitCanvas.height = ph;
          this.layerCanvas.height = ph;
          this._resize();
        }
        resolve(img);
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  async _loadSprites() {
    if (this.spritesReady) return;
    if (this.loadingPromise) return this.loadingPromise;

    this.loadingEl.hidden = false;
    this.loadingEl.textContent = 'Ahmet hazırlanıyor... ✨';

    this.loadingPromise = (async () => {
      // Phase 1: landmarks, fx-tomato, core clean frames + idle dmg1/dmg2/soot
      const lmkPromise = fetch('./assets/ahmet/landmarks.json?v=14')
        .then((r) => (r.ok ? r.json() : {}))
        .then((d) => {
          this.landmarks = d;
        })
        .catch(() => {
          this.landmarks = {};
        });

      const tomPromise = this._loadImg('./assets/ahmet/fx-tomato.webp?v=14', null, '').then((im) => {
        this.fxTomato = im;
      });

      await Promise.all([
        lmkPromise,
        tomPromise,
        ...CORE_FRAMES.map((n) => this._loadImg(`./assets/ahmet/${n}.webp?v=14`, this.sprites, n)),
        this._loadImg('./assets/ahmet/dmg1/idle.webp?v=14', this.dmg1, 'idle'),
        this._loadImg('./assets/ahmet/dmg2/idle.webp?v=14', this.dmg2, 'idle'),
        this._loadImg('./assets/ahmet/soot/idle.webp?v=14', this.soot, 'idle'),
      ]);

      this.spritesReady = true;
      this.loadingEl.hidden = true;

      // Phase 2: stream remaining 37 clean frames + all dmg1, dmg2, soot overlays in background
      Promise.all([
        ...EXTRA_FRAMES.map((n) => this._loadImg(`./assets/ahmet/${n}.webp?v=14`, this.sprites, n)),
        ...ALL_FRAMES.filter((n) => n !== 'idle').map((n) =>
          this._loadImg(`./assets/ahmet/dmg1/${n}.webp?v=14`, this.dmg1, n)
        ),
        ...ALL_FRAMES.filter((n) => n !== 'idle').map((n) =>
          this._loadImg(`./assets/ahmet/dmg2/${n}.webp?v=14`, this.dmg2, n)
        ),
        ...ALL_FRAMES.filter((n) => n !== 'idle').map((n) =>
          this._loadImg(`./assets/ahmet/soot/${n}.webp?v=14`, this.soot, n)
        ),
      ]).catch(() => {});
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
      this._say('Dokun, kaydır veya füze at 😅', true);
    }
  }

  close() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.overlay.classList.remove('is-open', 'is-heavy-hit', 'is-blast');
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
      if (Math.hypot(dx, dy) >= 36) {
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
    this.speechTimer = 2.2;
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

  _detectHitZone(uv) {
    const lm = this._getLiveLmk();
    const eyeSpan = Math.max(0.08, Math.hypot(lm.re[0] - lm.le[0], lm.re[1] - lm.le[1]));
    const mouthX = (lm.ml[0] + lm.mr[0]) * 0.5;
    const mouthY = (lm.ml[1] + lm.mr[1]) * 0.5;

    if (Math.hypot(uv.u - lm.le[0], uv.v - lm.le[1]) < eyeSpan * 0.44) return 'leftEye';
    if (Math.hypot(uv.u - lm.re[0], uv.v - lm.re[1]) < eyeSpan * 0.44) return 'rightEye';
    if (Math.hypot(uv.u - lm.nose[0], uv.v - lm.nose[1]) < eyeSpan * 0.36) return 'nose';
    if (
      Math.abs(uv.u - mouthX) < eyeSpan * 0.65 &&
      uv.v > mouthY - eyeSpan * 0.24 &&
      uv.v < mouthY + eyeSpan * 0.72
    ) {
      return 'mouth';
    }
    return uv.u < lm.nose[0] ? 'leftCheek' : 'rightCheek';
  }

  _executeStrike({ x, y, kind, dirX, dirY, heavy }) {
    const uv = this._screenToUV(x, y);
    const zone = this._detectHitZone(uv);

    this.combo = this.comboTimer > 0 ? this.combo + 1 : 1;
    this.comboTimer = 1.45;
    const isFinisher = this.combo > 0 && this.combo % 5 === 0;
    const strong = heavy || isFinisher || this.combo >= 10;
    const mult = strong ? 1.42 : 1.0;

    let animKey = 'slapLeft';
    let dmg = strong ? 10 : 6;
    let quotePool = QUOTES.slap;
    let recoilSign = -1;

    if (kind === 'uppercut') {
      animKey = 'uppercut';
      recoilSign = 0;
      dmg = 12;
      quotePool = QUOTES.chin;
      this.injury.mouth = clamp(this.injury.mouth + 0.40, 0, 1);
      this.injury.nose = clamp(this.injury.nose + 0.16, 0, 1);
    } else if (kind === 'hook-left') {
      animKey = 'hookLeft';
      recoilSign = -1;
      dmg = 11;
      this.injury.rightCheek = clamp(this.injury.rightCheek + 0.38, 0, 1);
      this.injury.rightEye = clamp(this.injury.rightEye + 0.34, 0, 1);
      quotePool = this.injury.rightEye > 0.4 ? QUOTES.eye : QUOTES.slap;
    } else if (kind === 'hook-right') {
      animKey = 'hookRight';
      recoilSign = 1;
      dmg = 11;
      this.injury.leftCheek = clamp(this.injury.leftCheek + 0.38, 0, 1);
      this.injury.leftEye = clamp(this.injury.leftEye + 0.34, 0, 1);
      quotePool = this.injury.leftEye > 0.4 ? QUOTES.eye : QUOTES.slap;
    } else {
      if (zone === 'leftEye') {
        animKey = 'slapRight';
        recoilSign = 1;
        quotePool = QUOTES.eye;
        this.injury.leftEye = clamp(this.injury.leftEye + 0.36 * mult, 0, 1);
        this.injury.leftCheek = clamp(this.injury.leftCheek + 0.18 * mult, 0, 1);
      } else if (zone === 'rightEye') {
        animKey = 'slapLeft';
        recoilSign = -1;
        quotePool = QUOTES.eye;
        this.injury.rightEye = clamp(this.injury.rightEye + 0.36 * mult, 0, 1);
        this.injury.rightCheek = clamp(this.injury.rightCheek + 0.18 * mult, 0, 1);
      } else if (zone === 'nose') {
        animKey = 'jabNose';
        recoilSign = 0;
        quotePool = QUOTES.nose;
        this.injury.nose = clamp(this.injury.nose + 0.40 * mult, 0, 1);
        this.injury.mouth = clamp(this.injury.mouth + 0.20 * mult, 0, 1);
      } else if (zone === 'mouth') {
        animKey = 'uppercut';
        recoilSign = 0;
        quotePool = QUOTES.chin;
        this.injury.mouth = clamp(this.injury.mouth + 0.40 * mult, 0, 1);
      } else if (zone === 'leftCheek') {
        animKey = 'slapRight';
        recoilSign = 1;
        this.injury.leftCheek = clamp(this.injury.leftCheek + 0.34 * mult, 0, 1);
        this.injury.leftEye = clamp(this.injury.leftEye + 0.14 * mult, 0, 1);
      } else {
        animKey = 'slapLeft';
        recoilSign = -1;
        this.injury.rightCheek = clamp(this.injury.rightCheek + 0.34 * mult, 0, 1);
        this.injury.rightEye = clamp(this.injury.rightEye + 0.14 * mult, 0, 1);
      }
    }

    this._playAnim(animKey, true);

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
    // Wash away soot (with quick steam puffs!), tomato splats & slightly lighten dmg2
    if (this.sootLevel > 0.1) {
      for (let i = 0; i < 14; i++) {
        this.smokePuffs.push({
          x: tx + (Math.random() - 0.5) * 110,
          y: ty + (Math.random() - 0.5) * 90,
          vx: (Math.random() - 0.5) * 45,
          vy: -(35 + Math.random() * 55),
          r: 14 + Math.random() * 18,
          vr: 18,
          color: '235, 240, 248',
          alpha: 0.45,
          age: 0,
          life: 0.9 + Math.random() * 0.5,
        });
      }
    }
    this.sootLevel = 0;
    this.wetLevel = 1.0;
    this.tomatoMarks = [];
    for (const k of Object.keys(this.injury)) {
      this.injury[k] *= 0.85;
    }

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
    const isMissile = type === 'missile';
    this.projectiles.push({
      type,
      emoji: meta.emoji,
      size: meta.size,
      damage: meta.damage,
      spin: meta.spin,
      sx: this.width - 42,
      sy: isMissile ? this.height * 0.72 : this.height * 0.56,
      tx: isMissile ? this.cx : this.cx + (Math.random() - 0.5) * this.drawW * 0.26,
      ty: isMissile ? this.cy - this.drawH * 0.08 : this.cy - this.drawH * (0.04 + Math.random() * 0.14),
      t: 0,
      dur: isMissile ? 0.62 : 0.42,
      phase: 'fly',
      vx: 0,
      vy: 0,
      x: this.width - 42,
      y: isMissile ? this.height * 0.72 : this.height * 0.56,
      rot: 0,
      prevX: this.width - 42,
      prevY: isMissile ? this.height * 0.72 : this.height * 0.56,
    });
    this._playVoiceSlot(isMissile ? 'missile' : 'throw');
  }

  _detonateMissile(pr) {
    const tx = pr.tx;
    const ty = pr.ty;

    this.combo = this.comboTimer > 0 ? this.combo + 1 : 1;
    this.comboTimer = 1.65;
    this.hitstop = 0.085;
    this.shakeMag = 30;
    this.camZoom = 1.11;
    this.blastFlash = 1.0;
    this.blastTimer = 0.34;
    this.overlay.classList.add('is-blast');

    // Full soot charred face + boost all injuries!
    this.sootLevel = 1.0;
    for (const k of Object.keys(this.injury)) {
      this.injury[k] = clamp(this.injury[k] + 0.28, 0, 1);
    }

    // Launch recoil
    this.recoilVx -= 320;
    this.recoilVy -= 340;
    this.recoilVrot -= 4.8;
    this.squashX = 0.86;
    this.squashY = 1.16;
    this._indentMesh(0.5, 0.44, 0, -0.5, 0.18);
    this._playAnim(Math.random() > 0.5 ? 'uppercut' : 'hookLeft', true);

    // Expanding fiery shockwave rings
    this.blastRings.push(
      { x: tx, y: ty, r: 16, maxR: 220, age: 0, life: 0.42, color: '255, 224, 150', lw: 16 },
      { x: tx, y: ty, r: 8, maxR: 165, age: 0, life: 0.32, color: '255, 118, 42', lw: 10 }
    );

    // 34 fireball & glowing ember particles
    for (let i = 0; i < 34; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 110 + Math.random() * 360;
      const col = pickRandom(['#fff3b0', '#ffba08', '#f48c06', '#e85d04', '#dc2f02']);
      this.particles.push({
        x: tx,
        y: ty,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 40,
        size: 4 + Math.random() * 9,
        color: col,
        age: 0,
        life: 0.45 + Math.random() * 0.45,
      });
    }

    // 18 rising dark mushroom smoke puffs
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * Math.PI * 2;
      const dist = Math.random() * 56;
      this.smokePuffs.push({
        x: tx + Math.cos(a) * dist,
        y: ty + Math.sin(a) * dist * 0.7,
        vx: Math.cos(a) * (25 + Math.random() * 65),
        vy: -(55 + Math.random() * 110),
        r: 18 + Math.random() * 26,
        vr: 26 + Math.random() * 22,
        color: i % 3 === 0 ? '68, 52, 48' : '38, 34, 34',
        alpha: 0.78,
        age: 0,
        life: 1.2 + Math.random() * 0.85,
      });
    }

    this.comicPops.push({
      x: tx,
      y: ty - 34,
      word: 'KABOOM!!',
      rot: -0.08,
      age: 0,
      life: 0.72,
    });

    this._say(pickRandom(QUOTES.missile), true);
    this._applyDamage(pr.damage);
  }

  _onProjectileHit(pr) {
    if (pr.type === 'missile') {
      this._detonateMissile(pr);
      return;
    }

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
      this.injury.rightEye = clamp(this.injury.rightEye + 0.22, 0, 1);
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
      // Real photorealistic crushed tomato splat!
      this.tomatoMarks.push({
        u: clamp(uv.u, 0.30, 0.70),
        v: clamp(uv.v, 0.28, 0.62),
        scale: 0.22 + Math.random() * 0.08,
        rot: (Math.random() - 0.5) * 1.1,
        drip: 0,
      });
      if (this.tomatoMarks.length > 4) this.tomatoMarks.shift();
      // Juicy tomato splatter droplets bursting outward
      for (let i = 0; i < 16; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 85 + Math.random() * 185;
        this.particles.push({
          x: pr.tx,
          y: pr.ty,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 40,
          size: 2.5 + Math.random() * 4.5,
          color: i % 3 === 0 ? '#f2dc8c' : '#be161c',
          age: 0,
          life: 0.38 + Math.random() * 0.24,
        });
      }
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
    this.wetLevel = 0;
    this.sootLevel = 0;

    const hadNose = this.injury.nose > 0.25;
    const hadCheek = this.injury.leftCheek > 0.25 || this.injury.rightCheek > 0.25;
    const keep = fullRevive ? 0 : 0.28;
    for (const k of Object.keys(this.injury)) {
      this.injury[k] *= keep;
    }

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

  _drawCrossFaded(targetCtx, map, fallbackImg, pw, ph, alpha) {
    const imPrev = map[this.prevFrame] || map.idle || fallbackImg;
    const imCurr = map[this.currFrame] || map.idle || fallbackImg;
    if (!imCurr) return false;
    targetCtx.globalCompositeOperation = 'source-over';
    if (alpha < 0.995 && imPrev && imPrev !== imCurr) {
      targetCtx.globalAlpha = 1;
      targetCtx.drawImage(imPrev, 0, 0, pw, ph);
      targetCtx.globalAlpha = alpha;
      targetCtx.drawImage(imCurr, 0, 0, pw, ph);
      targetCtx.globalAlpha = 1;
    } else {
      targetCtx.globalAlpha = 1;
      targetCtx.drawImage(imCurr, 0, 0, pw, ph);
    }
    return true;
  }

  _stampMaskEllipse(lCtx, cx, cy, rx, ry, intensity) {
    if (intensity <= 0.01) return;
    lCtx.save();
    lCtx.translate(cx, cy);
    lCtx.scale(rx, ry);
    const g = lCtx.createRadialGradient(0, 0, 0.15, 0, 0, 1);
    const a = clamp(intensity, 0, 1);
    g.addColorStop(0, `rgba(255,255,255,${a})`);
    g.addColorStop(0.55, `rgba(255,255,255,${a * 0.78})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    lCtx.fillStyle = g;
    lCtx.beginPath();
    lCtx.arc(0, 0, 1, 0, Math.PI * 2);
    lCtx.fill();
    lCtx.restore();
  }

  // Reveal a real AI-inpainted layer (dmg1 or dmg2) per hit zone using live landmarks
  _compositeInjuryLayer(pCtx, map, tier, alpha, lm, pw, ph) {
    const imCurr = map[this.currFrame] || map.idle;
    if (!imCurr) return;
    const inj = this.injury;
    const globalTier =
      tier === 1
        ? clamp((88 - this.hp) / 40, 0, 1)
        : clamp((52 - this.hp) / 38, 0, 1);

    const thresh = tier === 1 ? 0.05 : 0.30;
    const zoneW = (val) => {
      const zw = tier === 1 ? clamp(val * 1.4, 0, 1) : clamp((val - thresh) / 0.45, 0, 1);
      return Math.max(zw, globalTier);
    };

    const wLE = zoneW(inj.leftEye);
    const wRE = zoneW(inj.rightEye);
    const wLC = zoneW(inj.leftCheek);
    const wRC = zoneW(inj.rightCheek);
    const wN = zoneW(inj.nose);
    const wM = zoneW(inj.mouth);
    if (Math.max(wLE, wRE, wLC, wRC, wN, wM) <= 0.02) return;

    const lCtx = this.lCtx;
    lCtx.clearRect(0, 0, pw, ph);
    if (!this._drawCrossFaded(lCtx, map, null, pw, ph, alpha)) return;

    const eyeDist = Math.max(0.08, Math.hypot(lm.re[0] - lm.le[0], lm.re[1] - lm.le[1])) * pw;
    const px = (pt) => pt[0] * pw;
    const py = (pt) => pt[1] * ph;
    const mx = (px(lm.ml) + px(lm.mr)) * 0.5;
    const my = (py(lm.ml) + py(lm.mr)) * 0.5;

    // Mask the AI injury layer strictly to damaged zones (keeps clean skin elsewhere!)
    lCtx.globalCompositeOperation = 'destination-in';
    lCtx.save();
    lCtx.clearRect(0, 0, 0, 0); // no-op safety
    lCtx.restore();

    // Build feathered union mask inside a temporary pass using destination-in?
    // Simpler: draw white radial zones using 'lighter' into temp? No, use a tiny inline mask canvas or drawImage per zone.
    // Even cleaner & zero extra allocation: clip-stamp into portraitCanvas per zone? Actually let's use one cached maskCanvas!
    if (!this.maskCanvas) {
      this.maskCanvas = document.createElement('canvas');
      this.maskCanvas.width = pw;
      this.maskCanvas.height = ph;
      this.mCtx = this.maskCanvas.getContext('2d');
    }
    const mCtx = this.mCtx;
    mCtx.clearRect(0, 0, pw, ph);
    mCtx.globalCompositeOperation = 'source-over';

    this._stampMaskEllipse(mCtx, px(lm.le), py(lm.le) + eyeDist * 0.08, eyeDist * 0.46, eyeDist * 0.42, wLE);
    this._stampMaskEllipse(mCtx, px(lm.re), py(lm.re) + eyeDist * 0.08, eyeDist * 0.46, eyeDist * 0.42, wRE);
    this._stampMaskEllipse(mCtx, px(lm.le) - eyeDist * 0.24, py(lm.nose) + eyeDist * 0.14, eyeDist * 0.48, eyeDist * 0.40, wLC);
    this._stampMaskEllipse(mCtx, px(lm.re) + eyeDist * 0.24, py(lm.nose) + eyeDist * 0.14, eyeDist * 0.48, eyeDist * 0.40, wRC);
    this._stampMaskEllipse(mCtx, px(lm.nose), py(lm.nose) + eyeDist * 0.04, eyeDist * 0.30, eyeDist * 0.36, wN);
    this._stampMaskEllipse(mCtx, mx, my + eyeDist * 0.06, eyeDist * 0.44, eyeDist * 0.32, wM);

    lCtx.drawImage(this.maskCanvas, 0, 0);
    lCtx.globalCompositeOperation = 'source-over';

    pCtx.save();
    pCtx.globalCompositeOperation = 'source-over';
    pCtx.drawImage(this.layerCanvas, 0, 0);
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

    const imgCurr = this.sprites[this.currFrame] || this.sprites.idle;
    if (!imgCurr) return;
    const alpha = easeOutCubic(this.fadeT);
    const lm = this._getLiveLmk();

    // 1) Base clean portrait (cross-faded)
    this._drawCrossFaded(pCtx, this.sprites, this.sprites.idle, pw, ph, alpha);

    // 2) Real AI-inpainted Tier 1 (bruised eye/cheek + small lip cut)
    this._compositeInjuryLayer(pCtx, this.dmg1, 1, alpha, lm, pw, ph);

    // 3) Real AI-inpainted Tier 2 (heavy swollen eyes + split bleeding lip, forehead blob removed!)
    this._compositeInjuryLayer(pCtx, this.dmg2, 2, alpha, lm, pw, ph);

    // 4) Real AI-inpainted Missile Soot face layer
    if (this.sootLevel > 0.01) {
      const lCtx = this.lCtx;
      lCtx.clearRect(0, 0, pw, ph);
      if (this._drawCrossFaded(lCtx, this.soot, null, pw, ph, alpha)) {
        pCtx.save();
        pCtx.globalAlpha = clamp(this.sootLevel, 0, 1);
        pCtx.globalCompositeOperation = 'source-atop';
        pCtx.drawImage(this.layerCanvas, 0, 0);
        pCtx.restore();
      }
    }

    // 5) Real photorealistic crushed tomato splats (warping 1:1 with the 2.5D soft-mesh!)
    if (this.fxTomato && this.tomatoMarks.length > 0) {
      pCtx.save();
      pCtx.globalCompositeOperation = 'source-atop';
      for (const tm of this.tomatoMarks) {
        const size = tm.scale * pw;
        const cx = tm.u * pw;
        const cy = (tm.v + tm.drip) * ph;
        pCtx.save();
        pCtx.translate(cx, cy);
        pCtx.rotate(tm.rot);
        pCtx.drawImage(this.fxTomato, -size * 0.5, -size * 0.5, size, size);
        pCtx.restore();
      }
      pCtx.restore();
    }

    // 6) Woven fabric band-aids locked to nose/cheek landmarks after heal
    const eyeDist = Math.max(0.08, Math.hypot(lm.re[0] - lm.le[0], lm.re[1] - lm.le[1])) * pw;
    for (const ba of this.bandaids) {
      if (ba.anchor === 'nose') {
        this._drawBandAid(pCtx, lm.nose[0] * pw, lm.nose[1] * ph - eyeDist * 0.08, ba.rot, eyeDist * 0.56, eyeDist * 0.19);
      } else if (ba.anchor === 'leftCheek') {
        this._drawBandAid(pCtx, lm.le[0] * pw - eyeDist * 0.22, lm.nose[1] * ph + eyeDist * 0.14, ba.rot, eyeDist * 0.50 * ba.scale, eyeDist * 0.18 * ba.scale);
      } else {
        this._drawBandAid(pCtx, lm.re[0] * pw + eyeDist * 0.22, lm.nose[1] * ph + eyeDist * 0.14, -ba.rot, eyeDist * 0.50 * ba.scale, eyeDist * 0.18 * ba.scale);
      }
    }

    // Clean silhouette clip to active frame alpha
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
      if (this.heavyHitTimer <= 0) this.overlay.classList.remove('is-heavy-hit');
    }

    if (this.blastTimer > 0) {
      this.blastTimer -= dt;
      if (this.blastTimer <= 0) this.overlay.classList.remove('is-blast');
    }
    this.blastFlash = Math.max(0, this.blastFlash - dt * 2.8);

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this._updateHud();
      }
    }

    if (this.speechTimer > 0) {
      this.speechTimer -= dt;
      if (this.speechTimer <= 0) this.speechEl.classList.remove('is-visible');
    }

    // Gentle rising wispy smoke curls from Ahmet's head after missile hit!
    if (this.sootLevel > 0.15 && this.spritesReady) {
      this.headSmokeTimer -= dt;
      if (this.headSmokeTimer <= 0) {
        this.headSmokeTimer = 0.22 + Math.random() * 0.22;
        const hp = this._uvToScreen(0.36 + Math.random() * 0.28, 0.20 + Math.random() * 0.12);
        this.smokePuffs.push({
          x: hp.x,
          y: hp.y,
          vx: (Math.random() - 0.5) * 18,
          vy: -(28 + Math.random() * 24),
          r: 10 + Math.random() * 10,
          vr: 14,
          color: '220, 220, 226',
          alpha: 0.28 * this.sootLevel,
          age: 0,
          life: 1.4 + Math.random() * 0.6,
        });
      }
    }

    // Slow natural wet slide for tomato splats
    for (const tm of this.tomatoMarks) {
      tm.drip = Math.min(0.08, tm.drip + dt * 0.008);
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

    // Whole-body recoil springs + subtle breathing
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

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    const sx = (Math.random() - 0.5) * this.shakeMag;
    const sy = (Math.random() - 0.5) * this.shakeMag;
    ctx.save();
    ctx.translate(sx, sy);

    // Soft pedestal glow
    const glow = ctx.createRadialGradient(this.cx, this.cy, this.drawW * 0.1, this.cx, this.cy, this.drawW * 0.85);
    glow.addColorStop(0, 'rgba(255, 214, 190, 0.18)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(this.cx, this.cy, this.drawW * 0.85, 0, Math.PI * 2);
    ctx.fill();

    // Composite clean + real AI dmg1/dmg2/soot + real smashed tomato + band-aids
    if (this.spritesReady) {
      this._composePortrait();
      this._drawMeshSprite(ctx, this.portraitCanvas);
    }

    // Pulsing red target reticle when a missile is inbound!
    const inboundMissile = this.projectiles.find((p) => p.type === 'missile' && p.phase === 'fly');
    if (inboundMissile) {
      const pulse = 1 + Math.sin(this.time * 28) * 0.12;
      const rad = 46 * pulse;
      ctx.save();
      ctx.translate(inboundMissile.tx, inboundMissile.ty);
      ctx.strokeStyle = 'rgba(255, 72, 56, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.45, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-rad - 10, 0); ctx.lineTo(-rad * 0.55, 0);
      ctx.moveTo(rad * 0.55, 0); ctx.lineTo(rad + 10, 0);
      ctx.moveTo(0, -rad - 10); ctx.lineTo(0, -rad * 0.55);
      ctx.moveTo(0, rad * 0.55); ctx.lineTo(0, rad + 10);
      ctx.stroke();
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

    // Expanding fiery shockwave rings
    for (let i = this.blastRings.length - 1; i >= 0; i--) {
      const br = this.blastRings[i];
      br.age += dt;
      if (br.age >= br.life) {
        this.blastRings.splice(i, 1);
        continue;
      }
      const t = easeOutCubic(br.age / br.life);
      ctx.save();
      ctx.strokeStyle = `rgba(${br.color}, ${(1 - t) * 0.92})`;
      ctx.lineWidth = Math.max(1.5, br.lw * (1 - t));
      ctx.beginPath();
      ctx.arc(br.x, br.y, lerp(br.r, br.maxR, t), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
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

    // Smoke puffs (missile trail, blast mushroom cloud, steam & head wisps)
    for (let i = this.smokePuffs.length - 1; i >= 0; i--) {
      const sp = this.smokePuffs[i];
      sp.age += dt;
      if (sp.age >= sp.life) {
        this.smokePuffs.splice(i, 1);
        continue;
      }
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.r += sp.vr * dt;
      const t = sp.age / sp.life;
      ctx.save();
      ctx.fillStyle = `rgba(${sp.color}, ${sp.alpha * (1 - t)})`;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Throwable projectiles (including angled smoking 🚀 missile!)
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      if (pr.phase === 'fly') {
        pr.prevX = pr.x;
        pr.prevY = pr.y;
        pr.t += dt / pr.dur;
        if (pr.t >= 1) {
          this._onProjectileHit(pr);
          if (pr.type === 'tomato' || pr.type === 'pillow' || pr.type === 'missile') {
            this.projectiles.splice(i, 1);
            continue;
          }
          pr.phase = 'bounce';
          pr.x = pr.tx;
          pr.y = pr.ty;
          pr.vx = 180 + Math.random() * 110;
          pr.vy = -210;
        } else {
          const arcH = pr.type === 'missile' ? 160 : 120;
          pr.x = lerp(pr.sx, pr.tx, pr.t);
          pr.y = lerp(pr.sy, pr.ty, pr.t) - Math.sin(pr.t * Math.PI) * arcH;
          if (pr.type === 'missile') {
            // Orient rocket emoji nose along flight vector (+Math.PI/4 because 🚀 points top-right)
            pr.rot = Math.atan2(pr.y - pr.prevY, pr.x - pr.prevX) + Math.PI * 0.25;
            // Billowing smoke trail + orange exhaust sparks
            this.smokePuffs.push({
              x: pr.x,
              y: pr.y,
              vx: (Math.random() - 0.5) * 24,
              vy: (Math.random() - 0.5) * 24,
              r: 9 + Math.random() * 7,
              vr: 22,
              color: '235, 232, 228',
              alpha: 0.75,
              age: 0,
              life: 0.55 + Math.random() * 0.25,
            });
            this.particles.push({
              x: pr.x,
              y: pr.y,
              vx: (Math.random() - 0.5) * 90,
              vy: (Math.random() - 0.5) * 90,
              size: 4 + Math.random() * 4,
              color: Math.random() > 0.4 ? '#ffba08' : '#f48c06',
              age: 0,
              life: 0.18 + Math.random() * 0.1,
            });
          } else {
            pr.rot += pr.spin * dt;
          }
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

    // Sparks / splash / fireball particles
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
      const sc = 0.75 + Math.sin(t * Math.PI) * 0.55;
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
      ctx.fillStyle = c.word.includes('KABOOM') ? '#ffcf5c' : '#ffe59c';
      ctx.fillText(c.word, 0, 0);
      ctx.restore();
    }

    // White-amber flashbang bloom on missile detonation
    if (this.blastFlash > 0.01) {
      ctx.save();
      ctx.fillStyle = `rgba(255, 224, 162, ${this.blastFlash * 0.65})`;
      ctx.fillRect(-40, -40, this.width + 80, this.height + 80);
      ctx.restore();
    }

    ctx.restore();
  }
}
