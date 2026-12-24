import { BouquetCanvas } from './bouquet.js?v=6';
import { MusicBoxAudio } from './audio.js?v=6';

const giftStage = document.getElementById('gift-stage');
const giftBtn = document.getElementById('gift-btn');
const bgMusic = document.getElementById('bg-music');
const actionBar = document.getElementById('action-bar');

const bouquetStage = document.getElementById('bouquet-stage');
const poemCard = document.getElementById('poem-card');
const noteCloseBtn = document.getElementById('note-close-btn');
const tapHint = document.getElementById('tap-hint');

const toggleCardBtn = document.getElementById('toggle-card-btn');
const toggleCardLabel = document.getElementById('toggle-card-label');
const showerBtn = document.getElementById('shower-btn');
const audioBtn = document.getElementById('audio-btn');

const canvas = document.getElementById('bouquet-canvas');
const audio = new MusicBoxAudio(bgMusic);

let opened = false;
let noteOpen = false;
let interactedOnce = false;

const noteAnchor = {
  x: window.innerWidth * 0.56,
  y: window.innerHeight * 0.62,
  rotDeg: 0,
  visible: false,
};

const cardAnim = {
  initialized: false,
  x: 0,
  y: 0,
  scale: 0.28,
  rot: -7,
  lastTs: performance.now(),
};

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function computeCardTarget() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const isDesktop = w >= 860;

  if (!noteOpen) {
    return {
      x: noteAnchor.x,
      y: noteAnchor.y,
      scale: isDesktop ? 0.3 : 0.27,
      rot: -7 + noteAnchor.rotDeg,
    };
  }

  const cardW = poemCard.offsetWidth || (isDesktop ? 390 : Math.min(w * 0.92, 396));
  const cardH = poemCard.offsetHeight || (isDesktop ? 320 : 230);

  if (isDesktop) {
    const rightPad = Math.max(28, Math.min(84, w * 0.06));
    return {
      x: w - cardW * 0.5 - rightPad,
      y: h * 0.49,
      scale: 1,
      rot: 0,
    };
  }

  // Dynamically seat expanded mobile card cleanly above the actual action bar
  // (respects iPhone 14 safe-area home bar and Safari address-bar height)
  const barTop = actionBar ? actionBar.getBoundingClientRect().top : h - 68;
  const bottomEdge = barTop > 100 ? barTop - 14 : h - 82;
  return {
    x: w * 0.5,
    y: bottomEdge - cardH * 0.5,
    scale: 1,
    rot: 0,
  };
}

function updateCardFrame(ts) {
  requestAnimationFrame(updateCardFrame);
  const dt = Math.min((ts - cardAnim.lastTs) / 1000, 0.05);
  cardAnim.lastTs = ts;

  if (!noteAnchor.visible && !noteOpen) {
    poemCard.classList.remove('is-visible');
    return;
  }

  const target = computeCardTarget();

  if (!cardAnim.initialized) {
    cardAnim.x = target.x;
    cardAnim.y = target.y;
    cardAnim.scale = target.scale;
    cardAnim.rot = target.rot;
    cardAnim.initialized = true;
  } else {
    const rate = noteOpen ? 7.2 : 9.4;
    const smooth = 1 - Math.exp(-rate * dt);
    cardAnim.x = lerp(cardAnim.x, target.x, smooth);
    cardAnim.y = lerp(cardAnim.y, target.y, smooth);
    cardAnim.scale = lerp(cardAnim.scale, target.scale, smooth);
    cardAnim.rot = lerp(cardAnim.rot, target.rot, smooth);
  }

  poemCard.classList.add('is-visible');
  poemCard.style.transform = `translate3d(${cardAnim.x.toFixed(1)}px, ${cardAnim.y.toFixed(
    1
  )}px, 0) translate(-50%, -50%) rotate(${cardAnim.rot.toFixed(2)}deg) scale(${cardAnim.scale.toFixed(
    4
  )})`;
}

const bouquet = new BouquetCanvas(canvas, {
  onBloomTap: (peonyIndex) => {
    if (typeof audio.playPeonyNote === 'function') {
      audio.playPeonyNote(peonyIndex);
    }
    if (!interactedOnce) {
      interactedOnce = true;
      tapHint.classList.add('is-faded');
    }
  },
  onSwipeRelease: () => {
    if (!interactedOnce) {
      interactedOnce = true;
      tapHint.classList.add('is-faded');
    }
  },
  onNoteAnchorUpdate: ({ x, y, rotDeg, visible }) => {
    noteAnchor.x = x;
    noteAnchor.y = y;
    noteAnchor.rotDeg = rotDeg;
    noteAnchor.visible = visible;
  },
});

requestAnimationFrame(updateCardFrame);

function updateAudioUi(on) {
  audioBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
  audioBtn.classList.toggle('is-playing', on);
  audioBtn.classList.toggle('is-muted', !on);
}

function setNoteState(open) {
  if (noteOpen === open) return;
  noteOpen = open;
  if (!interactedOnce) {
    interactedOnce = true;
    tapHint.classList.add('is-faded');
  }

  bouquet.setNoteExpanded(noteOpen);
  poemCard.classList.toggle('is-expanded', noteOpen);
  poemCard.classList.toggle('is-tucked', !noteOpen);
  poemCard.setAttribute('aria-expanded', noteOpen ? 'true' : 'false');
  poemCard.setAttribute('role', noteOpen ? 'article' : 'button');
  poemCard.tabIndex = noteOpen ? -1 : 0;

  toggleCardBtn.setAttribute('aria-pressed', noteOpen ? 'true' : 'false');
  toggleCardLabel.textContent = noteOpen ? 'Notu İliştir' : 'Notu Oku 💌';
}

function openGift() {
  if (opened) return;
  opened = true;

  // Start Nilüfer - Ta Uzak Yollardan synchronously inside the click gesture
  audio.startMusic();
  updateAudioUi(true);

  const rect = giftBtn.getBoundingClientRect();
  const sx = rect.left + rect.width * 0.5;
  const sy = rect.top + rect.height * 0.51;
  bouquet.spawnSealSparkles(sx, sy);
  bouquet.triggerOpeningPetalFall();

  giftStage.classList.add('is-opening');

  // Reveal the bouquet right as the golden candlelight beam surges out of the open box
  setTimeout(() => {
    bouquetStage.hidden = false;
    bouquet.startBloom();
    requestAnimationFrame(() => {
      bouquetStage.classList.add('is-visible');
    });
  }, 420);

  setTimeout(() => {
    giftStage.classList.add('is-leaving');
    setTimeout(() => {
      giftStage.style.display = 'none';
    }, 760);
  }, 620);
}

giftBtn.addEventListener('click', openGift);

poemCard.addEventListener('click', (e) => {
  e.stopPropagation();
  if (!noteOpen) {
    setNoteState(true);
  }
});

poemCard.addEventListener('keydown', (e) => {
  if (!noteOpen && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    setNoteState(true);
  }
});

noteCloseBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  setNoteState(false);
});

toggleCardBtn.addEventListener('click', () => {
  setNoteState(!noteOpen);
});

window.addEventListener('resize', () => {
  if (cardAnim.initialized) {
    const t = computeCardTarget();
    cardAnim.x = t.x;
    cardAnim.y = t.y;
    cardAnim.scale = t.scale;
    cardAnim.rot = t.rot;
  }
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && noteOpen) {
    setNoteState(false);
  }
});

showerBtn.addEventListener('click', () => {
  bouquet.triggerPetalShower();
});

audioBtn.addEventListener('click', () => {
  const on = audio.toggle();
  updateAudioUi(on);
});

updateAudioUi(false);
