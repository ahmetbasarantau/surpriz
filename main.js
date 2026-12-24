import { BouquetCanvas } from './bouquet.js?v=4';
import { MusicBoxAudio } from './audio.js?v=4';

const envelopeStage = document.getElementById('envelope-stage');
const envelopeBtn = document.getElementById('envelope-btn');
const unsealCta = document.getElementById('unseal-cta');

const bouquetStage = document.getElementById('bouquet-stage');
const poemCard = document.getElementById('poem-card');
const noteCloseBtn = document.getElementById('note-close-btn');
const tapHint = document.getElementById('tap-hint');

const toggleCardBtn = document.getElementById('toggle-card-btn');
const toggleCardLabel = document.getElementById('toggle-card-label');
const showerBtn = document.getElementById('shower-btn');
const audioBtn = document.getElementById('audio-btn');

const canvas = document.getElementById('bouquet-canvas');
const audio = new MusicBoxAudio();

let opened = false;
let noteOpen = false;
let interactedOnce = false;

// Live anchor reported by BouquetCanvas every frame
const noteAnchor = { x: window.innerWidth * 0.56, y: window.innerHeight * 0.62, rotDeg: 0, visible: false };

// Smooth animated state of the SINGLE real poem card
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

  return {
    x: w * 0.5,
    y: h - 78 - cardH * 0.5,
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
    // Tight follow when tucked onto the swaying bouquet; silky glide when flying to the side!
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
    } else {
      audio.playPetalChime();
    }
    if (!interactedOnce) {
      interactedOnce = true;
      tapHint.classList.add('is-faded');
    }
  },
  onSwipeRelease: () => {
    audio.playUnsealChord();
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

  if (noteOpen) {
    audio.playUnsealChord();
  } else {
    audio.playPetalChime();
  }
}

function openSurprise() {
  if (opened) return;
  opened = true;

  audio.setEnabled(true);
  updateAudioUi(true);
  audio.playUnsealChord();

  const rect = envelopeBtn.getBoundingClientRect();
  const sx = rect.left + rect.width * 0.5;
  const sy = rect.top + rect.height * 0.55;
  bouquet.spawnSealSparkles(sx, sy);
  bouquet.triggerOpeningPetalFall();

  envelopeStage.classList.add('is-opening');

  setTimeout(() => {
    envelopeStage.classList.add('is-leaving');
    bouquetStage.hidden = false;
    bouquet.startBloom();
    requestAnimationFrame(() => {
      bouquetStage.classList.add('is-visible');
    });

    setTimeout(() => {
      envelopeStage.style.display = 'none';
    }, 900);
  }, 540);
}

envelopeBtn.addEventListener('click', openSurprise);
unsealCta.addEventListener('click', openSurprise);

// Clicking the REAL miniature card tucked on the bouquet lifts & slides it to the side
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
  audio.playUnsealChord();
});

audioBtn.addEventListener('click', () => {
  const on = audio.toggle();
  updateAudioUi(on);
});

updateAudioUi(false);
