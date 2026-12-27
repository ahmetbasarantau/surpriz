// "Ahmet'i Döv" V5 — Pure Colab AI-Inpainted Injuries (dmg1/dmg2/soot), Tooth Knockout,
// Elastic Cheek-Pinch, Warm Closed-Mouth Relief & Slumped Eyes-Closed KO.
// Lazy-loaded when clicking the discreet monochrome outline icon next to ♪.
// Voice recording slots are intentionally left empty so the user can drop in
// their own short clips later (no synthetic game SFX per request).

const VOICE_VER = 'v=51';
const vUrl = (file) => `./assets/ahmet/voices/${file}?${VOICE_VER}`;

// Paket 4 (Deneysel): Beğenilmezse false yapıp tek satırda kapatılabilir.
const ENABLE_FOLEY_SFX = true;

// Paket 1: Açıklamasız, yalnızca adlı gizli başarımlar
const ACHIEVEMENTS = [
  { id: 'dentist', emoji: '🦷', title: 'Dentist Civanım' },
  { id: 'slipper37', emoji: '🩴', title: '37 Numara' },
  { id: 'tickle', emoji: '🤭', title: 'Gıdık Ustası' },
  { id: 'washSoot', emoji: '🚀', title: 'Füze Yetmez' },
  { id: 'combo10', emoji: '🔥', title: 'Kombo Kraliçesi' },
  { id: 'forgive', emoji: '💕', title: 'Kıyamadım' },
];

// Paket 3: Fotogerçekçi sürükle-bırak yüz & omuz takibli aksesuarlar
const ACCESSORY_META = {
  bow:     { src: './assets/ahmet/acc-bow.webp?v=29',     sizeMul: 1.05, defAnchor: 'head', defLx: 0.56,  defLy: -1.16, defRot: 0.18 },
  glasses: { src: './assets/ahmet/acc-glasses.webp?v=30', sizeMul: 2.08, defAnchor: 'head', defLx: 0.0,   defLy: 0.09,  defRot: 0.0 },
  crown:   { src: './assets/ahmet/acc-crown.webp?v=29',   sizeMul: 1.28, defAnchor: 'head', defLx: 0.0,   defLy: -1.36, defRot: 0.0 },
  flower:  { src: './assets/ahmet/acc-flower.webp?v=29',  sizeMul: 0.96, defAnchor: 'head', defLx: -0.78, defLy: -0.45, defRot: -0.18 },
};
const MAX_ACCESSORIES = 6;

export const VOICE_CLIPS = {
  open: [vUrl('idle_03.mp3')],
  hii: [vUrl('hii_01.mp3')],
  slap: [1, 2, 3, 4, 5, 6].map((i) => vUrl(`slap_0${i}.mp3`)),
  hair: [1, 2, 3, 4, 5].map((i) => vUrl(`hair_0${i}.mp3`)).concat(vUrl('pinchshake_01.mp3')),
  water: [1, 2, 3, 4].map((i) => vUrl(`water_0${i}.mp3`)),
  throw: [1, 2, 3].map((i) => vUrl(`slipper_0${i}.mp3`)),
  pinch: [1, 2, 3, 4].map((i) => vUrl(`pinch_0${i}.mp3`)),
  heal: [1, 2, 3, 4, 5].map((i) => vUrl(`heal_0${i}.mp3`)),
  ko: [1, 2, 3].map((i) => vUrl(`ko_0${i}.mp3`)),
  missile: [1, 2, 3].map((i) => vUrl(`missile_0${i}.mp3`)),
};

const CORE_FRAMES = [
  'idle', 'blink-half', 'blink',
  'slap-left-1', 'slap-left-2', 'slap-left-3', 'slap-left-4',
  'slap-right-1', 'slap-right-2', 'slap-right-3', 'slap-right-4',
  'relief-1', 'relief-2', 'pinch-left', 'pinch-right', 'ko-1', 'ko-2',
  'look-left', 'look-right', 'hurt-1',
];

