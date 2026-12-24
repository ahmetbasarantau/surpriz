import { BouquetCanvas } from './bouquet.js';
import { MusicBoxAudio } from './audio.js';

const envelopeStage = document.getElementById('envelope-stage');
const envelopeBtn = document.getElementById('envelope-btn');
const unsealCta = document.getElementById('unseal-cta');

const bouquetStage = document.getElementById('bouquet-stage');
const attachedNoteBtn = document.getElementById('attached-note');
const noteOverlay = document.getElementById('note-overlay');
const poemCard = document.getElementById('poem-card');
const noteCloseBtn = document.getElementById('note-close-btn');
const poemLines = Array.from(document.querySelectorAll('.poem-line'));
const tapHint = document.getElementById('tap-hint');

const toggleCardBtn = document.getElementById('toggle-card-btn');
const toggleCardLabel = document.getElementById('toggle-card-label');
const showerBtn = document.getElementById('shower-btn');
const audioBtn = document.getElementById('audio-btn');

const canvas = document.getElementById('bouquet-canvas');
const audio = new MusicBoxAudio();

let opened = false;
let noteOpen = false;
let poemRevealedOnce = false;
let interactedOnce = false;
let noteCloseTimer = null;

const bouquet = new BouquetCanvas(canvas, {
  onBloomTap: () => {
    audio.playPetalChime();
    if (!interactedOnce) {
      interactedOnce = true;
      tapHint.classList.add('is-faded');
    }
  },
  onNoteAnchorUpdate: ({ x, y, rot, scale, visible }) => {
    if (!visible) {
      attachedNoteBtn.classList.remove('is-shown');
      return;
    }
    attachedNoteBtn.classList.add('is-shown');
    const deg = -7 + (rot * 180) / Math.PI;
    attachedNoteBtn.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(
      1
    )}px, 0) translate(-50%, -50%) rotate(${deg.toFixed(2)}deg) scale(${scale.toFixed(
      3
    )})`;
  },
});

function updateAudioUi(on) {
  audioBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
  audioBtn.classList.toggle('is-playing', on);
  audioBtn.classList.toggle('is-muted', !on);
}

function revealPoemLines() {
  if (poemRevealedOnce) {
    poemLines.forEach((line) => line.classList.add('is-shown'));
    return;
  }
  poemRevealedOnce = true;
  const delays = [240, 620, 1000, 1380, 1780];
  poemLines.forEach((line, idx) => {
    setTimeout(() => {
      line.classList.add('is-shown');
    }, delays[idx] ?? idx * 380 + 240);
  });
}

function openNote() {
  if (noteOpen) return;
  noteOpen = true;
  if (noteCloseTimer) {
    clearTimeout(noteCloseTimer);
    noteCloseTimer = null;
  }
  if (!interactedOnce) {
    interactedOnce = true;
    tapHint.classList.add('is-faded');
  }

  bouquet.setNoteExpanded(true);
  noteOverlay.hidden = false;
  requestAnimationFrame(() => {
    noteOverlay.classList.add('is-open');
  });
  revealPoemLines();

  toggleCardBtn.setAttribute('aria-pressed', 'true');
  toggleCardLabel.textContent = 'Notu Kapat';
  audio.playUnsealChord();
}

function closeNote() {
  if (!noteOpen) return;
  noteOpen = false;

  noteOverlay.classList.remove('is-open');
  bouquet.setNoteExpanded(false);
  toggleCardBtn.setAttribute('aria-pressed', 'false');
  toggleCardLabel.textContent = 'Notu Aç 💌';
  audio.playPetalChime();

  noteCloseTimer = setTimeout(() => {
    if (!noteOpen) {
      noteOverlay.hidden = true;
    }
  }, 420);
}

function openSurprise() {
  if (opened) return;
  opened = true;

  // Start gentle music box on direct user gesture (can be muted with 1 tap)
  audio.setEnabled(true);
  updateAudioUi(true);
  audio.playUnsealChord();

  // Gentle golden sparkles from wax seal + immediate cascading shower of flower petals (taç yaprak)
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

attachedNoteBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  openNote();
});

toggleCardBtn.addEventListener('click', () => {
  if (noteOpen) {
    closeNote();
  } else {
    openNote();
  }
});

noteCloseBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  closeNote();
});

noteOverlay.addEventListener('click', (e) => {
  if (e.target === noteOverlay) {
    closeNote();
  }
});

poemCard.addEventListener('click', (e) => {
  e.stopPropagation();
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && noteOpen) {
    closeNote();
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
