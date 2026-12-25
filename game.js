// "Ahmet'i Döv" — 2.5D Soft-Mesh Interactive Mini-Game Engine
// Lazy-loaded when clicking the discreet 4th button next to ♪.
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

const SPRITE_NAMES = [
  'idle',
  'blink',
  'hit-left',
  'hit-right',
  'surprised',
  'wet',
  'dizzy',
  'happy',
];

const QUOTES = {
  slap: [
    'Ayy tamam hak ettim!',
    'Yavaş vur be canım 😭',
    'Yine ne yaptım ya?!',
    'Tamam suçluyum sustum!',
    'Aferin stres attın mı?',
  ],
  combo: [
    'DUR Bİ NEFES ALAYIM!!',
    'Yeter pes ediyorum 😂',
    'İMDAT MELİKE ÇILDIRDI!',
  ],
  water: [
    'SU BUZ GİBİ YA!!',
    'Saçım bozuldu ya 💦',
    'Tamam uyanık kaldım!',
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
    'Sana kıyamam zaten!',
  ],
  ko: [
    'Tamam pes ettim, affet beni 🥺',
    'Yıldızlar dönüyooor...',
  ],
};

const COMIC_WORDS = ['ŞAP!', 'PAT!', 'TOKAT!', 'BAM!', 'POW!'];

const ITEM_META = {
  slipper: { emoji: '🩴', damage: 14, size: 52, spin: 12 },
  pillow: { emoji: '🛏️', damage: 6, size: 60, spin: 5 },
  tomato: { emoji: '🍅', damage: 10, size: 46, spin: 10 },
  plush: { emoji: '🧸', damage: -6, size: 52, spin: 4 },
};