const EXTRA_FRAMES = [
  'smirk', 'nervous',
  'hook-left-1', 'hook-left-2', 'hook-left-3', 'hook-left-4',
  'hook-right-1', 'hook-right-2', 'hook-right-3', 'hook-right-4',
  'jab-nose-1', 'jab-nose-2', 'jab-nose-3', 'jab-nose-4',
  'uppercut-1', 'uppercut-2', 'uppercut-3', 'uppercut-4',
  'hurt-2', 'beg-1', 'beg-2', 'annoyed-1', 'annoyed-2',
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
  relief: [
    { frame: 'relief-1', hold: 180, fade: 95 },
    { frame: 'relief-2', hold: 880, fade: 150 },
    { frame: 'relief-1', hold: 260, fade: 130 },
    { frame: 'idle', hold: 0, fade: 210 },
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
  hiiLeft: [
    { frame: 'look-left', hold: 100, fade: 145 },
    { frame: 'look-left', hold: 380, fade: 0, onEnter: 'hii' },
    { frame: 'idle', hold: 0, fade: 175 },
  ],
  hiiRight: [
    { frame: 'look-right', hold: 100, fade: 145 },
    { frame: 'look-right', hold: 380, fade: 0, onEnter: 'hii' },
    { frame: 'idle', hold: 0, fade: 175 },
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
  dizzy: [
    { frame: 'dizzy-1', hold: 260, fade: 90 },
    { frame: 'dizzy-2', hold: 340, fade: 110 },
    { frame: 'dizzy-3', hold: 360, fade: 110 },
    { frame: 'dizzy-2', hold: 260, fade: 110 },
    { frame: 'idle', hold: 0, fade: 190 },
  ],
};

const KO_LOOP = [
  { frame: 'ko-1', hold: 1150, fade: 520 },
  { frame: 'ko-2', hold: 1150, fade: 520 },
];

const OPENING_QUOTE = { text: 'Sen bana 10 kere vur ben sana 1 kere vurim', audio: vUrl('idle_03.mp3') };
const HII_QUOTE = { text: 'Hıı?', audio: vUrl('hii_01.mp3') };

const QUOTES = {
  slap: [
    { text: 'Dur len yavaş', audio: vUrl('slap_01.mp3') },
    { text: 'Naptım yaaa', audio: vUrl('slap_02.mp3') },
    { text: 'Daha sert vuramıyon mu len', audio: vUrl('slap_03.mp3') },
    { text: 'Böyle ölmem füze at füze', audio: vUrl('slap_04.mp3') },
    { text: 'Senin pamuk ellerin acıtmaz ki', audio: vUrl('slap_05.mp3') },
    { text: 'Karıma vurdular karnım aarıyo böğrüme vurdular böğrüm ağrıyo', audio: vUrl('slap_06.mp3') },
  ],
  nose: [
    { text: 'Al kırdın kırdıııın', audio: vUrl('nose_01.mp3') },
    { text: 'Ya ben burnunu öpüyom sen burnumu kırıyon', audio: vUrl('nose_02.mp3') },
    { text: 'Kanıyo kanıyoo sarsana', audio: vUrl('nose_03.mp3') },
  ],
  eye: [
    { text: 'Miyop +5 oldum', audio: vUrl('eye_01.mp3') },
    { text: 'İstersen oy gözlerimi, seni göremeyeceğime yanarım', audio: vUrl('eye_02.mp3') },
    { text: 'Gözlüğümü de değiştirecez dimi', audio: vUrl('eye_03.mp3') },
  ],
  chin: [
    { text: 'Kırdın kemiciklerimi', audio: vUrl('chin_01.mp3') },
    { text: 'Çeğeme vu ma kouşamam', audio: vUrl('chin_02.mp3') },
    { text: 'Acımadı kiii acımadı kiii', audio: vUrl('chin_03.mp3') },
  ],
  beg: [
    { text: 'Osursan ölcem yapma canım azzz', audio: vUrl('beg_01.mp3') },
    { text: 'Kollarında ölüyorum ya o bana yeter', audio: vUrl('beg_02.mp3') },
    { text: 'Ah şu ekrandan çıksam da her yumruğa bi öpücük kondursam', audio: vUrl('beg_03.mp3') },
  ],
  combo: [
    { text: 'Yavaş gaç tane vuruyonn', audio: vUrl('combo_01.mp3') },
    { text: 'Ahmoşcana vurma', audio: vUrl('combo_02.mp3') },
    { text: 'Böyle adam dövmeyi nerden öğrendin meloşko minnoşko', audio: vUrl('combo_03.mp3') },
  ],
  water: [
    { text: 'Tükürdün mü lan naptın', audio: vUrl('water_01.mp3') },
    { text: 'Hadi gel duşa 😉', audio: vUrl('water_02.mp3') },
    { text: 'Beni yıka!', audio: vUrl('water_03.mp3') },
    { text: 'Islandım ayol 🥵🫠', audio: vUrl('water_04.mp3') },
  ],
  slipper: [
    { text: 'Abaovv o ne gızzz devetabanı gibi', audio: vUrl('slipper_01.mp3') },
    { text: 'Şaka şakaa 37msin', audio: vUrl('slipper_02.mp3') },
    { text: 'Tıq Tıq hanım hara vurusan bele', audio: vUrl('slipper_03.mp3') },
  ],
  pillow: [
    { text: 'Elin kadar yumuşak değil 🥰', audio: vUrl('pillow_01.mp3') },
    { text: 'Acımadı kiii', audio: vUrl('pillow_02.mp3') },
    { text: 'Bi gelim göstercem ben sana yastık savaşını', audio: vUrl('pillow_03.mp3') },
  ],
  tomato: [
    { text: 'Salçalandıım da duuruldum', audio: vUrl('tomato_01.mp3') },
    { text: 'Eee sen yıkıcaksan att', audio: vUrl('tomato_02.mp3') },
  ],
  plush: [
    { text: 'Kıyamadın mı hanımm', audio: vUrl('plush_01.mp3') },
  ],
  missile: [
    { text: 'Oha ciddi deildim lan', audio: vUrl('missile_01.mp3') },
    { text: 'öhöhöhöööö', audio: vUrl('missile_02.mp3') },
    { text: 'Essssaaaleeeetü vessselaaamu aleykkk', audio: vUrl('missile_03.mp3') },
  ],
  pinch: [
    { text: 'Hanimiş de hanimişşş', audio: vUrl('pinch_01.mp3') },
    { text: 'Meloşunun tatlışı', audio: vUrl('pinch_02.mp3') },
    { text: 'Ay dur gıdıklanıyomm', audio: vUrl('pinch_03.mp3') },
    { text: 'Cimcirmeseneee', audio: vUrl('pinch_04.mp3') },
  ],
  heal: [
    { text: 'Öptün geçtiii', audio: vUrl('heal_01.mp3') },
    { text: 'Oh oh suyundan da', audio: vUrl('heal_02.mp3') },
    { text: 'Öp öp öp dooyaamaadımmm', audio: vUrl('heal_03.mp3') },
    { text: 'Aşk şarabı bu içen ölmez', audio: vUrl('heal_04.mp3') },
    { text: 'Du bende öpimm', audio: vUrl('heal_05.mp3') },
  ],
  ko: [
    { text: 'Senin elinden ya gıkım çıkmaz', audio: vUrl('ko_01.mp3') },
    { text: 'Aşk yolunda öldü yazsınlar', audio: vUrl('ko_02.mp3') },
    { text: 'Beni köyümün yağmurlarında yıkasınlar, yıkasınlar', audio: vUrl('ko_03.mp3') },
  ],
  tooth: [
    { text: 'Dentist yok mu dentiiissttt lülülüüüü', audio: vUrl('tooth_01.mp3') },
    { text: 'İmplantı sen mi takçannnnnn', audio: vUrl('tooth_02.mp3') },
    { text: 'At çantana labda kullanırsın', audio: vUrl('tooth_03.mp3') },
    { text: 'Molar premolar nerde bal dudaklarr', audio: vUrl('tooth_04.mp3') },
  ],
  toothFixed: [
    { text: 'Oha böyle oluyo muydu', audio: vUrl('toothfix_01.mp3') },
    { text: 'Elin de hafifmiş dentist civanım', audio: vUrl('toothfix_02.mp3') },
    { text: 'Eline sağlık ustam', audio: vUrl('toothfix_03.mp3') },
    { text: 'Oturmadı bidaa tak', audio: vUrl('toothfix_04.mp3'), rejectTooth: true },
    { text: 'Çok iyi oldu ya hepsini baştan taksana', audio: vUrl('toothfix_05.mp3') },
    { text: 'Az bali sür de düşmesin', audio: vUrl('toothfix_06.mp3') },
  ],
  hair: [
    { text: 'İiizmirin dağlarında çiçekler açaaar', audio: vUrl('hair_01.mp3') },
    { text: 'Aaaa kel kaldımm', audio: vUrl('hair_02.mp3') },
    { text: 'Dur kaza yapcaz duurr', audio: vUrl('hair_03.mp3') },
    { text: 'Disko disko partizanii', audio: vUrl('hair_04.mp3') },
    { text: 'Ahmuut oldu kel mahmuut', audio: vUrl('hair_05.mp3') },
    { text: 'Koparcan koparcaann', audio: vUrl('pinchshake_01.mp3') },
  ],
  pinchShake: [
    { text: 'Koparcan koparcaann', audio: vUrl('pinchshake_01.mp3') },
    { text: 'Seviyorummm seni delicesineee', audio: vUrl('pinchshake_02.mp3') },
    { text: 'Bebekin miyimmm', audio: vUrl('pinchshake_03.mp3') },
    { text: 'Çok özledim çokkk', audio: vUrl('pinchshake_04.mp3') },
  ],
  idleTaunt: [
    { text: 'Melodikaaa', audio: vUrl('idle_01.mp3') },
    { text: 'Vursana vursana yemiyo mu he', audio: vUrl('idle_02.mp3') },
    { text: 'Sen bana 10 kere vur ben sana 1 kere vurim', audio: vUrl('idle_03.mp3') },
  ],
  chestPinch: [
    { text: 'Mihrim yok ki hatun 🤭', audio: vUrl('chest_01.mp3') },
    { text: 'Huylandım ayol', audio: vUrl('chest_02.mp3') },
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

const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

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
  constructor({ overlayEl, onClose, onToggleMusic, onVoiceDuck, getAudioContext }) {
    this.overlay = overlayEl;
    this.onClose = onClose || (() => {});
    this.onToggleMusic = onToggleMusic || (() => {});
    this.onVoiceDuck = onVoiceDuck || (() => {});
    this.getAudioContext = getAudioContext || (() => null);

    // Web Audio zero-cutoff voice engine
    this.voiceCtx = null;
    this.voiceCache = new Map();
    this.voiceLoading = new Map();
    this.activeVoice = null;
    this.voicePending = false;
    this.lastVoiceEndedAt = 0;
    this.voiceDuckTimer = null;
    this.voiceSeq = 0;
    this.fallbackAudio = null;
    this.lastPoolChoice = new WeakMap();
    this.slipperPhase = 0; // 0: abaov, 1: 37msin (mandatory after abaov), 2: tiq tiq
    this.slipperSeenAll = false;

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
    this.hiiBtn = overlayEl.querySelector('#game-hii-btn');
    this.hiiToggle = Math.random() > 0.5;
    this.dressBtn = overlayEl.querySelector('#game-dress-btn');
    this.dressEmojiEl = overlayEl.querySelector('#game-dress-emoji');
    this.dressTray = overlayEl.querySelector('#game-dress-tray');
    this.dressItems = Array.from(overlayEl.querySelectorAll('[data-acc]'));
    this.dressClearBtn = overlayEl.querySelector('#game-dress-clear');
    this.achBtn = overlayEl.querySelector('#game-ach-btn');
    this.achCountEl = overlayEl.querySelector('#game-ach-count');
    this.snapBtn = overlayEl.querySelector('#game-snap-btn');
    this.toastEl = overlayEl.querySelector('#game-toast');
    this.toothHintEl = overlayEl.querySelector('#game-tooth-hint');
    this.achModal = overlayEl.querySelector('#game-ach-modal');
    this.achProgressEl = overlayEl.querySelector('#game-ach-progress');
    this.achListEl = overlayEl.querySelector('#game-ach-list');
    this.achStatsEl = overlayEl.querySelector('#game-ach-stats');
    this.achCloseBtn = overlayEl.querySelector('#game-ach-close');
    this.certModal = overlayEl.querySelector('#game-cert-modal');
    this.certStatsEl = overlayEl.querySelector('#game-cert-stats');
    this.certSnapBtn = overlayEl.querySelector('#game-cert-snap');
    this.certCloseBtn = overlayEl.querySelector('#game-cert-close');
    this.snapModal = overlayEl.querySelector('#game-snap-modal');
    this.snapImg = overlayEl.querySelector('#game-snap-img');
    this.snapSaveBtn = overlayEl.querySelector('#game-snap-save');
    this.snapCloseBtn = overlayEl.querySelector('#game-snap-close');

    // Paket 1–5 state
    this.stats = { slaps: 0, kisses: 0, teethBroken: 0, throws: 0 };
    this.unlocked = new Set();
    this.toastQueue = [];
    this.toastTimer = null;
    this.certShown = false;
    this.accImgs = {};
    this.placedAccessories = [];
    this.dragAcc = null;
    this.flyingAccessories = [];
    this.dizzyEffectTimer = 0;
    this.lastShakeAt = 0;
    this.lastAcc = null;
    this.toothHintShown = false;
    this.toothHintTimer = null;
    this.lastSnapBlob = null;
    this.lastSnapUrl = null;
    this.noiseBuf = null;

    // V6 Gırtlak-Level Separate Head Rig (9x7 = 63 poses) + 7-Point Recursive RealVisXL+Refiner Hair Pulls (21 WebPs)
    this.hairGrab = null;
    this.neckActive = false;
    this.headReady = false;
    this.headPivot = { u: 0.4954, v: 0.695 };
    this.hairPoints = [
      { id: 'p0', anchor: [0.33, 0.27], dir: [-0.94, -0.34] },
      { id: 'p1', anchor: [0.37, 0.20], dir: [-0.78, -0.62] },
      { id: 'p2', anchor: [0.44, 0.16], dir: [-0.42, -0.91] },
      { id: 'p3', anchor: [0.52, 0.14], dir: [0.04, -1.0] },
      { id: 'p4', anchor: [0.60, 0.16], dir: [0.48, -0.88] },
      { id: 'p5', anchor: [0.66, 0.22], dir: [0.80, -0.60] },
      { id: 'p6', anchor: [0.69, 0.29], dir: [0.94, -0.34] },
    ];
    this.activeHairPt = 3;
    this.hairPullAmt = 0;   // 0..1 smooth springy blend across 0 -> s1 -> s2 -> s3
    this.hairPullAmtV = 0;
    this.hairPullTargetAmt = 0;
    this.hairFlinch = 0;    // 0..1 subtle facial wince/irkilme blend (hurt-1 eyes/brows/mouth)
    this.flinchEmoteTimer = 0;
    this.flinchEmoteSide = 1;
    this.hairPullImgs = {}; // { p0_s1..p6_s3: Image }
    this.neckX = 0;         // -1 (left) .. +1 (right) for 9x7 LivePortrait grid
    this.neckY = 0;         // -1 (up)   .. +1 (down)  for 9x7 LivePortrait grid
    this.neckVx = 0;
    this.neckVy = 0;
    this.neckTargetX = 0;
    this.neckTargetY = 0;
    this.neckAngle = 0;     // smooth continuous gırtlak rotation (radians)
    this.neckAngleV = 0;
    this.neckTargetAngle = 0;
    this.headOffX = 0;      // gentle springy head-object offset (drawW units)
    this.headOffY = 0;      // gentle springy head-object offset (drawH units)
    this.headOffVx = 0;
    this.headOffVy = 0;
    this.headTargetOffX = 0;
    this.headTargetOffY = 0;
    this.hairAnchorU = 0.52;
    this.hairAnchorV = 0.14;
    this.fallingHairs = [];
    this.neckCurR = 3;
    this.neckCurC = 4;
    this.torsoBase = null;
    this.headClean = {};
    this.headDmg1 = {};
    this.headDmg2 = {};
    this.headSoot = {};

    // Offscreen compositors for temporal cross-fade & per-zone photographic AI layer masking
    this.portraitCanvas = document.createElement('canvas');
    this.portraitCanvas.width = 512;
    this.portraitCanvas.height = 510;
    this.pCtx = this.portraitCanvas.getContext('2d');

    this.layerCanvas = document.createElement('canvas');
    this.layerCanvas.width = 512;
    this.layerCanvas.height = 510;
    this.lCtx = this.layerCanvas.getContext('2d');

    // Sprite layers: clean + AI-inpainted dmg1, dmg2, soot + photorealistic FX decals
    this.sprites = {};
    this.dmg1 = {};
    this.dmg2 = {};
    this.soot = {};
    this.fxTomato = null;
    this.fxBandAid = null;
    this.fxKiss = null;
    this.fxPillow = null;
    this.fxWaterSplash = null;
    this.fxFeather = null;
    this.kissSlotIdx = 0;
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
    this.mouthHits = 0;
    this.teethLost = 0;
    this.toothBroken = false;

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
    this.idleTauntTimer = 6.2;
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
    this.waterSplashes = [];
    this.waterBurstAnims = [];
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
    this.flyingTeeth = [];
    this.dragTooth = null;

    this.speechTimer = 0;
    this.lastSpeechAt = 0;

    this._bindEvents();
  }

  _getVoiceCtx() {
    const shared = this.getAudioContext();
    if (shared) {
      if (shared.state === 'suspended') {
        shared.resume().catch(() => {});
      }
      return shared;
    }
    if (!this.voiceCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        try {
          this.voiceCtx = new AC();
        } catch {
          this.voiceCtx = null;
        }
      }
    }
    if (this.voiceCtx && this.voiceCtx.state === 'suspended') {
      this.voiceCtx.resume().catch(() => {});
    }
    return this.voiceCtx;
  }

  _preloadVoice(url) {
    if (!url || this.voiceCache.has(url)) return Promise.resolve(this.voiceCache.get(url) || null);
    if (this.voiceLoading.has(url)) return this.voiceLoading.get(url);
    const p = fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then(async (ab) => {
        if (!ab) return null;
        const ctx = this._getVoiceCtx();
        if (!ctx) return null;
        const buf = await ctx.decodeAudioData(ab);
        this.voiceCache.set(url, buf);
        return buf;
      })
      .catch(() => null)
      .finally(() => {
        this.voiceLoading.delete(url);
      });
    this.voiceLoading.set(url, p);
    return p;
  }

  _preloadAllVoices() {
    const priority = [
      OPENING_QUOTE.audio,
      HII_QUOTE.audio,
      ...QUOTES.slap.map((q) => q.audio),
      QUOTES.heal[0].audio,
    ];
    priority.forEach((u) => this._preloadVoice(u));
    // Stream remaining voice clips gently in background after 1.2s
    setTimeout(() => {
      if (!this.running) return;
      for (const pool of Object.values(QUOTES)) {
        for (const item of pool) {
          this._preloadVoice(item.audio);
        }
      }
    }, 1200);
  }

  _isVoicePlaying() {
    if (this.activeVoice || this.voicePending) return true;
    if (this.fallbackAudio && !this.fallbackAudio.paused && !this.fallbackAudio.ended) {
      return true;
    }
    return false;
  }

  _stopVoice() {
    this.voiceSeq += 1;
    this.voicePending = false;
    if (this.voiceDuckTimer) {
      clearTimeout(this.voiceDuckTimer);
      this.voiceDuckTimer = null;
    }
    if (this.activeVoice) {
      try {
        this.activeVoice.onended = null;
        this.activeVoice.stop();
      } catch {
        // Ignore already stopped
      }
      this.activeVoice = null;
    }
    if (this.fallbackAudio) {
      try {
        this.fallbackAudio.pause();
        this.fallbackAudio.currentTime = 0;
      } catch {
        // Ignore
      }
    }
    this.onVoiceDuck(false);
  }

  _scheduleDuckRelease(delayMs = 220) {
    if (this.voiceDuckTimer) clearTimeout(this.voiceDuckTimer);
    this.voiceDuckTimer = setTimeout(() => {
      this.voiceDuckTimer = null;
      if (!this.activeVoice) {
        this.onVoiceDuck(false);
      }
    }, delayMs);
  }

  _playVoiceFile(url, textForTimer = '') {
    if (!url) return;
    this._stopVoice();
    const mySeq = this.voiceSeq;
    const ctx = this._getVoiceCtx();
    this.voicePending = true;

    const startBuffer = (buf) => {
      if (!this.running || mySeq !== this.voiceSeq) {
        if (mySeq === this.voiceSeq) this.voicePending = false;
        return;
      }
      this.voicePending = false;
      try {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(1.0, ctx.currentTime);
        src.connect(gain);
        gain.connect(ctx.destination);
        this.activeVoice = src;
        this.onVoiceDuck(true);
        // Keep speech bubble up at least for full clip duration + 0.4s
        if (textForTimer) {
          this.speechTimer = Math.max(this.speechTimer, buf.duration + 0.42);
        }
        src.onended = () => {
          if (this.activeVoice === src) {
            this.activeVoice = null;
            this.lastVoiceEndedAt = performance.now();
            this._scheduleDuckRelease(220);
          }
        };
        src.start(0);
      } catch {
        this._playFallbackAudio(url, mySeq);
      }
    };

    const cached = this.voiceCache.get(url);
    if (ctx && cached) {
      startBuffer(cached);
      return;
    }

    if (ctx) {
      this._preloadVoice(url).then((buf) => {
        if (mySeq !== this.voiceSeq) return;
        if (buf) {
          startBuffer(buf);
        } else if (this.running) {
          this._playFallbackAudio(url, mySeq);
        } else {
          this.voicePending = false;
        }
      });
      return;
    }

    this._playFallbackAudio(url, mySeq);
  }

  _playFallbackAudio(url, mySeq) {
    if (mySeq === this.voiceSeq) {
      this.voicePending = false;
    }
    if (!this.running || mySeq !== this.voiceSeq) return;
    try {
      if (!this.fallbackAudio) {
        this.fallbackAudio = new Audio();
      }
      const a = this.fallbackAudio;
      a.pause();
      a.src = url;
      a.volume = 1.0;
      this.onVoiceDuck(true);
      a.onended = () => {
        this.lastVoiceEndedAt = performance.now();
        this._scheduleDuckRelease(220);
      };
      a.play().catch(() => this._scheduleDuckRelease(80));
    } catch {
      this._scheduleDuckRelease(80);
    }
  }

  _pickFromPool(pool) {
    if (!Array.isArray(pool) || pool.length === 0) return null;
    if (pool === QUOTES.slipper && pool.length >= 3) {
      if (this.slipperPhase === 0) {
        this.slipperPhase = 1;
        return pool[0];
      }
      if (this.slipperPhase === 1) {
        this.slipperPhase = this.slipperSeenAll
          ? (Math.random() < 0.6 ? 2 : 0)
          : 2;
        this._unlockAchievement('slipper37');
        return pool[1];
      }
      this.slipperSeenAll = true;
      this.slipperPhase = 0;
      return pool[2];
    }
    if (pool.length === 1) return pool[0];
    const prev = this.lastPoolChoice.get(pool);
    let idx = Math.floor(Math.random() * pool.length);
    if (idx === prev) {
      idx = (idx + 1 + Math.floor(Math.random() * (pool.length - 1))) % pool.length;
    }
    this.lastPoolChoice.set(pool, idx);
    return pool[idx];
  }

  _sayEntry(entry, force = false) {
    if (!entry) return;
    const text = typeof entry === 'string' ? entry : entry.text;
    const audio = typeof entry === 'string' ? null : entry.audio;
    const shown = this._say(text, force);
    if (shown && audio) {
      this._playVoiceFile(audio, text);
    }
  }

  _sayPool(pool, force = false) {
    const entry = this._pickFromPool(pool);
    if (entry) this._sayEntry(entry, force);
  }

  _sayPoolIfQuiet(pool, gapMs = 420) {
    if (this._isVoicePlaying()) return false;
    if (performance.now() - this.lastVoiceEndedAt < gapMs) return false;
    this._sayPool(pool, true);
    return true;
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
      // Phase 1: landmarks, fx-tomato, core clean frames + priority dmg1/dmg2/soot layers
      const phase1DmgKeys = ['idle', 'slap-left-2', 'slap-right-2', 'ko-1', 'ko-2'];
      const phase1DmgSet = new Set(phase1DmgKeys);

      const lmkPromise = fetch('./assets/ahmet/landmarks.json?v=55')
        .then((r) => (r.ok ? r.json() : {}))
        .then((d) => {
          this.landmarks = d;
        })
        .catch(() => {
          this.landmarks = {};
        });

      const tomPromise = this._loadImg('./assets/ahmet/fx-tomato.webp?v=18', null, '').then((im) => {
        this.fxTomato = im;
      });
      const baPromise = this._loadImg('./assets/ahmet/fx-bandaid.webp?v=18', null, '').then((im) => {
        this.fxBandAid = im;
      });
      const kissPromise = this._loadImg('./assets/ahmet/fx-kiss.webp?v=18', null, '').then((im) => {
        this.fxKiss = im;
      });
      const pillowPromise = this._loadImg('./assets/ahmet/fx-pillow.webp?v=49', null, '').then((im) => {
        this.fxPillow = im;
      });
      const waterSplashPromise = this._loadImg('./assets/ahmet/fx-water-splash.webp?v=55', null, '').then((im) => {
        this.fxWaterSplash = im;
      });
      const featherPromise = this._loadImg('./assets/ahmet/fx-feather.webp?v=55', null, '').then((im) => {
        this.fxFeather = im;
      });

      await Promise.all([
        lmkPromise,
        tomPromise,
        baPromise,
        kissPromise,
        pillowPromise,
        waterSplashPromise,
        featherPromise,
        ...Object.entries(ACCESSORY_META).map(([k, meta]) =>
          this._loadImg(meta.src, this.accImgs, k)
        ),
        ...CORE_FRAMES.map((n) => this._loadImg(`./assets/ahmet/${n}.webp?v=18`, this.sprites, n)),
        ...phase1DmgKeys.map((n) => this._loadImg(`./assets/ahmet/dmg1/${n}.webp?v=18`, this.dmg1, n)),
        ...phase1DmgKeys.map((n) => this._loadImg(`./assets/ahmet/dmg2/${n}.webp?v=18`, this.dmg2, n)),
        this._loadImg('./assets/ahmet/soot/idle.webp?v=18', this.soot, 'idle'),
      ]);

      this.spritesReady = true;
      this.loadingEl.hidden = true;

      // Phase 2: stream remaining clean frames + all dmg1, dmg2, soot overlays in background
      Promise.all([
        ...EXTRA_FRAMES.map((n) => this._loadImg(`./assets/ahmet/${n}.webp?v=18`, this.sprites, n)),
        ...ALL_FRAMES.filter((n) => !phase1DmgSet.has(n)).map((n) =>
          this._loadImg(`./assets/ahmet/dmg1/${n}.webp?v=18`, this.dmg1, n)
        ),
        ...ALL_FRAMES.filter((n) => !phase1DmgSet.has(n)).map((n) =>
          this._loadImg(`./assets/ahmet/dmg2/${n}.webp?v=18`, this.dmg2, n)
        ),
        ...ALL_FRAMES.filter((n) => n !== 'idle').map((n) =>
          this._loadImg(`./assets/ahmet/soot/${n}.webp?v=18`, this.soot, n)
        ),
        // Priority progressive preload for V6 gırtlak-cut 9x7 rig + 21 recursive RealVisXL+Refiner hair pulls
        (() => {
          const priorityJobs = [
            this._loadImg('./assets/ahmet/torso_base.webp?v=46', null, '').then((im) => { this.torsoBase = im; }),
          ];
          for (let p = 0; p < 7; p++) {
            for (const s of ['s1', 's2', 's3']) {
              const hk = `p${p}_${s}`;
              priorityJobs.push(this._loadImg(`./assets/ahmet/hair_pull/${hk}.webp?v=46`, this.hairPullImgs, hk));
            }
          }
          // Load center 3x3 clean head poses first so hair mode is instantly responsive
          const centerKeys = new Set();
          for (let r = 2; r <= 4; r++) {
            for (let c = 3; c <= 5; c++) {
              const k = `head_r${r}_c${c}`;
              centerKeys.add(k);
              priorityJobs.push(this._loadImg(`./assets/ahmet/head/r${r}_c${c}.webp?v=48`, this.headClean, k));
            }
          }
          return Promise.all(priorityJobs).then(() => {
            this.headReady = Boolean(this.headClean.head_r3_c4 && this.torsoBase);
            // Stream remaining 54 clean head poses next
            const restClean = [];
            for (let r = 0; r < 7; r++) {
              for (let c = 0; c < 9; c++) {
                const k = `head_r${r}_c${c}`;
                if (!centerKeys.has(k)) {
                  restClean.push(this._loadImg(`./assets/ahmet/head/r${r}_c${c}.webp?v=48`, this.headClean, k));
                }
              }
            }
            Promise.all(restClean).then(() => {
              // Finally stream pose-locked dmg1, dmg2, soot layers in background
              for (let r = 0; r < 7; r++) {
                for (let c = 0; c < 9; c++) {
                  const k = `head_r${r}_c${c}`;
                  const fn = `r${r}_c${c}.webp?v=48`;
                  this._loadImg(`./assets/ahmet/head/dmg1/${fn}`, this.headDmg1, k);
                  this._loadImg(`./assets/ahmet/head/dmg2/${fn}`, this.headDmg2, k);
                  this._loadImg(`./assets/ahmet/head/soot/${fn}`, this.headSoot, k);
                }
              }
            }).catch(() => {});
          });
        })(),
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
    this._attachShakeListener();

    this._getVoiceCtx();
    await Promise.all([
      this._loadSprites(),
      this._preloadVoice(OPENING_QUOTE.audio),
    ]);
    this._preloadAllVoices();
    if (this.hp > 0) {
      this.idleTauntTimer = 6.5 + Math.random() * 3.5;
      this._sayEntry(OPENING_QUOTE, true);
    }
  }

  close() {
    this.running = false;
    this._detachShakeListener();
    this._stopVoice();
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

    // Keep grounded fallen teeth inside visible safe area on resize
    if (this.flyingTeeth && this.flyingTeeth.length > 0) {
      const { minX, maxX } = this._getToothBoundsX();
      const floorY = this._getToothFloorY();
      for (const ft of this.flyingTeeth) {
        if (ft.state === 'ground') {
          ft.x = clamp(ft.x, minX, maxX);
          ft.y = floorY;
        }
      }
    }
  }

  _isChestUV(uv) {
    return uv.v >= 0.70 && uv.v <= 1.02 && uv.u >= 0.14 && uv.u <= 0.86;
  }

  _isHairUV(uv) {
    return uv.v >= 0.08 && uv.v <= 0.36 && uv.u >= 0.28 && uv.u <= 0.74;
  }

  _pickNearestHairPoint(u, v) {
    let best = 2;
    let bestD = Infinity;
    for (let i = 0; i < this.hairPoints.length; i++) {
      const [ax, ay] = this.hairPoints[i].anchor;
      const d = Math.hypot(u - ax, v - ay);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  }

  _getNeckCell() {
    const gx = clamp((this.neckX + 1) * 4, 0, 8);
    const gy = clamp((this.neckY + 1) * 3, 0, 6);
    if (Math.abs(gx - this.neckCurC) > 0.38) {
      this.neckCurC = clamp(Math.round(gx), 0, 8);
    }
    if (Math.abs(gy - this.neckCurR) > 0.38) {
      this.neckCurR = clamp(Math.round(gy), 0, 6);
    }
    const r = this.neckCurR;
    const c = this.neckCurC;
    return { r, c, key: `head_r${r}_c${c}` };
  }

  _drawNeckBilinear(targetCtx, map, pw, ph) {
    const { key } = this._getNeckCell();
    const img = map[key] || map.head_r3_c4;
    if (!img) return false;
    targetCtx.globalCompositeOperation = 'source-over';
    targetCtx.globalAlpha = 1;
    targetCtx.drawImage(img, 0, 0, pw, ph);
    return true;
  }

  _getHeadPointScreen(u, v) {
    const baseLeft = this.cx + this.recoilX - this.drawW * 0.5;
    const baseTop = this.cy + this.recoilY - this.drawH * 0.5;
    const px0 = baseLeft + this.headPivot.u * this.drawW;
    const py0 = baseTop + this.headPivot.v * this.drawH;
    const rx = (u - this.headPivot.u) * this.drawW;
    const ry = (v - this.headPivot.v) * this.drawH;
    const cos = Math.cos(this.neckAngle);
    const sin = Math.sin(this.neckAngle);
    return {
      x: px0 + this.headOffX * this.drawW + rx * cos - ry * sin,
      y: py0 + this.headOffY * this.drawH + rx * sin + ry * cos,
    };
  }

  _drawFlinchEmote(ctx) {
    const dur = 0.52;
    const t = clamp(1 - this.flinchEmoteTimer / dur, 0, 1);
    const alpha = Math.sin(t * Math.PI) * 0.92;
    if (alpha <= 0.02) return;
    const side = this.flinchEmoteSide < 0 ? -1 : 1;
    const pt = this._getHeadPointScreen(side < 0 ? 0.24 : 0.76, 0.22);
    const push = 4 + easeOutCubic(t) * 14;
    const sparks = [
      { ang: side < 0 ? -2.65 : -0.49, len: 13, color: '#ffe8d6' },
      { ang: side < 0 ? -2.28 : -0.86, len: 16, color: '#ff9eb5' },
      { ang: side < 0 ? -1.90 : -1.24, len: 12, color: '#ffe8d6' },
    ];
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.lineWidth = 2.1;
    for (const sp of sparks) {
      const ca = Math.cos(sp.ang);
      const sa = Math.sin(sp.ang);
      const nx = -sa * 2.2;
      const ny = ca * 2.2;
      const x0 = pt.x + ca * push;
      const y0 = pt.y + sa * push;
      const x1 = pt.x + ca * (push + sp.len * (0.7 + t * 0.35));
      const y1 = pt.y + sa * (push + sp.len * (0.7 + t * 0.35));
      ctx.strokeStyle = sp.color;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo((x0 + x1) * 0.5 + nx, (y0 + y1) * 0.5 + ny, x1, y1);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawSeparateHeadRig(ctx) {
    const baseLeft = this.cx + this.recoilX - this.drawW * 0.5;
    const baseTop = this.cy + this.recoilY - this.drawH * 0.5;
    const px0 = baseLeft + this.headPivot.u * this.drawW;
    const py0 = baseTop + this.headPivot.v * this.drawH;

    // Pass 1: 100% static shirt + collar + lower neck below gırtlak (NEVER moves!)
    ctx.drawImage(this.torsoBase, baseLeft, baseTop, this.drawW, this.drawH);

    // Pass 2: separate gırtlak-cut head object rotating & springing smoothly around (0.4954, 0.695)
    const tension = this.hairGrab && this.hairPullAmt > 0.62 ? (this.hairPullAmt - 0.62) / 0.38 : 0;
    const tremX = tension > 0 ? Math.sin(this.time * 47) * 0.45 * tension : 0;
    const tremY = tension > 0 ? Math.cos(this.time * 53) * 0.35 * tension : 0;
    const tremAng = tension > 0 ? Math.sin(this.time * 43) * 0.0022 * tension : 0;
    ctx.save();
    ctx.translate(px0 + this.headOffX * this.drawW + tremX, py0 + this.headOffY * this.drawH + tremY);
    ctx.rotate(this.neckAngle + tremAng);
    ctx.translate(-px0, -py0);
    ctx.drawImage(this.portraitCanvas, baseLeft, baseTop, this.drawW, this.drawH);

    // Pass 3: V6 recursive RealVisXL+Refiner hair-pull overlay (p0..p6, smooth 0 -> s1 -> s2 -> s3 cross-fade)
    if (this.hairPullAmt > 0.02) {
      const s1 = this.hairPullImgs[`p${this.activeHairPt}_s1`];
      const s2 = this.hairPullImgs[`p${this.activeHairPt}_s2`];
      const s3 = this.hairPullImgs[`p${this.activeHairPt}_s3`];
      if (s1 || s2 || s3) {
        const idleLm = this.landmarks.head_r3_c4 || this.landmarks.idle || DEFAULT_LMK;
        const curLm = this._getLiveLmk();
        const idleAng = Math.atan2(idleLm.re[1] - idleLm.le[1], idleLm.re[0] - idleLm.le[0]);
        const curAng = Math.atan2(curLm.re[1] - curLm.le[1], curLm.re[0] - curLm.le[0]);
        const dAng = curAng - idleAng;
        const idleEx = (idleLm.le[0] + idleLm.re[0]) * 0.5;
        const idleEy = (idleLm.le[1] + idleLm.re[1]) * 0.5;
        const curEx = (curLm.le[0] + curLm.re[0]) * 0.5;
        const curEy = (curLm.le[1] + curLm.re[1]) * 0.5;

        ctx.save();
        ctx.translate(baseLeft + curEx * this.drawW, baseTop + curEy * this.drawH);
        ctx.rotate(dAng);
        ctx.translate(-(baseLeft + idleEx * this.drawW), -(baseTop + idleEy * this.drawH));

        const amt = clamp(this.hairPullAmt, 0, 1);
        const drawLayer = (img, a) => {
          if (img && a > 0.01) {
            ctx.globalAlpha = clamp(a, 0, 1);
            ctx.drawImage(img, baseLeft, baseTop, this.drawW, this.drawH);
          }
        };
        if (amt <= 0.33) {
          drawLayer(s1 || s2 || s3, amt / 0.33);
        } else if (amt <= 0.66) {
          const t = (amt - 0.33) / 0.33;
          drawLayer(s1, 1 - t);
          drawLayer(s2 || s3 || s1, t);
        } else {
          const t = (amt - 0.66) / 0.34;
          drawLayer(s2 || s1, 1 - t);
          drawLayer(s3 || s2 || s1, t);
        }
        ctx.restore();
      }
    }

    ctx.restore();
  }

  _spawnFallingHairs(count = 1, dirX = 0) {
    const root = this._getHeadPointScreen(this.hairAnchorU, this.hairAnchorV);
    const colors = [
      'rgba(34, 23, 18, 0.54)',
      'rgba(48, 33, 25, 0.46)',
      'rgba(64, 46, 35, 0.40)',
    ];
    const driftDir = Math.abs(dirX) > 0.1 ? Math.sign(dirX) : (Math.random() > 0.5 ? 1 : -1);
    for (let i = 0; i < count; i++) {
      const side = Math.random() > 0.5 ? 1 : -1;
      this.fallingHairs.push({
        x: root.x + driftDir * (14 + Math.random() * 18),
        y: root.y + (Math.random() - 0.5) * 10,
        vx: driftDir * (20 + Math.random() * 26) + (Math.random() - 0.5) * 16,
        vy: 14 + Math.random() * 18,
        len: 10 + Math.random() * 6,
        curve: side * (1.2 + Math.random() * 2.0),
        lw: 0.55 + Math.random() * 0.35,
        rot: Math.random() * Math.PI * 2,
        vrot: side * (0.7 + Math.random() * 1.1),
        phase: Math.random() * Math.PI * 2,
        color: colors[Math.floor(Math.random() * colors.length)],
        age: 0,
        life: 2.2 + Math.random() * 0.9,
      });
    }
    if (this.fallingHairs.length > 8) {
      this.fallingHairs.splice(0, this.fallingHairs.length - 8);
    }
  }

  _resetNeckTargets() {
    this.neckTargetX = 0;
    this.neckTargetY = 0;
    this.neckTargetAngle = 0;
    this.headTargetOffX = 0;
    this.headTargetOffY = 0;
    this.hairPullTargetAmt = 0;
  }

  _getMouthScreenPos() {
    const lm = this._getLiveLmk();
    return this._uvToScreen(
      (lm.ml[0] + lm.mr[0]) * 0.5,
      (lm.ml[1] + lm.mr[1]) * 0.5
    );
  }

  _getToothFloorY() {
    return Math.min(this.height - 96, this.cy + this.drawH * 0.48);
  }

  _getToothBoundsX() {
    return {
      minX: Math.min(92, this.width * 0.24),
      maxX: Math.max(this.width - 92, this.width * 0.76),
    };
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
        this.dragAcc = null;
        this.toolBtns.forEach((b) => {
          const act = b === btn;
          b.classList.toggle('is-active', act);
          b.setAttribute('aria-pressed', act ? 'true' : 'false');
        });
        if (this.dressTray) {
          this.dressTray.hidden = this.activeTool !== 'dress';
        }
      });
    });

    this.dressItems.forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => {
        if (!this.running || !this.spritesReady) return;
        e.preventDefault();
        e.stopPropagation();
        const kind = btn.dataset.acc;
        if (!ACCESSORY_META[kind]) return;
        this.dragAcc = {
          kind,
          isNew: true,
          existing: null,
          pointerId: e.pointerId,
          sx: e.clientX,
          sy: e.clientY,
          x: e.clientX,
          y: e.clientY - 26,
          moved: false,
        };
      });
    });

    if (this.dressClearBtn) {
      this.dressClearBtn.addEventListener('click', () => {
        this.placedAccessories = [];
        this.dragAcc = null;
        this._playFoley('dress');
      });
    }

    this.trayItems.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedItem = btn.dataset.item;
        if (this.selectedItem === 'pillow') {
          this.throwEmojiEl.innerHTML = '<img src="./assets/ahmet/fx-pillow.webp?v=49" alt="Yastık" />';
        } else {
          this.throwEmojiEl.textContent = ITEM_META[this.selectedItem].emoji;
        }
        this.trayItems.forEach((b) =>
          b.classList.toggle('is-selected', b === btn)
        );
        this.throwItem(this.selectedItem);
      });
    });

    this.waterBtn.addEventListener('click', () => this.launchWater());
    if (this.hiiBtn) this.hiiBtn.addEventListener('click', () => this.triggerHii());
    if (this.achBtn) this.achBtn.addEventListener('click', () => this._openAchievements());
    if (this.achCloseBtn) this.achCloseBtn.addEventListener('click', () => { this.achModal.hidden = true; });
    if (this.achModal) {
      this.achModal.addEventListener('click', (e) => {
        if (e.target === this.achModal) this.achModal.hidden = true;
      });
    }
    if (this.certCloseBtn) this.certCloseBtn.addEventListener('click', () => { this.certModal.hidden = true; });
    if (this.certSnapBtn) {
      this.certSnapBtn.addEventListener('click', () => {
        this.certModal.hidden = true;
        this._openSnapshot();
      });
    }
    if (this.certModal) {
      this.certModal.addEventListener('click', (e) => {
        if (e.target === this.certModal) this.certModal.hidden = true;
      });
    }
    if (this.snapBtn) this.snapBtn.addEventListener('click', () => this._openSnapshot());
    if (this.snapSaveBtn) this.snapSaveBtn.addEventListener('click', () => this._saveSnapshot());
    if (this.snapCloseBtn) this.snapCloseBtn.addEventListener('click', () => { this.snapModal.hidden = true; });
    if (this.snapModal) {
      this.snapModal.addEventListener('click', (e) => {
        if (e.target === this.snapModal) this.snapModal.hidden = true;
      });
    }
    this.throwBtn.addEventListener('click', () => this.throwItem(this.selectedItem));
    this.healBtn.addEventListener('click', () => this.heal());
    this.reviveBtn.addEventListener('click', () => this.heal(true));

    this._onPointerDown = (e) => {
      if (!this.running || !this.spritesReady) return;
      const x = e.clientX;
      const y = e.clientY;

      // Check grounded fallen teeth first (generous mobile thumb hit radius)
      for (let i = this.flyingTeeth.length - 1; i >= 0; i--) {
        const ft = this.flyingTeeth[i];
        if (ft.state === 'ground' && Math.hypot(x - ft.x, y - ft.y) <= 46) {
          this._hideToothHint();
          this.dragTooth = ft;
          ft.state = 'drag';
          ft.pointerId = e.pointerId;
          ft.dragStartX = x;
          ft.dragStartY = y;
          ft.dragMoved = false;
          ft.x = x;
          ft.y = y - 10;
          ft.vx = 0;
          ft.vy = 0;
          ft.vrot = 0;
          if (!this.ko) {
            this.animQueue = [];
            this.idleActionTimer = 1.6;
            this.idleTauntTimer = 6.5 + Math.random() * 3.5;
            this._transitionTo('surprised-2', 110);
          }
          return;
        }
      }

      if (this.activeTool === 'dress') {
        for (let i = this.placedAccessories.length - 1; i >= 0; i--) {
          const item = this.placedAccessories[i];
          const tf = this._getPlacedAccessoryScreen(item);
          if (tf && Math.hypot(x - tf.x, y - tf.y) <= Math.max(36, tf.w * 0.52)) {
            this.dragAcc = {
              kind: item.kind,
              isNew: false,
              existing: item,
              pointerId: e.pointerId,
              sx: x,
              sy: y,
              x: tf.x,
              y: tf.y,
              moved: false,
            };
            return;
          }
        }
        return;
      }

      if (this.activeTool === 'hair' || this.activeTool === 'pinch') {
        if (this.ko) return;
        const uv = this._screenToUV(x, y);
        const inside = uv.u >= -0.05 && uv.u <= 1.05 && uv.v >= -0.05 && uv.v <= 1.05;
        if (inside && (this.activeTool === 'hair' || this._isHairUV(uv))) {
          this.activeHairPt = this._pickNearestHairPoint(uv.u, uv.v);
          const [ax, ay] = this.hairPoints[this.activeHairPt].anchor;
          this.hairAnchorU = ax;
          this.hairAnchorV = ay;
          this.hairGrab = {
            startX: x,
            startY: y,
            curX: x,
            curY: y,
            lastX: x,
            lastY: y,
            shedAccum: 0,
            nextShedAt: 135 + Math.random() * 65,
          };
          this.neckActive = true;
          this._resetNeckTargets();
          this.hairFlinch = Math.max(this.hairFlinch, 0.44);
          this.flinchEmoteTimer = 0.52;
          this.flinchEmoteSide = this.hairAnchorU < 0.5 ? -1 : 1;
          this.headOffVy -= 0.24;
          this.recoilVy -= 14;
          this.shakeMag = Math.max(this.shakeMag, 1.8);
          this.animQueue = [];
          this.idleActionTimer = 1.6;
          this.idleTauntTimer = 6.5 + Math.random() * 3.5;
          this._sayPoolIfQuiet(QUOTES.hair, 420);
          return;
        }
      }

      if (this.activeTool === 'pinch') {
        if (this.ko) return;
        const uv = this._screenToUV(x, y);
        if (uv.u >= -0.05 && uv.u <= 1.05 && uv.v >= -0.05 && uv.v <= 1.05) {
          const side = uv.u < 0.5 ? 'left' : 'right';
          const onChest = this._isChestUV(uv);
          this.pinch = {
            startX: x,
            startY: y,
            curX: x,
            curY: y,
            lastX: x,
            lastY: y,
            u: clamp(uv.u, 0.12, 0.88),
            v: clamp(uv.v, 0.18, 0.96),
            side,
            shakeAccum: 0,
            onChest,
            chestAccum: 0,
          };
          this.animQueue = [];
          this.idleActionTimer = 1.6;
          this.idleTauntTimer = 6.5 + Math.random() * 3.5;
          if (onChest) {
            this._unlockAchievement('tickle');
            this._transitionTo('nervous', 110);
            this._sayPoolIfQuiet(QUOTES.chestPinch, 350);
          } else {
            this._transitionTo(side === 'left' ? 'pinch-left' : 'pinch-right', 110);
            this._sayPoolIfQuiet(QUOTES.pinch, 350);
          }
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
      if (this.dragAcc && e.pointerId === this.dragAcc.pointerId) {
        if (Math.hypot(e.clientX - this.dragAcc.sx, e.clientY - this.dragAcc.sy) > 10) {
          this.dragAcc.moved = true;
        }
        this.dragAcc.x = e.clientX;
        this.dragAcc.y = e.clientY - (this.dragAcc.isNew ? 28 : 10);
        return;
      }

      if (this.dragTooth && e.pointerId === this.dragTooth.pointerId) {
        const ft = this.dragTooth;
        ft.x = e.clientX;
        ft.y = e.clientY - 14;
        ft.rot = lerp(ft.rot, 0, 0.25);
        if (Math.hypot(e.clientX - ft.dragStartX, e.clientY - ft.dragStartY) > 12) {
          ft.dragMoved = true;
        }
        this.idleActionTimer = Math.max(this.idleActionTimer, 1.4);
        const mPt = this._getMouthScreenPos();
        if (ft.dragMoved && Math.hypot(ft.x - mPt.x, ft.y - mPt.y) < 54) {
          this._reattachTooth(ft);
        }
        return;
      }

      if (this.hairGrab) {
        if (e.pointerType === 'mouse' && e.buttons === 0) {
          this.hairGrab = null;
          this._resetNeckTargets();
          this.animQueue = [];
          return;
        }
        const hg = this.hairGrab;
        const stepDist = Math.hypot(e.clientX - hg.lastX, e.clientY - hg.lastY);
        hg.lastX = e.clientX;
        hg.lastY = e.clientY;
        hg.curX = e.clientX;
        hg.curY = e.clientY;
        this.idleActionTimer = Math.max(this.idleActionTimer, 1.5);
        this.idleTauntTimer = Math.max(this.idleTauntTimer, 4.5);

        const rawDx = (hg.curX - hg.startX) / Math.max(120, this.drawW);
        const rawDy = (hg.curY - hg.startY) / Math.max(120, this.drawH);

        // Smooth 9x7 LivePortrait head pose selection (6° yaw, 4.5° pitch!)
        this.neckTargetX = clamp(rawDx / 0.24, -1, 1);
        this.neckTargetY = clamp(rawDy / 0.22, -1, 1);

        // Continuous springy rotation right at gırtlak pivot (±12.6° -> zero seam!)
        this.neckTargetAngle = clamp(rawDx * 0.42, -0.22, 0.22);

        // Gentle springy offset at gırtlak line (shirt/collar/lower-neck 100% static!)
        this.headTargetOffX = clamp(Math.tanh(rawDx * 2.4) * 0.018, -0.018, 0.018);
        this.headTargetOffY = clamp(Math.tanh(rawDy * 2.4) * 0.036, -0.036, 0.012);

        // Drive trained RealVisXL hair-pull progression (0 -> s1 -> s2) from pull distance
        const pullPx = Math.hypot(hg.curX - hg.startX, hg.curY - hg.startY);
        this.hairPullTargetAmt = clamp((pullPx - 6) / 96, 0, 1);

        // Gently shed a couple ultra-fine individual hair strands off to the side while dragging
        hg.shedAccum += stepDist;
        if (hg.shedAccum >= hg.nextShedAt) {
          hg.shedAccum = 0;
          hg.nextShedAt = 135 + Math.random() * 65;
          this._spawnFallingHairs(1, rawDx);
        }

        if (stepDist > 26 && this.flinchEmoteTimer <= 0.08) {
          this.flinchEmoteTimer = 0.42;
          this.flinchEmoteSide = this.hairAnchorU < 0.5 ? -1 : 1;
          this.hairFlinch = Math.min(1, this.hairFlinch + 0.14);
        }

        this.neckActive = true;
        if (stepDist > 18) {
          this._sayPoolIfQuiet(QUOTES.hair, 520);
        }
        return;
      }

      if (this.pinch) {
        const stepDist = Math.hypot(e.clientX - this.pinch.lastX, e.clientY - this.pinch.lastY);
        this.pinch.shakeAccum += stepDist;
        this.pinch.lastX = e.clientX;
        this.pinch.lastY = e.clientY;
        this.pinch.curX = e.clientX;
        this.pinch.curY = e.clientY;
        this.idleActionTimer = Math.max(this.idleActionTimer, 1.5);
        this.idleTauntTimer = Math.max(this.idleTauntTimer, 4.5);

        const curUv = this._screenToUV(e.clientX, e.clientY);
        const inChest = this._isChestUV(curUv);

        if (inChest) {
          this._unlockAchievement('tickle');
          if (!this.pinch.onChest) {
            this.pinch.onChest = true;
            this.pinch.chestAccum = 0;
            this._transitionTo('nervous', 120);
            this.recoilVx += (Math.random() - 0.5) * 90;
            this._sayPoolIfQuiet(QUOTES.chestPinch, 420);
          } else {
            this.pinch.chestAccum += stepDist;
            if (this.pinch.chestAccum > 155) {
              this.pinch.chestAccum = 0;
              this.recoilVx += (Math.random() - 0.5) * 85;
              this._sayPoolIfQuiet(QUOTES.chestPinch, 420);
            }
          }
          return;
        } else if (this.pinch.onChest) {
          this.pinch.onChest = false;
          this._transitionTo(curUv.u < 0.5 ? 'pinch-left' : 'pinch-right', 120);
        }

        if (this.pinch.shakeAccum > 210) {
          this.pinch.shakeAccum = 0;
          this._sayPoolIfQuiet(QUOTES.pinchShake, 420);
          const count = 2 + (Math.random() > 0.5 ? 1 : 0);
          for (let k = 0; k < count; k++) {
            this.hearts.push({
              x: e.clientX + (Math.random() - 0.5) * 28,
              y: e.clientY - 12,
              vx: (Math.random() - 0.5) * 44,
              vy: -(52 + Math.random() * 48),
              size: 10 + Math.random() * 8,
              age: 0,
              life: 1.05,
              color: k % 2 === 0 ? '#ff9eb5' : '#ffd6a5',
            });
          }
        } else if (Math.random() > 0.80) {
          this.hearts.push({
            x: e.clientX + (Math.random() - 0.5) * 20,
            y: e.clientY - 10,
            vx: (Math.random() - 0.5) * 32,
            vy: -(48 + Math.random() * 40),
            size: 9 + Math.random() * 7,
            age: 0,
            life: 0.95,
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
      if (this.dragAcc && e.pointerId === this.dragAcc.pointerId) {
        const da = this.dragAcc;
        this.dragAcc = null;
        if (!da.moved && da.isNew) {
          this._placeDefaultAccessory(da.kind);
        } else if (da.moved) {
          const uv = this._screenToUV(da.x, da.y);
          if (uv.u >= -0.14 && uv.u <= 1.14 && uv.v >= -0.16 && uv.v <= 1.08) {
            this._placeAccessoryAt(da.kind, da.x, da.y, da.existing);
          } else if (da.existing) {
            const idx = this.placedAccessories.indexOf(da.existing);
            if (idx !== -1) this.placedAccessories.splice(idx, 1);
            this._playFoley('dress');
          }
        }
        return;
      }

      if (this.dragTooth && e.pointerId === this.dragTooth.pointerId) {
        const ft = this.dragTooth;
        this.dragTooth = null;
        ft.pointerId = null;
        const mPt = this._getMouthScreenPos();
        if (!ft.dragMoved) {
          // Quick tap on fallen tooth smoothly arcs it back into mouth
          this._startToothSnap(ft, 0.34);
        } else if (Math.hypot(ft.x - mPt.x, ft.y - mPt.y) < 84) {
          this._startToothSnap(ft, 0.16);
        } else {
          ft.state = 'fly';
          ft.bounces = 0;
          ft.vx = (Math.random() - 0.5) * 90;
          ft.vy = -70;
          ft.vrot = (Math.random() - 0.5) * 8;
          if (!this.ko) {
            this.animQueue = [];
            this._transitionTo('idle', 180);
          }
        }
        return;
      }

      if (this.hairGrab) {
        this.hairGrab = null;
        this._resetNeckTargets();
        this.animQueue = [];
        return;
      }

      if (this.pinch) {
        const pullDx = clamp((this.pinch.curX - this.pinch.startX) / this.drawW, -0.26, 0.26);
        const pullDy = clamp((this.pinch.curY - this.pinch.startY) / this.drawH, -0.22, 0.22);
        const pu = this.pinch.u;
        const pv = this.pinch.v;
        // Juicy elastic jelly snap-back impulse
        for (const vt of this.verts) {
          const d = Math.hypot(vt.u - pu, vt.v - pv);
          if (d < 0.36) {
            const w = Math.pow(1 - d / 0.36, 1.35);
            vt.vx -= pullDx * w * 26;
            vt.vy -= pullDy * w * 26;
          }
        }
        this.recoilVx -= pullDx * 540;
        this.recoilVy -= pullDy * 220;
        this.recoilVrot -= pullDx * 3.8;
        this.pinch = null;
        this.animQueue = [];
        this._transitionTo('idle', 240);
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
    if (this.neckActive && this.headReady) {
      return this._getHeadPointScreen(u, v);
    }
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
    if (this.neckActive && this.headReady) {
      const { key } = this._getNeckCell();
      return this._getFrameLmk(key);
    }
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
    if (this.ko && key !== 'relief' && key !== 'happy') return;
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
    if (!force && now - this.lastSpeechAt < 650) return false;
    this.lastSpeechAt = now;
    this.speechEl.textContent = text;
    this.speechEl.hidden = false;
    requestAnimationFrame(() => {
      this.speechEl.classList.add('is-visible');
    });
    this.speechTimer = clamp(1.8 + String(text).length * 0.045, 2.7, 4.6);
    return true;
  }

  _applyDamage(amount) {
    this.hp = clamp(this.hp - amount, 0, 100);
    if (this.hp <= 0 && !this.ko) {
      this.ko = true;
      this.animQueue = [];
      this.dizzyIdx = 0;
      this.dizzyTimer = 1.05;
      this._transitionTo('ko-1', 240);
      this.recoilVy += 95;
      this.recoilVrot += 0.55;
      this.koBanner.hidden = false;
      this._sayPool(QUOTES.ko, true);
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
    this.idleTauntTimer = 6.0 + Math.random() * 4.0;
    const uv = this._screenToUV(x, y);
    const zone = this._detectHitZone(uv);

    this.combo = this.comboTimer > 0 ? this.combo + 1 : 1;
    this.comboTimer = 1.45;
    this.stats.slaps += 1;
    if (this.combo >= 10) this._unlockAchievement('combo10');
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
      this.injury.mouth = clamp(this.injury.mouth + 0.46, 0, 1);
      this.injury.nose = clamp(this.injury.nose + 0.22, 0, 1);
    } else if (kind === 'hook-left') {
      animKey = 'hookLeft';
      recoilSign = -1;
      dmg = 11;
      this.injury.rightCheek = clamp(this.injury.rightCheek + 0.44, 0, 1);
      this.injury.rightEye = clamp(this.injury.rightEye + 0.42, 0, 1);
      quotePool = this.injury.rightEye > 0.4 ? QUOTES.eye : QUOTES.slap;
    } else if (kind === 'hook-right') {
      animKey = 'hookRight';
      recoilSign = 1;
      dmg = 11;
      this.injury.leftCheek = clamp(this.injury.leftCheek + 0.44, 0, 1);
      this.injury.leftEye = clamp(this.injury.leftEye + 0.42, 0, 1);
      quotePool = this.injury.leftEye > 0.4 ? QUOTES.eye : QUOTES.slap;
    } else {
      if (zone === 'leftEye') {
        animKey = 'slapRight';
        recoilSign = 1;
        quotePool = QUOTES.eye;
        this.injury.leftEye = clamp(this.injury.leftEye + 0.44 * mult, 0, 1);
        this.injury.leftCheek = clamp(this.injury.leftCheek + 0.24 * mult, 0, 1);
      } else if (zone === 'rightEye') {
        animKey = 'slapLeft';
        recoilSign = -1;
        quotePool = QUOTES.eye;
        this.injury.rightEye = clamp(this.injury.rightEye + 0.44 * mult, 0, 1);
        this.injury.rightCheek = clamp(this.injury.rightCheek + 0.24 * mult, 0, 1);
      } else if (zone === 'nose') {
        animKey = 'jabNose';
        recoilSign = 0;
        quotePool = QUOTES.nose;
        this.injury.nose = clamp(this.injury.nose + 0.46 * mult, 0, 1);
        this.injury.mouth = clamp(this.injury.mouth + 0.26 * mult, 0, 1);
      } else if (zone === 'mouth') {
        animKey = 'uppercut';
        recoilSign = 0;
        quotePool = QUOTES.chin;
        this.injury.mouth = clamp(this.injury.mouth + 0.46 * mult, 0, 1);
      } else if (zone === 'leftCheek') {
        animKey = 'slapRight';
        recoilSign = 1;
        this.injury.leftCheek = clamp(this.injury.leftCheek + 0.40 * mult, 0, 1);
        this.injury.leftEye = clamp(this.injury.leftEye + 0.20 * mult, 0, 1);
      } else {
        animKey = 'slapLeft';
        recoilSign = -1;
        this.injury.rightCheek = clamp(this.injury.rightCheek + 0.40 * mult, 0, 1);
        this.injury.rightEye = clamp(this.injury.rightEye + 0.20 * mult, 0, 1);
      }
    }

    // Track mouth/lower-face strikes for tooth knockout
    let toothKnockedNow = false;
    if (zone === 'mouth' || kind === 'uppercut') {
      this.mouthHits += strong ? 1.5 : 1;
    } else if (zone === 'nose' && strong) {
      this.mouthHits += 0.5;
    }
    if (
      (this.teethLost === 0 && this.mouthHits >= 2.5) ||
      (this.teethLost === 1 && this.mouthHits >= 5.5)
    ) {
      this._knockOutTooth(recoilSign || (Math.random() > 0.5 ? 1 : -1));
      toothKnockedNow = true;
    }

    this._playAnim(animKey, true);
    this._playFoley(strong ? 'heavy' : 'slap');
    if (strong && (kind === 'hook-left' || kind === 'hook-right' || kind === 'uppercut')) {
      this._knockOffAccessory(recoilSign || (Math.random() > 0.5 ? 1 : -1));
    }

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

    if (!toothKnockedNow) {
      if (this.combo >= 6 && this.combo % 4 === 0) {
        this._sayPool(QUOTES.combo, true);
      } else {
        this._sayPool(quotePool);
      }
    }

    this._applyDamage(dmg);
  }

  _knockOutTooth(dir = 1) {
    this.teethLost += 1;
    this.stats.teethBroken += 1;
    this.toothBroken = true;
    this._playFoley('toothCrack');
    const mPt = this._getMouthScreenPos();
    const sDir = dir >= 0 ? 1 : -1;
    this.flyingTeeth.push({
      x: mPt.x,
      y: mPt.y,
      vx: sDir * (120 + Math.random() * 85),
      vy: -(320 + Math.random() * 100),
      rot: (Math.random() - 0.5) * 0.8,
      vrot: sDir * (11 + Math.random() * 6),
      size: 19,
      bounces: 0,
      age: 0,
      state: 'fly',
      sx: 0,
      sy: 0,
      snapT: 0,
      snapDur: 0.32,
      pointerId: null,
      dragStartX: 0,
      dragStartY: 0,
      dragMoved: false,
    });
    // 6 ivory enamel chips + 3 tiny crimson droplets bursting from the mouth
    for (let i = 0; i < 9; i++) {
      const a = (Math.random() - 0.5) * Math.PI * 1.1 - Math.PI * 0.25 + (sDir > 0 ? 0 : Math.PI * 0.5);
      const spd = 95 + Math.random() * 190;
      const isEnamel = i < 6;
      this.particles.push({
        x: mPt.x,
        y: mPt.y,
        vx: Math.cos(a) * spd + sDir * 40,
        vy: Math.sin(a) * spd - 65,
        size: isEnamel ? 2.4 + Math.random() * 2.2 : 2.2 + Math.random() * 2.0,
        color: isEnamel ? '#fffdf7' : '#a81822',
        age: 0,
        life: isEnamel ? 0.52 + Math.random() * 0.24 : 0.36 + Math.random() * 0.20,
      });
    }
    this.hitstop = Math.max(this.hitstop, 0.072);
    this.shakeMag = Math.max(this.shakeMag, 18);
    this.comicPops.push({
      x: mPt.x + sDir * 24,
      y: mPt.y - 26,
      word: 'ÇIT! 🦷',
      rot: sDir * 0.16,
      age: 0,
      life: 0.62,
    });
    this._sayPool(QUOTES.tooth, true);
  }

  _startToothSnap(ft, dur = 0.30) {
    ft.state = 'snap';
    ft.sx = ft.x;
    ft.sy = ft.y;
    ft.snapT = 0;
    ft.snapDur = dur;
    ft.pointerId = null;
    if (this.dragTooth === ft) {
      this.dragTooth = null;
    }
  }

  _reattachTooth(ft) {
    const entry = this._pickFromPool(QUOTES.toothFixed);
    const mPt = this._getMouthScreenPos();

    if (entry && entry.rejectTooth) {
      if (this.dragTooth === ft) {
        this.dragTooth = null;
      }
      ft.pointerId = null;
      ft.dragMoved = false;
      const sDir = Math.random() > 0.5 ? 1 : -1;
      ft.x = mPt.x;
      ft.y = mPt.y + 4;
      ft.vx = sDir * (95 + Math.random() * 75);
      ft.vy = -(185 + Math.random() * 65);
      ft.rot = (Math.random() - 0.5) * 0.6;
      ft.vrot = sDir * (9 + Math.random() * 5);
      ft.bounces = 0;
      ft.age = 0;
      ft.state = 'fly';

      for (let i = 0; i < 6; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 48 + Math.random() * 90;
        this.particles.push({
          x: mPt.x,
          y: mPt.y,
          vx: Math.cos(a) * spd + sDir * 22,
          vy: Math.sin(a) * spd - 35,
          size: 2.0 + Math.random() * 2.0,
          color: i % 2 === 0 ? '#fffdf5' : '#e8dcc8',
          age: 0,
          life: 0.36 + Math.random() * 0.18,
        });
      }
      this.comicPops.push({
        x: mPt.x + sDir * 18,
        y: mPt.y - 22,
        word: 'PÖT! 🦷',
        rot: sDir * 0.14,
        age: 0,
        life: 0.58,
      });
      this.recoilVy += 32;
      this.recoilVx += sDir * 24;
      this._playFoley('toothPop');
      if (!this.ko) {
        this._playAnim('annoyed', true);
      }
      this._sayEntry(entry, true);
      return;
    }

    const idx = this.flyingTeeth.indexOf(ft);
    if (idx !== -1) {
      this.flyingTeeth.splice(idx, 1);
    }
    if (this.dragTooth === ft) {
      this.dragTooth = null;
    }
    this.teethLost = Math.max(0, this.teethLost - 1);
    if (this.teethLost === 0) {
      this.toothBroken = false;
      this.mouthHits = 0;
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const spd = 70 + Math.random() * 140;
      this.particles.push({
        x: mPt.x,
        y: mPt.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 40,
        size: 2.6 + Math.random() * 2.8,
        color: i % 2 === 0 ? '#fffdf5' : '#ffe69c',
        age: 0,
        life: 0.42 + Math.random() * 0.22,
      });
    }
    this.comicPops.push({
      x: mPt.x,
      y: mPt.y - 24,
      word: 'TIK! ✨',
      rot: (Math.random() - 0.5) * 0.18,
      age: 0,
      life: 0.58,
    });
    this.recoilVy -= 48;
    this.squashX = 0.96;
    this.squashY = 1.05;
    this._playFoley('toothTick');
    this._unlockAchievement('dentist');

    if (!this.ko) {
      this.hp = clamp(this.hp + 6, 0, 100);
      this._updateHud();
      this._playAnim('relief', true);
    }
    if (entry) {
      this._sayEntry(entry, true);
    }
  }

  triggerHii() {
    if (!this.running || !this.spritesReady || this.ko) return;
    this.idleTauntTimer = 6.5 + Math.random() * 3.5;
    this.hiiToggle = !this.hiiToggle;
    const goRight = this.hiiToggle;
    this._playAnim(goRight ? 'hiiRight' : 'hiiLeft', true);
    this.recoilVx += goRight ? 28 : -28;
    this.recoilVrot += goRight ? 0.42 : -0.42;
  }

  launchWater() {
    this.idleTauntTimer = 6.0 + Math.random() * 4.0;
    this._playAnim('surprised', true);
    const sx = 46;
    const sy = this.height - 84;
    const tx = this.cx + (Math.random() - 0.5) * this.drawW * 0.24;
    const ty = this.cy - this.drawH * 0.08;
    const droplets = [];
    for (let i = 0; i < 34; i++) {
      droplets.push({
        ox: (Math.random() - 0.5) * 26,
        oy: (Math.random() - 0.5) * 20,
        dx: (Math.random() - 0.5) * 76,
        dy: (Math.random() - 0.5) * 58,
        delay: Math.random() * 0.14,
        arcH: 118 + Math.random() * 72,
        size: 2.0 + Math.random() * 4.6,
        stretch: 1.5 + Math.random() * 1.8,
        alpha: 0.34 + Math.random() * 0.42,
      });
    }
    this.waterStreams.push({
      sx,
      sy,
      tx,
      ty,
      t: 0,
      dur: 0.44,
      hitDone: false,
      arcH: 148,
      rotOffset: (Math.random() - 0.5) * 0.45,
      droplets,
    });
  }

  _onWaterHit(tx, ty) {
    this._playFoley('water');
    // Wash away soot (with quick steam puffs!), tomato splats & slightly lighten dmg2
    if (this.sootLevel > 0.25) {
      this._unlockAchievement('washSoot');
    }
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
    this._sayPool(QUOTES.water, true);
    this._applyDamage(4);

    // Nano Banana photorealistic crystal water splash crown burst
    if (this.fxWaterSplash) {
      this.waterBurstAnims.push({
        x: tx,
        y: ty,
        rot: (Math.random() - 0.5) * 1.4,
        age: 0,
        life: 0.56,
        startScale: 0.28,
        endScale: 1.16,
        size: Math.min(340, this.drawW * 0.92),
      });
    }

    // Velocity-aligned liquid splash streaks instead of flat circular particles
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 125 + Math.random() * 290;
      this.waterSplashes.push({
        x: tx + (Math.random() - 0.5) * 18,
        y: ty + (Math.random() - 0.5) * 14,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 95,
        r: 1.8 + Math.random() * 2.8,
        age: 0,
        life: 0.42 + Math.random() * 0.28,
      });
    }

    // Mix of tiny clinging beads + heavier trickling drops strictly inside Ahmet's portrait silhouette
    for (let i = 0; i < 28; i++) {
      const heavy = i < 12;
      this.waterDrops.push({
        u: 0.30 + Math.random() * 0.40,
        v: 0.16 + Math.random() * 0.56,
        r: heavy ? 2.7 + Math.random() * 1.5 : 1.5 + Math.random() * 1.0,
        speed: heavy ? 0.035 + Math.random() * 0.060 : 0.008 + Math.random() * 0.017,
        wobblePhase: Math.random() * Math.PI * 2,
        trailLen: heavy ? 12 + Math.random() * 14 : 4 + Math.random() * 5,
        age: 0,
        life: heavy ? 4.4 + Math.random() * 2.6 : 5.4 + Math.random() * 2.6,
      });
    }
    if (this.waterDrops.length > 56) {
      this.waterDrops.splice(0, this.waterDrops.length - 56);
    }
  }

  throwItem(type) {
    this.idleTauntTimer = 6.0 + Math.random() * 4.0;
    this.stats.throws += 1;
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
  }

  _detonateMissile(pr) {
    const tx = pr.tx;
    const ty = pr.ty;

    this.combo = this.comboTimer > 0 ? this.combo + 1 : 1;
    this.comboTimer = 1.65;
    if (this.combo >= 10) this._unlockAchievement('combo10');
    this._playFoley('missile');
    this._knockOffAccessory(Math.random() > 0.5 ? 1 : -1);
    this.hitstop = 0.085;
    this.shakeMag = 30;
    this.camZoom = 1.11;
    this.blastFlash = 1.0;
    this.blastTimer = 0.34;
    this.overlay.classList.add('is-blast');

    // Full soot charred face + boost all injuries!
    this.sootLevel = 1.0;
    for (const k of Object.keys(this.injury)) {
      this.injury[k] = clamp(this.injury[k] + 0.32, 0, 1);
    }
    this.mouthHits += 0.8;
    let missileTooth = false;
    if (
      (this.teethLost === 0 && this.mouthHits >= 2.5) ||
      (this.teethLost === 1 && this.mouthHits >= 5.5)
    ) {
      this._knockOutTooth(Math.random() > 0.5 ? 1 : -1);
      missileTooth = true;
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

    if (!missileTooth) {
      this._sayPool(QUOTES.missile, true);
    }
    this._applyDamage(pr.damage);
  }

  _onProjectileHit(pr) {
    if (pr.type === 'missile') {
      this._detonateMissile(pr);
      return;
    }

    const uv = this._screenToUV(pr.tx, pr.ty);
    if (pr.type === 'plush') {
      this._playAnim('relief', true);
      this._applyDamage(pr.damage);
      this._sayPool(QUOTES.plush, true);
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
    if (this.combo >= 10) this._unlockAchievement('combo10');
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

    let projTooth = false;
    if (pr.type === 'slipper') {
      this._playFoley('heavy');
      this._playAnim('hookLeft', true);
      this.injury.rightCheek = clamp(this.injury.rightCheek + 0.40, 0, 1);
      this.injury.rightEye = clamp(this.injury.rightEye + 0.28, 0, 1);
      if (this._detectHitZone(uv) === 'mouth' || uv.v > 0.46) {
        this.mouthHits += 0.8;
        if (
          (this.teethLost === 0 && this.mouthHits >= 2.5) ||
          (this.teethLost === 1 && this.mouthHits >= 5.5)
        ) {
          this._knockOutTooth(-1);
          projTooth = true;
        }
      }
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
      this._playFoley('pillow');
      this._playAnim('jabAnnoyed', true);
      for (let i = 0; i < 26; i++) {
        this.feathers.push({
          x: pr.tx + (Math.random() - 0.5) * 44,
          y: pr.ty + (Math.random() - 0.5) * 32,
          vx: (Math.random() - 0.5) * 230,
          vy: -(45 + Math.random() * 125),
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 3.0,
          size: 16 + Math.random() * 14,
          age: 0,
          life: 1.8 + Math.random() * 1.2,
        });
      }
    } else if (pr.type === 'tomato') {
      this._playFoley('tomato');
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

    if (!projTooth && (this.ko || this.hp - pr.damage > 0)) {
      this._sayPool(QUOTES[pr.type], true);
    }
    this._applyDamage(pr.damage);
  }

  heal(fullRevive = false) {
    const wasKo = this.ko;
    this.stats.kisses += 1;
    this._playFoley('kiss');
    if (fullRevive || wasKo) {
      this._unlockAchievement('forgive');
    }
    this.hp = fullRevive ? 100 : clamp(this.hp + 38, 0, 100);
    this.ko = false;
    this.koBanner.hidden = true;
    this.combo = 0;
    this.comboTimer = 0;
    this.tomatoMarks = [];
    this.waterDrops = [];
    this.waterSplashes = [];
    this.waterBurstAnims = [];
    this.wetLevel = 0;
    this.sootLevel = 0;
    this.toothBroken = false;
    this.teethLost = 0;
    this.mouthHits = 0;
    this.flyingTeeth = [];
    this.dragTooth = null;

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

    this.idleTauntTimer = 6.5 + Math.random() * 4.0;
    const kissSlots = ['rightCheek', 'leftCheek', 'forehead'];
    const anchor = kissSlots[this.kissSlotIdx % kissSlots.length];
    this.kissSlotIdx += 1;
    const jitterX = (Math.random() - 0.5) * 0.08;
    const jitterY = (Math.random() - 0.5) * 0.06;
    const rot = anchor === 'rightCheek' ? 0.22 : anchor === 'leftCheek' ? -0.22 : -0.10;
    this.kissMarks.push({
      anchor,
      jitterX,
      jitterY,
      rot,
      age: 0,
      life: 8.5,
    });
    if (this.kissMarks.length > 3) {
      this.kissMarks.shift();
    }

    // Sweet rose sparkle ring around the kissed spot
    const lmK = this._getLiveLmk();
    const eyeSpanK = Math.max(0.08, Math.hypot(lmK.re[0] - lmK.le[0], lmK.re[1] - lmK.le[1]));
    let kU = lmK.re[0] + eyeSpanK * 0.24;
    let kV = lmK.nose[1] - eyeSpanK * 0.02;
    if (anchor === 'leftCheek') {
      kU = lmK.le[0] - eyeSpanK * 0.24;
    } else if (anchor === 'forehead') {
      kU = (lmK.le[0] + lmK.re[0]) * 0.5 + eyeSpanK * 0.18;
      kV = Math.min(lmK.le[1], lmK.re[1]) - eyeSpanK * 0.58;
    }
    const kScreen = this._uvToScreen(kU, kV);
    this.blastRings.push({
      x: kScreen.x,
      y: kScreen.y,
      r: 10,
      maxR: 64,
      age: 0,
      life: 0.52,
      color: '255, 168, 198',
      lw: 4.5,
    });
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 48 + Math.random() * 88;
      this.particles.push({
        x: kScreen.x,
        y: kScreen.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 26,
        size: 2.2 + Math.random() * 2.8,
        color: i % 2 === 0 ? '#ffd6e6' : '#ffe8a8',
        age: 0,
        life: 0.55 + Math.random() * 0.28,
      });
    }

    this._playAnim('relief', true);
    this.recoilVy -= 60;
    this._sayPool(QUOTES.heal, true);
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
  _compositeInjuryLayer(pCtx, map, tier, alpha, lm, pw, ph, useNeck = false) {
    if (useNeck) {
      if (!map.head_r3_c4) return;
    } else {
      const imCurr = map[this.currFrame] || map.idle;
      if (!imCurr) return;
    }
    const inj = this.injury;
    const globalTier =
      tier === 1
        ? clamp((96 - this.hp) / 30, 0, 1)
        : clamp((72 - this.hp) / 40, 0, 1);

    const zoneW = (val) => {
      const zw = tier === 1 ? clamp(val * 1.9, 0, 1) : clamp((val - 0.16) / 0.36, 0, 1);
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
    const drew = useNeck
      ? this._drawNeckBilinear(lCtx, map, pw, ph)
      : this._drawCrossFaded(lCtx, map, null, pw, ph, alpha);
    if (!drew) return;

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

    this._stampMaskEllipse(mCtx, px(lm.le) - eyeDist * 0.14, py(lm.le) + eyeDist * 0.12, eyeDist * 0.72, eyeDist * 0.76, wLE);
    this._stampMaskEllipse(mCtx, px(lm.re) + eyeDist * 0.08, py(lm.re) + eyeDist * 0.08, eyeDist * 0.62, eyeDist * 0.56, wRE);
    this._stampMaskEllipse(mCtx, px(lm.le) - eyeDist * 0.24, py(lm.nose) + eyeDist * 0.12, eyeDist * 0.64, eyeDist * 0.58, wLC);
    this._stampMaskEllipse(mCtx, px(lm.re) + eyeDist * 0.24, py(lm.nose) + eyeDist * 0.12, eyeDist * 0.62, eyeDist * 0.54, wRC);
    this._stampMaskEllipse(mCtx, px(lm.nose), py(lm.nose) + eyeDist * 0.10, eyeDist * 0.42, eyeDist * 0.50, wN);
    this._stampMaskEllipse(mCtx, mx, my + eyeDist * 0.04, eyeDist * 0.56, eyeDist * 0.46, wM);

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

    if (this.fxBandAid) {
      const drawW = bw * 1.18;
      const drawH = drawW * (112 / 256);
      pCtx.drawImage(this.fxBandAid, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      pCtx.restore();
      return;
    }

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

    const useNeck = this.neckActive && this.headReady;
    const imgCurr = this.sprites[this.currFrame] || this.sprites.idle;
    if (!useNeck && !imgCurr) return;
    const alpha = easeOutCubic(this.fadeT);
    const lm = this._getLiveLmk();

    // 1) Base clean portrait (V7 3D-flinch head-object OR normal full-frame sprite cross-fade)
    if (useNeck) {
      this._drawNeckBilinear(pCtx, this.headClean, pw, ph);
    } else {
      this._drawCrossFaded(pCtx, this.sprites, this.sprites.idle, pw, ph, alpha);
    }

    // 2) Real AI-inpainted Tier 1 (1:1 pose-locked to separate head!)
    this._compositeInjuryLayer(pCtx, useNeck ? this.headDmg1 : this.dmg1, 1, alpha, lm, pw, ph, useNeck);

    // 3) Real AI-inpainted Tier 2 (1:1 pose-locked to separate head!)
    this._compositeInjuryLayer(pCtx, useNeck ? this.headDmg2 : this.dmg2, 2, alpha, lm, pw, ph, useNeck);

    // 4) Real AI-inpainted Missile Soot face layer (1:1 pose-locked to separate head!)
    if (this.sootLevel > 0.01) {
      const lCtx = this.lCtx;
      lCtx.clearRect(0, 0, pw, ph);
      const drewSoot = useNeck
        ? this._drawNeckBilinear(lCtx, this.headSoot, pw, ph)
        : this._drawCrossFaded(lCtx, this.soot, null, pw, ph, alpha);
      if (drewSoot) {
        pCtx.save();
        pCtx.globalAlpha = clamp(this.sootLevel, 0, 1);
        pCtx.globalCompositeOperation = 'source-atop';
        pCtx.drawImage(this.layerCanvas, 0, 0);
        pCtx.restore();
      }
    }

    // 5) Real photorealistic crushed tomato splats (glide smoothly with turning face!)
    if (this.fxTomato && this.tomatoMarks.length > 0) {
      const idleLm = this.landmarks.idle || DEFAULT_LMK;
      const nShiftX = useNeck ? lm.nose[0] - idleLm.nose[0] : 0;
      const nShiftY = useNeck ? lm.nose[1] - idleLm.nose[1] : 0;
      pCtx.save();
      pCtx.globalCompositeOperation = 'source-atop';
      for (const tm of this.tomatoMarks) {
        const size = tm.scale * pw;
        const cx = (tm.u + nShiftX) * pw;
        const cy = (tm.v + tm.drip + nShiftY) * ph;
        pCtx.save();
        pCtx.translate(cx, cy);
        pCtx.rotate(tm.rot);
        pCtx.drawImage(this.fxTomato, -size * 0.5, -size * 0.5, size, size);
        pCtx.restore();
      }
      pCtx.restore();
    }

    // 6) Realistic velvety lipstick kiss prints blended into skin (warp 1:1 with 2.5D mesh!)
    const eyeDist = Math.max(0.08, Math.hypot(lm.re[0] - lm.le[0], lm.re[1] - lm.le[1])) * pw;
    if (this.fxKiss && this.kissMarks.length > 0) {
      for (const km of this.kissMarks) {
        let kx = lm.re[0] * pw + eyeDist * (0.24 + km.jitterX);
        let ky = lm.nose[1] * ph + eyeDist * (-0.02 + km.jitterY);
        if (km.anchor === 'leftCheek') {
          kx = lm.le[0] * pw - eyeDist * (0.24 + km.jitterX);
          ky = lm.nose[1] * ph + eyeDist * (-0.02 + km.jitterY);
        } else if (km.anchor === 'forehead') {
          kx = (lm.le[0] + lm.re[0]) * 0.5 * pw + eyeDist * (0.18 + km.jitterX);
          ky = Math.min(lm.le[1], lm.re[1]) * ph - eyeDist * (0.58 + km.jitterY);
        }
        const tIn = clamp(km.age / 0.22, 0, 1);
        const pop = tIn < 1 ? 1 + (1 - easeOutCubic(tIn)) * 0.45 : 1;
        const fadeOut = km.age > km.life - 2.0 ? clamp((km.life - km.age) / 2.0, 0, 1) : 1;
        const fade = fadeOut * clamp(km.age / 0.08, 0, 1);
        const kw = eyeDist * 0.56 * pop;
        const kh = kw * (168 / 224);

        // Soft warm rosy cheek-blush glow underneath the lipstick kiss
        pCtx.save();
        pCtx.globalCompositeOperation = 'source-atop';
        pCtx.translate(kx, ky);
        pCtx.rotate(km.rot);
        const bg = pCtx.createRadialGradient(0, 0, kw * 0.08, 0, 0, kw * 0.72);
        bg.addColorStop(0, `rgba(235, 92, 126, ${(0.22 * fade).toFixed(3)})`);
        bg.addColorStop(1, 'rgba(235, 92, 126, 0)');
        pCtx.fillStyle = bg;
        pCtx.beginPath();
        pCtx.arc(0, 0, kw * 0.72, 0, Math.PI * 2);
        pCtx.fill();

        // Multiply pass merges lipstick pigment naturally into skin pores & lighting
        pCtx.globalCompositeOperation = 'multiply';
        pCtx.globalAlpha = 0.78 * fade;
        pCtx.drawImage(this.fxKiss, -kw * 0.5, -kh * 0.5, kw, kh);

        // Light satin glaze pass gives subtle velvety crimson richness
        pCtx.globalCompositeOperation = 'source-atop';
        pCtx.globalAlpha = 0.34 * fade;
        pCtx.drawImage(this.fxKiss, -kw * 0.5, -kh * 0.5, kw, kh);
        pCtx.restore();
      }
    }

    // 7) Woven fabric band-aids locked to nose/cheek landmarks after heal
    for (const ba of this.bandaids) {
      if (ba.anchor === 'nose') {
        this._drawBandAid(pCtx, lm.nose[0] * pw, lm.nose[1] * ph - eyeDist * 0.14, ba.rot, eyeDist * 0.56, eyeDist * 0.19);
      } else if (ba.anchor === 'leftCheek') {
        this._drawBandAid(pCtx, lm.le[0] * pw - eyeDist * 0.22, lm.nose[1] * ph + eyeDist * 0.14, ba.rot, eyeDist * 0.50 * ba.scale, eyeDist * 0.18 * ba.scale);
      } else {
        this._drawBandAid(pCtx, lm.re[0] * pw + eyeDist * 0.22, lm.nose[1] * ph + eyeDist * 0.14, -ba.rot, eyeDist * 0.50 * ba.scale, eyeDist * 0.18 * ba.scale);
      }
    }

    // 6.5) Knocked-out upper-front tooth gap on open-mouth teeth frames only
    if (this.toothBroken && this.fadeT > 0.35) {
      const curLm = this.landmarks[this.currFrame];
      if (curLm && Array.isArray(curLm.tooth) && curLm.tooth.length >= 3) {
        const tx = curLm.tooth[0] * pw;
        const ty = curLm.tooth[1] * ph;
        const tr = curLm.tooth[2];
        const gw = Math.max(2.5, tr * pw * 1.15);
        const gh = Math.max(3.2, tr * ph * 1.38);
        pCtx.save();
        pCtx.globalCompositeOperation = 'source-atop';
        pCtx.fillStyle = 'rgba(22, 8, 10, 0.90)';
        pCtx.beginPath();
        pCtx.roundRect(tx - gw * 0.5, ty - gh * 0.5, gw, gh, 1.8);
        pCtx.fill();
        pCtx.restore();
      }
    }

    // 6.7) Wet-skin sheen & photorealistic 3D refracting water beads clipped strictly inside silhouette!
    if (this.wetLevel > 0.04) {
      const wa = clamp(this.wetLevel, 0, 1);
      pCtx.save();
      pCtx.globalCompositeOperation = 'source-atop';
      const wetZones = [
        [lm.nose[0] * pw, Math.min(lm.le[1], lm.re[1]) * ph - eyeDist * 0.48, eyeDist * 0.62, eyeDist * 0.24, 0.14],
        [lm.nose[0] * pw, (lm.le[1] + lm.nose[1]) * 0.5 * ph, eyeDist * 0.10, eyeDist * 0.34, 0.16],
        [lm.le[0] * pw - eyeDist * 0.14, lm.nose[1] * ph + eyeDist * 0.06, eyeDist * 0.28, eyeDist * 0.18, 0.11],
        [lm.re[0] * pw + eyeDist * 0.14, lm.nose[1] * ph + eyeDist * 0.06, eyeDist * 0.28, eyeDist * 0.18, 0.11],
      ];
      for (const [wx, wy, rx, ry, peak] of wetZones) {
        pCtx.save();
        pCtx.translate(wx, wy);
        pCtx.scale(rx, ry);
        const wg = pCtx.createRadialGradient(0, 0, 0.05, 0, 0, 1);
        wg.addColorStop(0, `rgba(232, 248, 255, ${(peak * wa).toFixed(3)})`);
        wg.addColorStop(1, 'rgba(232, 248, 255, 0)');
        pCtx.fillStyle = wg;
        pCtx.beginPath();
        pCtx.arc(0, 0, 1, 0, Math.PI * 2);
        pCtx.fill();
        pCtx.restore();
      }
      pCtx.restore();
    }

    if (this.waterDrops.length > 0) {
      pCtx.save();
      pCtx.globalCompositeOperation = 'source-atop';
      for (const wd of this.waterDrops) {
        const lifeT = clamp(wd.age / wd.life, 0, 1);
        const fade = lifeT > 0.72 ? clamp((1 - lifeT) / 0.28, 0, 1) : Math.min(1, wd.age / 0.08);
        if (fade <= 0.02) continue;
        const wob = Math.sin(this.time * 3.8 + wd.wobblePhase) * 0.6;
        const dx = wd.u * pw + wob;
        const dy = wd.v * ph;
        const r = wd.r * (pw / 390); // match crisp natural screen scale

        pCtx.save();
        pCtx.globalAlpha = fade;

        // Faint damp trickle trail behind moving drop
        if (wd.speed > 0.02 && wd.age > 0.12) {
          const tl = Math.min(wd.trailLen * (pw / 390), wd.speed * wd.age * ph);
          const tg = pCtx.createLinearGradient(dx, dy - tl, dx, dy);
          tg.addColorStop(0, 'rgba(225, 245, 255, 0)');
          tg.addColorStop(1, 'rgba(225, 245, 255, 0.14)');
          pCtx.strokeStyle = tg;
          pCtx.lineWidth = Math.max(0.8, r * 0.78);
          pCtx.lineCap = 'round';
          pCtx.beginPath();
          pCtx.moveTo(dx, dy - tl);
          pCtx.lineTo(dx, dy - r * 0.4);
          pCtx.stroke();
        }

        // Soft contact shadow directly underneath bead
        pCtx.fillStyle = 'rgba(18, 10, 14, 0.28)';
        pCtx.beginPath();
        pCtx.ellipse(dx, dy + r * 0.48 + 1.1, r * 0.88, r * 0.44, 0, 0, Math.PI * 2);
        pCtx.fill();

        // Teardrop refractive silhouette (clear center -> luminous caustic crescent bottom)
        const dg = pCtx.createLinearGradient(dx, dy - r * 1.25, dx, dy + r * 0.95);
        dg.addColorStop(0, 'rgba(190, 224, 245, 0.14)');
        dg.addColorStop(0.62, 'rgba(210, 238, 255, 0.24)');
        dg.addColorStop(1, 'rgba(242, 252, 255, 0.56)');
        pCtx.fillStyle = dg;
        pCtx.strokeStyle = 'rgba(225, 245, 255, 0.38)';
        pCtx.lineWidth = 0.65;
        pCtx.beginPath();
        pCtx.moveTo(dx, dy - r * 1.28);
        pCtx.bezierCurveTo(dx + r * 0.96, dy - r * 0.25, dx + r * 0.94, dy + r * 0.96, dx, dy + r * 0.98);
        pCtx.bezierCurveTo(dx - r * 0.94, dy + r * 0.96, dx - r * 0.96, dy - r * 0.25, dx, dy - r * 1.28);
        pCtx.closePath();
        pCtx.fill();
        pCtx.stroke();

        // Crisp pinpoint specular highlight top-left
        pCtx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        pCtx.beginPath();
        pCtx.arc(dx - r * 0.30, dy - r * 0.22, Math.max(0.65, r * 0.26), 0, Math.PI * 2);
        pCtx.fill();

        pCtx.restore();
      }
      pCtx.restore();
    }

    // Clean silhouette clip to active frame alpha
    if (!useNeck) {
      pCtx.globalCompositeOperation = 'destination-in';
      pCtx.globalAlpha = 1;
      pCtx.drawImage(imgCurr, 0, 0, pw, ph);
    }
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

    // Skip 160-triangle mesh whenever undeformed -> ZERO diagonal grid seams on shirt/face!
    let maxDisp = 0;
    for (const vt of this.verts) {
      const m = Math.abs(vt.dx) + Math.abs(vt.dy);
      if (m > maxDisp) maxDisp = m;
    }
    if (!this.pinch && !this.neckActive && maxDisp < 0.0028) {
      ctx.drawImage(img, baseLeft, baseTop, this.drawW, this.drawH);
      ctx.restore();
      return;
    }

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
    // Expand ONLY the clip polygon outward by 0.85px from centroid to eliminate diagonal mesh seams
    const cx = (x0 + x1 + x2) / 3;
    const cy = (y0 + y1 + y2) / 3;
    const expand = (x, y) => {
      const dx = x - cx;
      const dy = y - cy;
      const l = Math.hypot(dx, dy) || 1;
      return [x + (dx / l) * 0.85, y + (dy / l) * 0.85];
    };
    const [ex0, ey0] = expand(x0, y0);
    const [ex1, ey1] = expand(x1, y1);
    const [ex2, ey2] = expand(x2, y2);

    ctx.beginPath();
    ctx.moveTo(ex0, ey0);
    ctx.lineTo(ex1, ey1);
    ctx.lineTo(ex2, ey2);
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
        this.dizzyIdx = (this.dizzyIdx + 1) % KO_LOOP.length;
        const st = KO_LOOP[this.dizzyIdx];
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
          if (st.frame !== this.currFrame) this._transitionTo(st.frame, st.fade);
          if (st.onEnter === 'hii') {
            this.recoilVy -= 14;
            this._sayEntry(HII_QUOTE, true);
          }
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
            if (Math.random() > 0.5 && !this._isVoicePlaying()) this._sayPool(QUOTES.beg);
          } else {
            this._playAnim('blink');
          }
          this.idleActionTimer = 2.0 + Math.random() * 1.8;
        }
      }
    }

    // Playful idle taunt speech bubbles while waiting with healthy HP
    if (!this.ko && !this.pinch && !this.dragTooth && this.spritesReady && this.hp > 35) {
      this.idleTauntTimer -= dt;
      if (this.idleTauntTimer <= 0) {
        this.idleTauntTimer = 7.5 + Math.random() * 4.5;
        if (this.animQueue.length === 0) {
          this._playAnim('smirk');
        }
        if (!this._isVoicePlaying()) this._sayPool(QUOTES.idleTaunt, true);
      }
    }

    this.wetLevel = Math.max(0, this.wetLevel - dt * 0.08);

    // Whole-body recoil springs + subtle breathing (calm unconscious breathing when KO)
    const breath = this.ko
      ? Math.sin(this.time * 1.45) * 0.008
      : Math.sin(this.time * (this.hp < 40 ? 4.3 : 1.9)) * (this.hp < 40 ? 0.012 : 0.004);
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

    // Continuous springy separate-head gırtlak joint + RealVisXL hair-pull progression
    if (this.neckActive) {
      const k = this.hairGrab ? 210 : 165;
      const dmp = this.hairGrab ? 22 : 11.5;

      this.neckVx += (k * (this.neckTargetX - this.neckX) - dmp * this.neckVx) * dt;
      this.neckVy += (k * (this.neckTargetY - this.neckY) - dmp * this.neckVy) * dt;
      this.neckX = clamp(this.neckX + this.neckVx * dt, -1, 1);
      this.neckY = clamp(this.neckY + this.neckVy * dt, -1, 1);

      this.neckAngleV += (k * (this.neckTargetAngle - this.neckAngle) - dmp * this.neckAngleV) * dt;
      this.neckAngle = clamp(this.neckAngle + this.neckAngleV * dt, -0.28, 0.28);

      this.headOffVx += (k * (this.headTargetOffX - this.headOffX) - dmp * this.headOffVx) * dt;
      this.headOffVy += (k * (this.headTargetOffY - this.headOffY) - dmp * this.headOffVy) * dt;
      this.headOffX = clamp(this.headOffX + this.headOffVx * dt, -0.026, 0.026);
      this.headOffY = clamp(this.headOffY + this.headOffVy * dt, -0.044, 0.016);

      const hk = this.hairGrab ? 230 : 250;
      const hdmp = this.hairGrab ? 24 : 18;
      this.hairPullAmtV += (hk * (this.hairPullTargetAmt - this.hairPullAmt) - hdmp * this.hairPullAmtV) * dt;
      this.hairPullAmt = clamp(this.hairPullAmt + this.hairPullAmtV * dt, 0, 1.08);

      if (this.hairGrab) {
        const targetFlinch = clamp(0.30 + this.hairPullAmt * 0.68, 0, 1);
        this.hairFlinch = lerp(this.hairFlinch, targetFlinch, 1 - Math.exp(-12 * dt));
      } else {
        this.hairFlinch = lerp(this.hairFlinch, 0, 1 - Math.exp(-7.5 * dt));
        if (this.hairFlinch < 0.01) this.hairFlinch = 0;
      }

      const posSettled =
        Math.hypot(this.neckX, this.neckY) < 0.008 &&
        Math.abs(this.neckAngle) < 0.006 &&
        Math.hypot(this.headOffX, this.headOffY) < 0.003 &&
        this.hairPullAmt < 0.015;
      const velSettled =
        Math.hypot(this.neckVx, this.neckVy) < 0.03 &&
        Math.abs(this.neckAngleV) < 0.03 &&
        Math.hypot(this.headOffVx, this.headOffVy) < 0.03 &&
        Math.abs(this.hairPullAmtV) < 0.04;

      if (!this.hairGrab && posSettled && velSettled) {
        this.neckX = 0;
        this.neckY = 0;
        this.neckVx = 0;
        this.neckVy = 0;
        this.neckAngle = 0;
        this.neckAngleV = 0;
        this.headOffX = 0;
        this.headOffY = 0;
        this.headOffVx = 0;
        this.headOffVy = 0;
        this.hairPullAmt = 0;
        this.hairPullAmtV = 0;
        this.hairFlinch = 0;
        this.neckCurR = 3;
        this.neckCurC = 4;
        this.neckActive = false;
      }
    } else if (this.hairFlinch > 0) {
      this.hairFlinch = lerp(this.hairFlinch, 0, 1 - Math.exp(-7.5 * dt));
      if (this.hairFlinch < 0.01) this.hairFlinch = 0;
    }
    if (this.flinchEmoteTimer > 0) {
      this.flinchEmoteTimer = Math.max(0, this.flinchEmoteTimer - dt);
    }

    // Soft-mesh vertex springs ONLY for cheek-pinch & punch recoil (ZERO stretching during hair-pull!)
    const pPull = this.pinch
      ? {
          dx: clamp((this.pinch.curX - this.pinch.startX) / this.drawW, -0.26, 0.26),
          dy: clamp((this.pinch.curY - this.pinch.startY) / this.drawH, -0.22, 0.22),
        }
      : null;

    if (pPull) {
      this.recoilRot = lerp(this.recoilRot, pPull.dx * 0.42, 1 - Math.exp(-10 * dt));
    }

    for (const vt of this.verts) {
      if (this.neckActive && !this.pinch) {
        vt.dx = 0;
        vt.dy = 0;
        vt.vx = 0;
        vt.vy = 0;
        continue;
      }
      let tx = 0;
      let ty = 0;
      if (this.pinch && pPull) {
        const d = Math.hypot(vt.u - this.pinch.u, vt.v - this.pinch.v);
        if (d < 0.36) {
          const w = Math.pow(1 - d / 0.36, 1.35);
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
    // Defensive DPR transform reset guarantees zero 2/3-scale clipping on mobile/resize
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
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
      if (this.neckActive && this.headReady) {
        this._drawSeparateHeadRig(ctx);
        if (this.flinchEmoteTimer > 0) {
          this._drawFlinchEmote(ctx);
        }
      } else {
        this._drawMeshSprite(ctx, this.portraitCanvas);
      }
      this._drawAccessories(ctx);
      if (this.dizzyEffectTimer > 0) {
        this.dizzyEffectTimer = Math.max(0, this.dizzyEffectTimer - dt);
        this._drawDizzyStars(ctx);
      }
    }
    this._updateFlyingAccessories(ctx, dt);

    // Delicate individual falling hair strands
    for (let i = this.fallingHairs.length - 1; i >= 0; i--) {
      const fh = this.fallingHairs[i];
      fh.age += dt;
      if (fh.age >= fh.life || fh.y > this.height + 60) {
        this.fallingHairs.splice(i, 1);
        continue;
      }
      fh.vy += 38 * dt;
      fh.vx *= Math.pow(0.28, dt);
      fh.vy *= Math.pow(0.62, dt);
      fh.x += (fh.vx + Math.sin(this.time * 2.7 + fh.phase) * 26) * dt;
      fh.y += fh.vy * dt;
      fh.rot += fh.vrot * dt;
      const alpha = fh.age > fh.life - 0.85 ? clamp((fh.life - fh.age) / 0.85, 0, 1) : 0.92;
      ctx.save();
      ctx.translate(fh.x, fh.y);
      ctx.rotate(fh.rot);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = fh.color;
      ctx.lineWidth = fh.lw;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-fh.len * 0.5, 0);
      ctx.quadraticCurveTo(0, fh.curve, fh.len * 0.5, 0);
      ctx.stroke();
      ctx.restore();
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

    // Age & prune landmark-anchored lipstick kiss decals (rendered inside _composePortrait!)
    for (let i = this.kissMarks.length - 1; i >= 0; i--) {
      const km = this.kissMarks[i];
      km.age += dt;
      if (km.age >= km.life) {
        this.kissMarks.splice(i, 1);
      }
    }

    // Update trickling water droplet physics (rendered clipped inside _composePortrait!)
    for (let i = this.waterDrops.length - 1; i >= 0; i--) {
      const wd = this.waterDrops[i];
      wd.age += dt;
      wd.v += wd.speed * dt;
      if (wd.age >= wd.life || wd.v > 0.96) {
        this.waterDrops.splice(i, 1);
      }
    }

    // Nano Banana photorealistic water splash crown bursts
    for (let i = this.waterBurstAnims.length - 1; i >= 0; i--) {
      const wb = this.waterBurstAnims[i];
      wb.age += dt;
      if (wb.age >= wb.life) {
        this.waterBurstAnims.splice(i, 1);
        continue;
      }
      if (!this.fxWaterSplash) continue;
      const t = wb.age / wb.life;
      const ease = 1 - Math.pow(1 - t, 3);
      const sc = lerp(wb.startScale, wb.endScale, ease);
      const alpha = t < 0.14 ? t / 0.14 : Math.max(0, 1 - (t - 0.14) / 0.86);
      const sz = wb.size * sc;
      ctx.save();
      ctx.globalAlpha = alpha * 0.88;
      ctx.translate(wb.x, wb.y + 24 * t);
      ctx.rotate(wb.rot);
      ctx.drawImage(this.fxWaterSplash, -sz * 0.5, -sz * 0.5, sz, sz);
      ctx.restore();
    }

    // Velocity-aligned liquid splash streaks
    for (let i = this.waterSplashes.length - 1; i >= 0; i--) {
      const sp = this.waterSplashes[i];
      sp.age += dt;
      if (sp.age >= sp.life) {
        this.waterSplashes.splice(i, 1);
        continue;
      }
      sp.vy += 520 * dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      const spd = Math.hypot(sp.vx, sp.vy);
      const len = clamp(spd * 0.030, sp.r * 1.8, 17);
      const ang = Math.atan2(sp.vy, sp.vx);
      const alpha = (1 - sp.age / sp.life) * 0.72;
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(ang);
      ctx.globalAlpha = alpha;
      const lg = ctx.createLinearGradient(-len, 0, sp.r, 0);
      lg.addColorStop(0, 'rgba(170, 214, 240, 0)');
      lg.addColorStop(0.55, 'rgba(188, 226, 248, 0.44)');
      lg.addColorStop(1, 'rgba(242, 250, 255, 0.78)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.quadraticCurveTo(-len * 0.25, -sp.r, sp.r, 0);
      ctx.quadraticCurveTo(-len * 0.25, sp.r, -len, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Subtle slow rising unconscious Z / z wisps above slumped forehead when KO
    if (this.ko && this.spritesReady) {
      const headPt = this._uvToScreen(0.56, 0.20);
      for (let i = 0; i < 3; i++) {
        const phase = (this.time * 0.42 + i / 3) % 1;
        const zx = headPt.x + i * 10 + Math.sin(phase * Math.PI * 2 + i) * 9;
        const zy = headPt.y - phase * 62;
        const zAlpha = Math.sin(phase * Math.PI) * 0.68;
        const zSize = Math.round(13 + phase * 11);
        ctx.save();
        ctx.globalAlpha = zAlpha;
        ctx.font = `600 italic ${zSize}px "Cormorant Garamond", serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#f6e7dc';
        ctx.fillText(i === 1 ? 'z' : 'Z', zx, zy);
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

    // Organic tossed water sheet & scattered ballistic droplets (replaces laser beam)
    for (let i = this.waterStreams.length - 1; i >= 0; i--) {
      const ws = this.waterStreams[i];
      ws.t += dt / ws.dur;
      if (ws.t >= 0.96 && !ws.hitDone) {
        ws.hitDone = true;
        this._onWaterHit(ws.tx, ws.ty);
      }
      if (ws.t >= 1.18) {
        this.waterStreams.splice(i, 1);
        continue;
      }
      const arcPt = (tt, d) => {
        const ox = d ? d.ox : 0;
        const oy = d ? d.oy : 0;
        const dx = d ? d.dx : 0;
        const dy = d ? d.dy : 0;
        const h = d ? d.arcH : ws.arcH;
        return {
          x: lerp(ws.sx + ox, ws.tx + dx, tt),
          y: lerp(ws.sy + oy, ws.ty + dy, tt) - Math.sin(tt * Math.PI) * h,
        };
      };

      const mainT = clamp(ws.t, 0, 1);
      const cur = arcPt(mainT, null);
      const prev = arcPt(Math.max(0, mainT - 0.04), null);
      const dirAng = Math.atan2(cur.y - prev.y, cur.x - prev.x);

      // Trailing misty break-up droplets behind the thrown water sheet
      if (mainT > 0.04 && mainT < 0.94 && Math.random() > 0.2) {
        this.waterSplashes.push({
          x: cur.x + (Math.random() - 0.5) * 26,
          y: cur.y + (Math.random() - 0.5) * 22,
          vx: (ws.tx - ws.sx) * (0.28 + Math.random() * 0.2) + (Math.random() - 0.5) * 75,
          vy: -65 + (Math.random() - 0.5) * 75,
          r: 1.3 + Math.random() * 1.9,
          age: 0,
          life: 0.30 + Math.random() * 0.20,
        });
      }

      // Soft translucent flying water sheet using real splash texture stretched along trajectory
      if (this.fxWaterSplash && ws.t <= 0.99) {
        const sheetAlpha =
          mainT < 0.12
            ? mainT / 0.12
            : mainT > 0.85
            ? (1 - mainT) / 0.15
            : 1;
        const sheetSize = lerp(58, 128, mainT);
        ctx.save();
        ctx.translate(cur.x, cur.y);
        ctx.rotate(dirAng + ws.rotOffset * 0.4);
        ctx.scale(1.18, 0.52);
        ctx.globalAlpha = clamp(sheetAlpha, 0, 1) * 0.72;
        ctx.drawImage(
          this.fxWaterSplash,
          -sheetSize * 0.5,
          -sheetSize * 0.5,
          sheetSize,
          sheetSize
        );
        ctx.restore();
      }

      // Independent glass-like ballistic droplets fanning outward
      ctx.save();
      for (let d = 0; d < ws.droplets.length; d++) {
        const dr = ws.droplets[d];
        const dtNorm = ws.t - dr.delay;
        if (dtNorm <= 0 || dtNorm >= 1) continue;
        const p = arcPt(dtNorm, dr);
        const p0 = arcPt(Math.max(0, dtNorm - 0.03), dr);
        const ang = Math.atan2(p.y - p0.y, p.x - p0.x);
        const fade = dtNorm < 0.08 ? dtNorm / 0.08 : 1 - Math.pow(dtNorm, 3) * 0.35;
        const r = dr.size * (0.78 + dtNorm * 0.34);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(ang);
        ctx.globalAlpha = dr.alpha * fade;
        // Soft water body with cool refraction rim (no neon white core)
        ctx.fillStyle = 'rgba(182, 224, 246, 0.62)';
        ctx.strokeStyle = 'rgba(118, 168, 202, 0.45)';
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * dr.stretch * 0.5, r * 0.56, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Tiny specular glint on upper edge
        ctx.fillStyle = 'rgba(248, 253, 255, 0.78)';
        ctx.beginPath();
        ctx.arc(r * 0.18, -r * 0.16, Math.max(0.8, r * 0.2), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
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
      if (pr.type === 'pillow' && this.fxPillow) {
        const sz = pr.size * 1.18;
        ctx.shadowColor = 'rgba(18, 6, 12, 0.34)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 5;
        ctx.drawImage(this.fxPillow, -sz * 0.5, -sz * 0.5, sz, sz);
      } else {
        ctx.font = `${pr.size}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pr.emoji, 0, 0);
      }
      ctx.restore();
    }

    // Pulsing dashed ivory drop target over mouth while dragging a fallen tooth
    if (this.dragTooth && this.spritesReady) {
      const mPt = this._getMouthScreenPos();
      const pulse = 1 + Math.sin(this.time * 10) * 0.1;
      ctx.save();
      ctx.translate(mPt.x, mPt.y);
      ctx.strokeStyle = 'rgba(255, 248, 224, 0.78)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([6, 5]);
      ctx.lineDashOffset = -this.time * 24;
      ctx.beginPath();
      ctx.arc(0, 0, 28 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Persistent fallen teeth: fly -> bounce & stay on ground -> drag/tap to reattach!
    const toothFloorY = this._getToothFloorY();
    const { minX: toothMinX, maxX: toothMaxX } = this._getToothBoundsX();
    for (let i = this.flyingTeeth.length - 1; i >= 0; i--) {
      const ft = this.flyingTeeth[i];
      ft.age += dt;
      let drawScale = 1;

      if (ft.state === 'fly') {
        ft.vy += 920 * dt;
        ft.x += ft.vx * dt;
        ft.y += ft.vy * dt;
        ft.rot += ft.vrot * dt;

        // Horizontal bounce inside visible bounds (avoid left/right tool docks)
        if (ft.x < toothMinX) {
          ft.x = toothMinX;
          ft.vx = Math.abs(ft.vx) * 0.62;
        } else if (ft.x > toothMaxX) {
          ft.x = toothMaxX;
          ft.vx = -Math.abs(ft.vx) * 0.62;
        }

        if (ft.y >= toothFloorY && ft.vy > 0) {
          ft.y = toothFloorY;
          if (ft.bounces < 1) {
            ft.vy = -ft.vy * 0.42;
            ft.vx *= 0.72;
            ft.vrot *= 0.55;
            ft.bounces += 1;
          } else {
            ft.vy = 0;
            ft.vx = 0;
            ft.vrot = 0;
            ft.state = 'ground';
            this._maybeShowToothHint();
          }
        }
      } else if (ft.state === 'ground') {
        ft.x = clamp(ft.x, toothMinX, toothMaxX);
        ft.y = toothFloorY;
      } else if (ft.state === 'drag') {
        drawScale = 1.18;
      } else if (ft.state === 'snap') {
        ft.snapT = Math.min(1, ft.snapT + dt / ft.snapDur);
        const t = easeOutCubic(ft.snapT);
        const mPt = this._getMouthScreenPos();
        ft.x = lerp(ft.sx, mPt.x, t);
        ft.y = lerp(ft.sy, mPt.y, t) - Math.sin(ft.snapT * Math.PI) * 58;
        ft.rot = lerp(ft.rot, 0, Math.min(1, dt * 14));
        drawScale = lerp(1.12, 0.55, t);
        if (ft.snapT >= 1) {
          this._reattachTooth(ft);
          continue;
        }
      }

      const s = ft.size * drawScale;
      if (ft.state === 'ground') {
        // Soft floor shadow
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
        ctx.beginPath();
        ctx.ellipse(ft.x, ft.y + s * 0.56, s * 0.62, s * 0.18, 0, 0, Math.PI * 2);
        ctx.fill();
        // Subtle pulsing warm-ivory ring so user knows the fallen tooth is interactive
        const ringPulse = 0.5 + 0.5 * Math.sin(this.time * 4.5 + i);
        ctx.strokeStyle = `rgba(255, 245, 214, ${0.28 + ringPulse * 0.42})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(ft.x, ft.y, s * (0.95 + ringPulse * 0.25), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (ft.state === 'drag') {
        ctx.save();
        const g = ctx.createRadialGradient(ft.x, ft.y, 2, ft.x, ft.y, s * 1.45);
        g.addColorStop(0, 'rgba(255, 244, 210, 0.48)');
        g.addColorStop(1, 'rgba(255, 244, 210, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ft.x, ft.y, s * 1.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(ft.x, ft.y);
      ctx.rotate(ft.rot);
      // Glossy ivory crown with slightly jagged broken root edge
      ctx.fillStyle = '#faf6ee';
      ctx.strokeStyle = 'rgba(130, 108, 92, 0.55)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(-s * 0.42, -s * 0.34);
      ctx.lineTo(-s * 0.14, -s * 0.52);
      ctx.lineTo(s * 0.08, -s * 0.36);
      ctx.lineTo(s * 0.32, -s * 0.50);
      ctx.lineTo(s * 0.44, -s * 0.24);
      ctx.quadraticCurveTo(s * 0.48, s * 0.44, s * 0.18, s * 0.52);
      ctx.lineTo(-s * 0.18, s * 0.52);
      ctx.quadraticCurveTo(-s * 0.48, s * 0.44, -s * 0.42, -s * 0.34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Subtle specular shine on enamel
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.beginPath();
      ctx.ellipse(-s * 0.14, s * 0.12, s * 0.12, s * 0.24, -0.2, 0, Math.PI * 2);
      ctx.fill();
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
      f.vy += 42 * dt;
      f.vx *= Math.pow(0.32, dt);
      f.vy *= Math.pow(0.72, dt);
      f.x += (f.vx + Math.sin(this.time * 3.1 + f.rot) * 32) * dt;
      f.y += f.vy * dt;
      f.rot += (f.vrot + Math.cos(this.time * 2.4 + f.age * 2) * 0.6) * dt;
      const t = f.age / f.life;
      const alpha = t > 0.68 ? Math.max(0, 1 - (t - 0.68) / 0.32) : 1;
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.globalAlpha = alpha * 0.96;
      if (this.fxFeather) {
        ctx.drawImage(this.fxFeather, -f.size * 0.5, -f.size * 0.5, f.size, f.size);
      } else {
        ctx.fillStyle = 'rgba(255, 252, 248, 0.9)';
        ctx.beginPath();
        ctx.ellipse(0, 0, f.size * 0.5, f.size * 0.17, 0, 0, Math.PI * 2);
        ctx.fill();
      }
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

  // ================================================================
  // Paket 1: Secret Achievements (Names Only), Toast & Certificate
  // ================================================================
  _formatStatsLine() {
    return `${this.stats.slaps} tokat · ${this.stats.kisses} öpücük · ${this.stats.teethBroken} diş`;
  }

  _unlockAchievement(id) {
    if (this.unlocked.has(id)) return;
    const ach = ACHIEVEMENTS.find((a) => a.id === id);
    if (!ach) return;
    this.unlocked.add(id);
    if (this.achCountEl) {
      this.achCountEl.textContent = `${this.unlocked.size}/${ACHIEVEMENTS.length}`;
    }
    if (this.achBtn && this.unlocked.size === ACHIEVEMENTS.length) {
      this.achBtn.classList.add('is-complete');
    }
    this._playFoley('achieve');
    this._queueToast(`🏆 ${ach.emoji} ${ach.title}`);
    if (this.achModal && !this.achModal.hidden) {
      this._renderAchievements();
    }
    if (this.unlocked.size === ACHIEVEMENTS.length && !this.certShown) {
      this.certShown = true;
      setTimeout(() => {
        if (this.running) this._showCertificate();
      }, 950);
    }
  }

  _queueToast(msg) {
    if (!this.toastEl) return;
    this.toastQueue.push(msg);
    if (!this.toastTimer) this._pumpToast();
  }

  _pumpToast() {
    if (!this.toastEl || this.toastQueue.length === 0) {
      this.toastTimer = null;
      return;
    }
    const msg = this.toastQueue.shift();
    this.toastEl.textContent = msg;
    this.toastEl.hidden = false;
    requestAnimationFrame(() => {
      this.toastEl.classList.add('is-visible');
    });
    this.toastTimer = setTimeout(() => {
      this.toastEl.classList.remove('is-visible');
      setTimeout(() => {
        if (this.toastQueue.length === 0) {
          this.toastEl.hidden = true;
          this.toastTimer = null;
        } else {
          this._pumpToast();
        }
      }, 280);
    }, 2200);
  }

  _renderAchievements() {
    if (!this.achListEl) return;
    this.achListEl.innerHTML = '';
    for (const ach of ACHIEVEMENTS) {
      const done = this.unlocked.has(ach.id);
      const li = document.createElement('li');
      li.className = `game-ach-item${done ? ' is-unlocked' : ''}`;
      li.innerHTML = `<span class="game-ach-item-left"><span>${done ? ach.emoji : '🔒'}</span><span>${ach.title}</span></span><span>${done ? '✓' : ''}</span>`;
      this.achListEl.appendChild(li);
    }
    if (this.achProgressEl) {
      this.achProgressEl.textContent = `${this.unlocked.size}/${ACHIEVEMENTS.length}`;
    }
    if (this.achStatsEl) {
      this.achStatsEl.textContent = this._formatStatsLine();
    }
  }

  _openAchievements() {
    if (!this.achModal) return;
    this._renderAchievements();
    this.achModal.hidden = false;
  }

  _showCertificate() {
    if (!this.certModal) return;
    if (this.certStatsEl) {
      this.certStatsEl.textContent = this._formatStatsLine();
    }
    this.certModal.hidden = false;
    for (let i = 0; i < 24; i++) {
      this.hearts.push({
        x: this.cx + (Math.random() - 0.5) * this.width * 0.72,
        y: this.cy + (Math.random() - 0.5) * 140,
        vx: (Math.random() - 0.5) * 80,
        vy: -(85 + Math.random() * 115),
        size: 11 + Math.random() * 11,
        age: 0,
        life: 1.8 + Math.random() * 0.8,
        color: i % 2 === 0 ? '#ffd89b' : '#ff8fa3',
      });
    }
  }

  // ================================================================
  // Paket 2: Shake-to-Dizzy (devicemotion)
  // ================================================================
  _attachShakeListener() {
    if (this._onDeviceMotion) return;
    this._onDeviceMotion = (e) => {
      if (!this.running || !this.spritesReady) return;
      const now = performance.now();
      if (now - this.lastShakeAt < 1800) return;
      const acc = e.acceleration;
      if (acc && acc.x != null && acc.y != null) {
        const mag = Math.hypot(acc.x, acc.y, acc.z || 0);
        if (mag > 17) {
          this.lastShakeAt = now;
          this.triggerShakeDizzy();
          return;
        }
      }
      const ag = e.accelerationIncludingGravity;
      if (ag && ag.x != null && ag.y != null) {
        if (this.lastAcc) {
          const delta = Math.hypot(ag.x - this.lastAcc.x, ag.y - this.lastAcc.y, (ag.z || 0) - this.lastAcc.z);
          if (delta > 22) {
            this.lastShakeAt = now;
            this.triggerShakeDizzy();
          }
        }
        this.lastAcc = { x: ag.x, y: ag.y, z: ag.z || 0 };
      }
    };
    window.addEventListener('devicemotion', this._onDeviceMotion, { passive: true });
  }

  _detachShakeListener() {
    if (!this._onDeviceMotion) return;
    window.removeEventListener('devicemotion', this._onDeviceMotion);
    this._onDeviceMotion = null;
    this.lastAcc = null;
  }

  triggerShakeDizzy() {
    if (!this.running || !this.spritesReady || this.ko) return;
    this.dizzyEffectTimer = 2.6;
    this._playAnim('dizzy', true);
    this._playFoley('dizzy');
    this.recoilVx += (Math.random() > 0.5 ? 1 : -1) * 190;
    this.recoilVrot += (Math.random() > 0.5 ? 1 : -1) * 2.4;
    this.shakeMag = Math.max(this.shakeMag, 10);
    // Bounce any grounded fallen teeth playfully
    for (const ft of this.flyingTeeth) {
      if (ft.state === 'ground') {
        ft.state = 'fly';
        ft.bounces = 0;
        ft.vy = -(195 + Math.random() * 65);
        ft.vx = (Math.random() - 0.5) * 120;
        ft.vrot = (Math.random() - 0.5) * 9;
      }
    }
    this._sayPoolIfQuiet(QUOTES.combo, 400);
  }

  _drawDizzyStars(ctx) {
    const lm = this._getLiveLmk();
    const pLe = this._uvToScreen(lm.le[0], lm.le[1]);
    const pRe = this._uvToScreen(lm.re[0], lm.re[1]);
    const eyeDist = Math.max(36, Math.hypot(pRe.x - pLe.x, pRe.y - pLe.y));
    const cx = (pLe.x + pRe.x) * 0.5;
    const cy = Math.min(pLe.y, pRe.y) - eyeDist * 1.12;
    const rx = eyeDist * 0.92;
    const ry = eyeDist * 0.24;
    const alpha = clamp(this.dizzyEffectTimer / 0.5, 0, 1);

    ctx.save();
    ctx.globalAlpha = alpha;
    for (let i = 0; i < 4; i++) {
      const a = this.time * 4.4 + (i * Math.PI) / 2;
      const sx = cx + Math.cos(a) * rx;
      const sy = cy + Math.sin(a) * ry;
      const sc = 0.72 + (Math.sin(a) + 1) * 0.22;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(sc, sc);
      ctx.fillStyle = i % 2 === 0 ? '#ffe07d' : '#fff6d1';
      ctx.strokeStyle = 'rgba(130, 82, 18, 0.5)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const r = k % 2 === 0 ? 10 : 4.2;
        const ka = (k * Math.PI) / 5 - Math.PI / 2;
        if (k === 0) ctx.moveTo(Math.cos(ka) * r, Math.sin(ka) * r);
        else ctx.lineTo(Math.cos(ka) * r, Math.sin(ka) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // ================================================================
  // Paket 3: Photorealistic Drag-Anywhere Accessories (Head & Shoulders)
  // ================================================================
  _getHeadFrame() {
    const lm = this._getLiveLmk();
    const pLe = this._uvToScreen(lm.le[0], lm.le[1]);
    const pRe = this._uvToScreen(lm.re[0], lm.re[1]);
    const eyeDist = Math.max(32, Math.hypot(pRe.x - pLe.x, pRe.y - pLe.y));
    const headAngle = Math.atan2(pRe.y - pLe.y, pRe.x - pLe.x);
    return {
      midX: (pLe.x + pRe.x) * 0.5,
      midY: (pLe.y + pRe.y) * 0.5,
      eyeDist,
      headAngle,
      cos: Math.cos(headAngle),
      sin: Math.sin(headAngle),
    };
  }

  _spawnAccessorySparkles(x, y) {
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 38 + Math.random() * 72;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 20,
        size: 2.2 + Math.random() * 2.4,
        color: i % 2 === 0 ? '#ffe59c' : '#ffb3c6',
        age: 0,
        life: 0.44 + Math.random() * 0.24,
      });
    }
  }

  _placeDefaultAccessory(kind) {
    const meta = ACCESSORY_META[kind];
    if (!meta) return;
    // Toggle off if already sitting untouched at default slot, else place/replace
    const existingIdx = this.placedAccessories.findIndex(
      (it) => it.kind === kind && it.isDefault
    );
    if (existingIdx !== -1) {
      this.placedAccessories.splice(existingIdx, 1);
      this._playFoley('dress');
      return;
    }
    const item = {
      kind,
      anchor: meta.defAnchor,
      lx: meta.defLx,
      ly: meta.defLy,
      rotOffset: meta.defRot,
      isDefault: true,
    };
    this.placedAccessories.push(item);
    if (this.placedAccessories.length > MAX_ACCESSORIES) {
      this.placedAccessories.shift();
    }
    this._playFoley('dress');
    const tf = this._getPlacedAccessoryScreen(item);
    if (tf) this._spawnAccessorySparkles(tf.x, tf.y);
  }

  _placeAccessoryAt(kind, sx, sy, existing = null) {
    const meta = ACCESSORY_META[kind];
    if (!meta) return;
    const uv = this._screenToUV(sx, sy);
    let item = existing;
    if (!item) {
      item = { kind, anchor: 'head', lx: 0, ly: 0, u: 0.5, v: 0.5, rotOffset: 0, isDefault: false };
      this.placedAccessories.push(item);
      if (this.placedAccessories.length > MAX_ACCESSORIES) {
        this.placedAccessories.shift();
      }
    }
    item.isDefault = false;

    if (uv.v >= 0.66) {
      // Shoulder / shirt / collar anchor — stays naturally pinned on torso!
      item.anchor = 'body';
      item.u = clamp(uv.u, 0.04, 0.96);
      item.v = clamp(uv.v, 0.66, 0.98);
      item.rotOffset = uv.u < 0.44 ? -0.14 : uv.u > 0.56 ? 0.14 : 0.0;
    } else {
      // Head / hair / face / ear anchor — rotates & tilts smoothly with landmarks!
      const hf = this._getHeadFrame();
      const dx = sx - hf.midX;
      const dy = sy - hf.midY;
      item.anchor = 'head';
      item.lx = (dx * hf.cos + dy * hf.sin) / hf.eyeDist;
      item.ly = (-dx * hf.sin + dy * hf.cos) / hf.eyeDist;
      item.rotOffset = kind === 'bow' || kind === 'flower' ? (item.lx >= 0 ? 0.14 : -0.14) : 0.0;
    }
    // Move to top draw order
    const idx = this.placedAccessories.indexOf(item);
    if (idx !== -1 && idx !== this.placedAccessories.length - 1) {
      this.placedAccessories.splice(idx, 1);
      this.placedAccessories.push(item);
    }
    this._playFoley('dress');
    this._spawnAccessorySparkles(sx, sy);
  }

  _getAccessorySize(kind, eyeDist) {
    const meta = ACCESSORY_META[kind];
    const img = this.accImgs[kind];
    const w = eyeDist * (meta ? meta.sizeMul : 1.0);
    const aspect = img && img.naturalWidth > 0 ? img.naturalHeight / img.naturalWidth : 0.72;
    return { w, h: w * aspect };
  }

  _getPlacedAccessoryScreen(item) {
    const hf = this._getHeadFrame();
    const { w, h } = this._getAccessorySize(item.kind, hf.eyeDist);
    if (item.anchor === 'body') {
      const pt = this._uvToScreen(item.u, item.v);
      return {
        x: pt.x,
        y: pt.y,
        rot: item.rotOffset + this.recoilRot * 0.35,
        w,
        h,
      };
    }
    return {
      x: hf.midX + (item.lx * hf.cos - item.ly * hf.sin) * hf.eyeDist,
      y: hf.midY + (item.lx * hf.sin + item.ly * hf.cos) * hf.eyeDist,
      rot: hf.headAngle + (item.rotOffset || 0),
      w,
      h,
    };
  }

  _drawAccessories(ctx) {
    for (const item of this.placedAccessories) {
      if (this.dragAcc && this.dragAcc.existing === item) continue;
      const img = this.accImgs[item.kind];
      if (!img) continue;
      const tf = this._getPlacedAccessoryScreen(item);
      ctx.save();
      ctx.translate(tf.x, tf.y);
      ctx.rotate(tf.rot);
      ctx.shadowColor = 'rgba(18, 6, 12, 0.34)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 5;
      ctx.drawImage(img, -tf.w * 0.5, -tf.h * 0.5, tf.w, tf.h);
      ctx.restore();
    }

    // Live floating preview while dragging from tray or repositioning
    if (this.dragAcc && (this.dragAcc.moved || !this.dragAcc.isNew)) {
      const img = this.accImgs[this.dragAcc.kind];
      if (img) {
        const hf = this._getHeadFrame();
        const { w, h } = this._getAccessorySize(this.dragAcc.kind, hf.eyeDist);
        ctx.save();
        ctx.translate(this.dragAcc.x, this.dragAcc.y);
        // Subtle champagne placement halo
        const g = ctx.createRadialGradient(0, 0, 6, 0, 0, Math.max(w, h) * 0.62);
        g.addColorStop(0, 'rgba(255, 224, 196, 0.30)');
        g.addColorStop(1, 'rgba(255, 224, 196, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(w, h) * 0.62, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowColor = 'rgba(18, 6, 12, 0.42)';
        ctx.shadowBlur = 16;
        ctx.shadowOffsetY = 8;
        ctx.scale(1.12, 1.12);
        ctx.drawImage(img, -w * 0.5, -h * 0.5, w, h);
        ctx.restore();
      }
    }
  }

  _knockOffAccessory(dirX = 1) {
    if (this.placedAccessories.length === 0) return;
    // Prefer knocking off a head-worn accessory first
    let idx = -1;
    for (let i = this.placedAccessories.length - 1; i >= 0; i--) {
      if (this.placedAccessories[i].anchor === 'head') {
        idx = i;
        break;
      }
    }
    if (idx === -1) return; // Shoulder pins stay cozy on shirt during slaps!
    const item = this.placedAccessories.splice(idx, 1)[0];
    const tf = this._getPlacedAccessoryScreen(item);
    this.flyingAccessories.push({
      kind: item.kind,
      x: tf.x,
      y: tf.y,
      vx: dirX * (150 + Math.random() * 110),
      vy: -(240 + Math.random() * 100),
      rot: tf.rot,
      vrot: dirX * (8 + Math.random() * 5),
      w: tf.w,
      h: tf.h,
      age: 0,
    });
  }

  _updateFlyingAccessories(ctx, dt) {
    for (let i = this.flyingAccessories.length - 1; i >= 0; i--) {
      const fa = this.flyingAccessories[i];
      fa.age += dt;
      fa.vy += 880 * dt;
      fa.x += fa.vx * dt;
      fa.y += fa.vy * dt;
      fa.rot += fa.vrot * dt;
      if (fa.y > this.height + 120 || fa.age > 2.2) {
        this.flyingAccessories.splice(i, 1);
        continue;
      }
      const img = this.accImgs[fa.kind];
      if (!img) continue;
      ctx.save();
      ctx.translate(fa.x, fa.y);
      ctx.rotate(fa.rot);
      ctx.drawImage(img, -fa.w * 0.5, -fa.h * 0.5, fa.w, fa.h);
      ctx.restore();
    }
  }

  // ================================================================
  // Paket 4 (Deneysel): Hafif Web Audio Foley Efektleri
  // Kaldırmak için en üstteki ENABLE_FOLEY_SFX = false yapılır.
  // ================================================================
  _getNoiseBuffer(ctx) {
    if (this.noiseBuf) return this.noiseBuf;
    const len = Math.floor(ctx.sampleRate * 0.45);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuf = buf;
    return buf;
  }

  _playFoley(kind) {
    if (!ENABLE_FOLEY_SFX) return;
    const ctx = this._getVoiceCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const makeNoise = (dur, filterType, freq, Q, peak) => {
      const src = ctx.createBufferSource();
      src.buffer = this._getNoiseBuffer(ctx);
      const flt = ctx.createBiquadFilter();
      flt.type = filterType;
      flt.frequency.setValueAtTime(freq, t);
      flt.Q.setValueAtTime(Q, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(ctx.destination);
      src.start(t);
      src.stop(t + dur + 0.02);
    };
    const makeTone = (type, f0, f1, dur, peak, offset = 0) => {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, t + offset);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + offset + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t + offset);
      g.gain.linearRampToValueAtTime(peak, t + offset + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + offset + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t + offset);
      osc.stop(t + offset + dur + 0.02);
    };
    try {
      if (kind === 'slap') {
        makeNoise(0.08, 'bandpass', 1450, 1.4, 0.055);
        makeTone('triangle', 190, 72, 0.07, 0.04);
      } else if (kind === 'heavy') {
        makeNoise(0.11, 'bandpass', 950, 1.1, 0.075);
        makeTone('triangle', 155, 48, 0.12, 0.065);
      } else if (kind === 'pillow') {
        makeNoise(0.14, 'lowpass', 520, 0.8, 0.055);
      } else if (kind === 'tomato') {
        makeNoise(0.13, 'bandpass', 680, 1.8, 0.055);
        makeTone('sine', 340, 110, 0.09, 0.03);
      } else if (kind === 'water') {
        makeNoise(0.28, 'bandpass', 1900, 0.9, 0.042);
      } else if (kind === 'toothCrack') {
        makeNoise(0.05, 'highpass', 2400, 1.0, 0.055);
        makeTone('square', 980, 320, 0.055, 0.025);
      } else if (kind === 'toothTick') {
        makeTone('sine', 960, 1480, 0.09, 0.032);
      } else if (kind === 'toothPop') {
        makeTone('sine', 520, 210, 0.12, 0.036);
      } else if (kind === 'kiss') {
        makeTone('sine', 380, 820, 0.07, 0.028);
        makeTone('sine', 640, 280, 0.08, 0.022, 0.05);
      } else if (kind === 'missile') {
        makeNoise(0.38, 'lowpass', 360, 0.7, 0.095);
        makeTone('sine', 120, 34, 0.34, 0.085);
      } else if (kind === 'dizzy') {
        makeTone('sine', 420, 680, 0.14, 0.022);
        makeTone('sine', 680, 390, 0.14, 0.022, 0.12);
      } else if (kind === 'dress') {
        makeTone('sine', 660, 990, 0.09, 0.024);
      } else if (kind === 'achieve') {
        makeTone('sine', 587.33, 587.33, 0.16, 0.026, 0);
        makeTone('sine', 739.99, 739.99, 0.16, 0.026, 0.07);
        makeTone('sine', 880.0, 880.0, 0.24, 0.028, 0.14);
      }
    } catch {
      // Safe silent fallback
    }
  }

  // ================================================================
  // Paket 5: Polaroid Hatıra Kartı & İlk Diş İpucu
  // ================================================================
  _maybeShowToothHint() {
    if (this.toothHintShown || !this.toothHintEl) return;
    this.toothHintShown = true;
    this.toothHintEl.hidden = false;
    if (this.toothHintTimer) clearTimeout(this.toothHintTimer);
    this.toothHintTimer = setTimeout(() => this._hideToothHint(), 3800);
  }

  _hideToothHint() {
    if (this.toothHintTimer) {
      clearTimeout(this.toothHintTimer);
      this.toothHintTimer = null;
    }
    if (this.toothHintEl) this.toothHintEl.hidden = true;
  }

  _openSnapshot() {
    if (!this.snapModal || !this.snapImg) return;
    const W = 720;
    const H = 880;
    const pad = 42;
    const photoW = W - pad * 2;
    const photoH = 650;

    const out = document.createElement('canvas');
    out.width = W;
    out.height = H;
    const c = out.getContext('2d');

    // Warm ivory Polaroid paper card
    c.fillStyle = '#fcf6ee';
    c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(180, 152, 128, 0.28)';
    c.lineWidth = 4;
    c.strokeRect(2, 2, W - 4, H - 4);

    // Velvet burgundy photo well
    const bg = c.createRadialGradient(
      W * 0.5, pad + photoH * 0.45, 40,
      W * 0.5, pad + photoH * 0.45, photoW * 0.72
    );
    bg.addColorStop(0, '#6e2c44');
    bg.addColorStop(0.65, '#2b1220');
    bg.addColorStop(1, '#140812');
    c.fillStyle = bg;
    c.fillRect(pad, pad, photoW, photoH);

    // Crop centered portrait region directly from live game canvas
    const srcW = Math.min(this.canvas.width, this.drawW * 1.18 * this.dpr);
    const srcH = Math.min(this.canvas.height, this.drawH * 1.24 * this.dpr);
    const srcX = clamp(this.cx * this.dpr - srcW * 0.5, 0, Math.max(0, this.canvas.width - srcW));
    const srcY = clamp(this.cy * this.dpr - srcH * 0.52, 0, Math.max(0, this.canvas.height - srcH));
    const scale = Math.min(photoW / Math.max(1, srcW), photoH / Math.max(1, srcH));
    const dw = srcW * scale;
    const dh = srcH * scale;
    c.save();
    c.beginPath();
    c.rect(pad, pad, photoW, photoH);
    c.clip();
    c.drawImage(this.canvas, srcX, srcY, srcW, srcH, pad + (photoW - dw) * 0.5, pad + (photoH - dh) * 0.5, dw, dh);
    c.restore();

    // Polaroid handwritten-style caption & stats
    c.fillStyle = '#2d1420';
    c.textAlign = 'center';
    c.font = 'italic 600 44px "Cormorant Garamond", Georgia, serif';
    c.fillText("Melike'nin Eseri 💅", W * 0.5, pad + photoH + 74);

    const dateStr = new Date().toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    c.fillStyle = '#6c4d59';
    c.font = '600 22px "Plus Jakarta Sans", sans-serif';
    c.fillText(`${dateStr} · ${this._formatStatsLine()}`, W * 0.5, pad + photoH + 118);

    const dataUrl = out.toDataURL('image/png');
    if (this.lastSnapUrl) {
      URL.revokeObjectURL(this.lastSnapUrl);
      this.lastSnapUrl = null;
    }
    this.snapImg.src = dataUrl;
    this.snapModal.hidden = false;

    out.toBlob((blob) => {
      this.lastSnapBlob = blob || null;
      if (blob) {
        this.lastSnapUrl = URL.createObjectURL(blob);
      }
    }, 'image/png');
  }

  async _saveSnapshot() {
    const fileName = 'melikenin-eseri.png';
    try {
      if (this.lastSnapBlob && navigator.canShare) {
        const file = new File([this.lastSnapBlob], fileName, { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: "Melike'nin Eseri 💅",
          });
          return;
        }
      }
    } catch {
      // User cancelled share or unsupported; fall back to download
    }
    const a = document.createElement('a');
    a.href = this.lastSnapUrl || this.snapImg.src;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
}