const GRID_X = 8;
const GRID_Y = 10;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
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
    this.waterBtn = overlayEl.querySelector('#game-water-btn');
    this.throwBtn = overlayEl.querySelector('#game-throw-btn');
    this.throwEmojiEl = overlayEl.querySelector('#game-throw-emoji');
    this.healBtn = overlayEl.querySelector('#game-heal-btn');
    this.toolBtns = Array.from(overlayEl.querySelectorAll('[data-tool]'));
    this.trayItems = Array.from(overlayEl.querySelectorAll('[data-item]'));

    this.sprites = {};
    this.spritesReady = false;
    this.imgAspect = 0.92;

    this.running = false;
    this.rafId = null;
    this.lastTs = 0;
    this.time = 0;
    this.hitstop = 0;

    // Gameplay state
    this.activeTool = 'slap';
    this.selectedItem = 'slipper';
    this.hp = 100;
    this.combo = 0;
    this.comboTimer = 0;
    this.ko = false;
    this.wetLevel = 0;
    this.expr = 'idle';
    this.exprTimer = 0;
    this.blinkTimer = 3.2;
    this.isBlinking = false;
    this.speechTimer = 0;
    this.lastSpeechAt = 0;

    // Layout
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cx = this.width * 0.5;
    this.cy = this.height * 0.56;
    this.drawW = 320;
    this.drawH = 350;

    // Whole-body recoil & shake springs
    this.recoilX = 0;
    this.recoilY = 0;
    this.recoilVx = 0;
    this.recoilVy = 0;
    this.recoilRot = 0;
    this.recoilVrot = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.shakeMag = 0;

    // Soft-mesh vertex offsets (dx, dy, vx, vy) in normalized image space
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

    // Pinch state
    this.pinch = null;

    // Visual effects & decals (in normalized sprite coords)
    this.blushMarks = [];
    this.tomatoMarks = [];
    this.kissMarks = [];
    this.bandaid = false;
    this.waterDrops = [];
    this.waterStreams = [];
    this.projectiles = [];
    this.particles = [];
    this.comicPops = [];
    this.hearts = [];
    this.feathers = [];

    this._bindEvents();
    this._resize();
  }

  _playVoiceSlot(key) {
    const list = VOICE_CLIPS[key];
    if (!list || list.length === 0) return;
    try {
      const a = new Audio(pickRandom(list));
      a.volume = 0.9;
      a.play().catch(() => {});
    } catch {
      // ignore
    }
  }

  async _loadSprites() {
    if (this.spritesReady) return;
    this.loadingEl.hidden = false;

    const loadOne = (name) =>
      new Promise((resolve) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          this.sprites[name] = img;
          resolve(true);
        };
        img.onerror = () => resolve(false);
        img.src = `./assets/ahmet/${name}.webp?v=11`;
      });

    await Promise.all(SPRITE_NAMES.map(loadOne));

    const idle = this.sprites.idle;
    if (idle && idle.naturalHeight > 0) {
      this.imgAspect = idle.naturalWidth / idle.naturalHeight;
    }
    this.spritesReady = true;
    this.loadingEl.hidden = true;
    this._resize();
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
      this._say('Hadi bakalım, yavaş vur 😅', true);
    }
  }

  close() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.overlay.classList.remove('is-open');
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
          this.pinch = { startX: x, startY: y, curX: x, curY: y, u: clamp(uv.u, 0, 1), v: clamp(uv.v, 0, 1) };
          this._setExpr('happy', 1.2);
          this._say(pickRandom(QUOTES.pinch));
          this._playVoiceSlot('pinch');
        }
        return;
      }
      this._doSlap(x, y);
    };

    this._onPointerMove = (e) => {
      if (!this.pinch) return;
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
    };

    this._onPointerUp = () => {
      if (this.pinch) {
        this.pinch = null;
        this.recoilVx += (Math.random() - 0.5) * 90;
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

  _setExpr(name, duration = 0.55) {
    if (this.ko && name !== 'happy') {
      this.expr = 'dizzy';
      this.exprTimer = 999;
      return;
    }
    this.expr = this.sprites[name] ? name : 'idle';
    this.exprTimer = duration;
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
    this.speechTimer = 2.1;
  }

  _applyDamage(amount) {
    this.hp = clamp(this.hp - amount, 0, 100);
    if (this.hp <= 0 && !this.ko) {
      this.ko = true;
      this.expr = 'dizzy';
      this.exprTimer = 999;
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

  _doSlap(x, y) {
    const fromRight = x >= this.cx;
    const uv = this._screenToUV(x, y);
    const dmg = this.combo >= 10 ? 9 : 6;

    this.combo = this.comboTimer > 0 ? this.combo + 1 : 1;
    this.comboTimer = 1.35;

    this.hitstop = 0.032;
    this.shakeMag = Math.min(18, 7 + this.combo * 0.7);
    this.recoilVx += fromRight ? -380 : 380;
    this.recoilVy -= 90;
    this.recoilVrot += fromRight ? -3.4 : 3.4;
    this.squashX = 1.1;
    this.squashY = 0.91;

    this._indentMesh(
      clamp(uv.u, 0.15, 0.85),
      clamp(uv.v, 0.15, 0.75),
      fromRight ? -1 : 1,
      0.2,
      0.11
    );

    if (!this.ko) {
      this._setExpr(fromRight ? 'hit-left' : 'hit-right', 0.48);
    }

    if (uv.u >= 0.22 && uv.u <= 0.78 && uv.v >= 0.2 && uv.v <= 0.72) {
      this.blushMarks.push({ u: uv.u, v: uv.v, age: 0, life: 4.5 });
      if (this.blushMarks.length > 5) this.blushMarks.shift();
    }

    this.comicPops.push({
      x: clamp(x, 68, this.width - 68),
      y: clamp(y - 16, 84, this.height - 100),
      word: pickRandom(COMIC_WORDS),
      rot: (Math.random() - 0.5) * 0.42,
      age: 0,
      life: 0.46,
    });

    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 120 + Math.random() * 210;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 3 + Math.random() * 5,
        color: i % 2 === 0 ? '#ffe6a7' : '#ff9eb5',
        age: 0,
        life: 0.35 + Math.random() * 0.25,
      });
    }

    if (this.combo >= 6 && this.combo % 4 === 0) {
      this._say(pickRandom(QUOTES.combo), true);
    } else {
      this._say(pickRandom(QUOTES.slap));
    }

    this._playVoiceSlot('slap');
    this._applyDamage(dmg);
  }

  launchWater() {
    this._setExpr('surprised', 0.35);
    this.waterStreams.push({
      sx: 52,
      sy: this.height - 90,
      tx: this.cx + (Math.random() - 0.5) * this.drawW * 0.3,
      ty: this.cy - this.drawH * 0.08,
      t: 0,
      dur: 0.32,
    });
    this._playVoiceSlot('water');
  }

  _onWaterHit(tx, ty) {
    this.wetLevel = 1.0;
    this.tomatoMarks = []; // Su domates lekesini temizler!
    this.shakeMag = Math.max(this.shakeMag, 9);
    this.recoilVy += 120;
    this.squashX = 1.06;
    this.squashY = 0.94;
    if (!this.ko) {
      this._setExpr('wet', 2.4);
    }
    this._say(pickRandom(QUOTES.water), true);
    this._applyDamage(4);

    // Big splash burst + trickling glossy water droplets
    for (let i = 0; i < 30; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 260;
      this.particles.push({
        x: tx,
        y: ty,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 60,
        size: 3.5 + Math.random() * 6,
        color: i % 2 === 0 ? 'rgba(182, 232, 255, 0.9)' : 'rgba(255, 255, 255, 0.85)',
        age: 0,
        life: 0.5 + Math.random() * 0.4,
      });
    }

    for (let i = 0; i < 24; i++) {
      this.waterDrops.push({
        u: 0.22 + Math.random() * 0.56,
        v: 0.14 + Math.random() * 0.58,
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
      this._setExpr('surprised', 0.35);
    }
    this.projectiles.push({
      type,
      emoji: meta.emoji,
      size: meta.size,
      damage: meta.damage,
      spin: meta.spin,
      sx: this.width - 54,
      sy: this.height * 0.56,
      tx: this.cx + (Math.random() - 0.5) * this.drawW * 0.28,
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
      this._setExpr('happy', 1.4);
      this._applyDamage(pr.damage); // negative = +6 HP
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
    this.recoilVx -= 320;
    this.recoilVrot -= 2.8;
    this.squashX = 1.09;
    this.squashY = 0.91;
    this._indentMesh(clamp(uv.u, 0.2, 0.8), clamp(uv.v, 0.2, 0.75), -0.9, 0.2, 0.1);

    if (!this.ko) {
      this._setExpr('hit-left', 0.58);
    }

    if (pr.type === 'pillow') {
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
      this.tomatoMarks.push({
        u: clamp(uv.u, 0.25, 0.75),
        v: clamp(uv.v, 0.22, 0.66),
        r: 0.08 + Math.random() * 0.04,
        drip: 0,
      });
      if (this.tomatoMarks.length > 4) this.tomatoMarks.shift();
    } else {
      this.comicPops.push({
        x: pr.tx,
        y: pr.ty - 20,
        word: 'ŞLAPP!',
        rot: -0.18,
        age: 0,
        life: 0.52,
      });
    }

    this._say(pickRandom(QUOTES[pr.type]), true);
    this._applyDamage(pr.damage);
  }

  heal(fullRevive = false) {
    this.hp = fullRevive ? 100 : clamp(this.hp + 35, 0, 100);
    this.ko = false;
    this.koBanner.hidden = true;
    this.combo = 0;
    this.comboTimer = 0;
    this.tomatoMarks = [];
    this.waterDrops = [];
    this.blushMarks = [];
    this.wetLevel = 0;
    this.bandaid = true;

    this.kissMarks.push({
      u: 0.36 + Math.random() * 0.28,
      v: 0.48 + Math.random() * 0.14,
      age: 0,
      life: 4.5,
    });

    this._setExpr('happy', 1.8);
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

  _drawMeshSprite(ctx, img) {
    const baseLeft = this.cx + this.recoilX - this.drawW * 0.5;
    const baseTop = this.cy + this.recoilY - this.drawH * 0.5;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;

    ctx.save();
    ctx.translate(this.cx + this.recoilX, this.cy + this.recoilY);
    ctx.rotate(this.recoilRot);
    ctx.scale(this.squashX, this.squashY);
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

    // Timers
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

    if (!this.ko) {
      if (this.exprTimer > 0) {
        this.exprTimer -= dt;
        if (this.exprTimer <= 0) {
          this.expr = this.wetLevel > 0.25 ? 'wet' : 'idle';
        }
      }
      if (this.expr === 'idle' && this.sprites.blink) {
        this.blinkTimer -= dt;
        if (this.blinkTimer <= 0) {
          this.isBlinking = !this.isBlinking;
          this.blinkTimer = this.isBlinking ? 0.14 : 2.8 + Math.random() * 2.6;
        }
      } else {
        this.isBlinking = false;
      }
    }
    this.wetLevel = Math.max(0, this.wetLevel - dt * 0.08);

    // Whole-body recoil springs
    this.recoilVx += (-95 * this.recoilX - 11 * this.recoilVx) * dt;
    this.recoilVy += (-95 * this.recoilY - 11 * this.recoilVy) * dt;
    this.recoilX += this.recoilVx * dt;
    this.recoilY += this.recoilVy * dt;
    this.recoilVrot += (-82 * this.recoilRot - 10 * this.recoilVrot) * dt;
    this.recoilRot += this.recoilVrot * dt;
    this.squashX = lerp(this.squashX, 1, 1 - Math.exp(-12 * dt));
    this.squashY = lerp(this.squashY, 1, 1 - Math.exp(-12 * dt));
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
      vt.vx += (-120 * (vt.dx - tx) - 11 * vt.vx) * dt;
      vt.vy += (-120 * (vt.dy - ty) - 11 * vt.vy) * dt;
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

    // Draw soft pedestal glow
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

    // Active portrait expression
    const exprKey = this.isBlinking ? 'blink' : this.expr;
    const img = this.sprites[exprKey] || this.sprites.idle;
    if (img) {
      this._drawMeshSprite(ctx, img);
    }

    // Blush slap marks
    for (let i = this.blushMarks.length - 1; i >= 0; i--) {
      const m = this.blushMarks[i];
      m.age += dt;
      if (m.age >= m.life) {
        this.blushMarks.splice(i, 1);
        continue;
      }
      const pt = this._uvToScreen(m.u, m.v);
      const a = (1 - m.age / m.life) * 0.42;
      const g = ctx.createRadialGradient(pt.x, pt.y, 4, pt.x, pt.y, 34);
      g.addColorStop(0, `rgba(232, 68, 92, ${a})`);
      g.addColorStop(1, 'rgba(232, 68, 92, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 34, 0, Math.PI * 2);
      ctx.fill();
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

    // Cute cross-bandaid after healing
    if (this.bandaid && img) {
      const pt = this._uvToScreen(0.38, 0.55);
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(-0.22);
      ctx.fillStyle = '#f6dcc4';
      ctx.strokeStyle = 'rgba(186, 146, 114, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-18, -7, 36, 14, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e8c4a6';
      ctx.fillRect(-6, -5, 12, 10);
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
    if (this.ko && img) {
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

    // Water stream flight
    for (let i = this.waterStreams.length - 1; i >= 0; i--) {
      const ws = this.waterStreams[i];
      ws.t += dt / ws.dur;
      if (ws.t >= 1) {
        this._onWaterHit(ws.tx, ws.ty);
        this.waterStreams.splice(i, 1);
        continue;
      }
      const x = lerp(ws.sx, ws.tx, ws.t);
      const arc = Math.sin(ws.t * Math.PI) * 140;
      const y = lerp(ws.sy, ws.ty, ws.t) - arc;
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

    // Throwable projectiles (parabolic flight + bounce!)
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
      ctx.font = '800 28px "Plus Jakarta Sans", sans-serif';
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
