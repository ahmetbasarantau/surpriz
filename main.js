import { BouquetCanvas } from './bouquet.js';
import { MusicBoxAudio } from './audio.js';

const envelopeStage = document.getElementById('envelope-stage');
const envelopeBtn = document.getElementById('envelope-btn');
const unsealCta = document.getElementById('unseal-cta');

const bouquetStage = document.getElementById('bouquet-stage');
const poemCard = document.getElementById('poem-card');
const poemLines = Array.from(document.querySelectorAll('.poem-line'));
const tapHint = document.getElementById('tap-hint');

const toggleCardBtn = document.getElementById('toggle-card-btn');
const toggleCardLabel = document.getElementById('toggle-card-label');
const showerBtn = document.getElementById('shower-btn');
const audioBtn = document.getElementById('audio-btn');

const canvas = document.getElementById('bouquet-canvas');
const audio = new MusicBoxAudio();

let opened = false;
let cardVisible = true;
let tappedOnce = false;

const bouquet = new BouquetCanvas(canvas, {
  onBloomTap: () => {
    audio.playPetalChime();
    if (!tappedOnce) {
      tappedOnce = true;
      tapHint.classList.add('is-faded');
    }
  },
});

function updateAudioUi(on) {
  audioBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
  audioBtn.classList.toggle('is-playing', on);
  audioBtn.classList.toggle('is-muted', !on);
}

function revealPoemStaggered() {
  const delays = [650, 1220, 1780, 2360, 2960];
  poemLines.forEach((line, idx) => {
    setTimeout(() => {
      line.classList.add('is-shown');
    }, delays[idx] ?? idx * 550 + 600);
  });
}

function openSurprise() {
  if (opened) return;
  opened = true;

  // Start gentle music box on direct user gesture (can be muted with 1 tap)
  audio.setEnabled(true);
  updateAudioUi(true);
  audio.playUnsealChord();

  // Burst sparkles & rose petals from center of wax seal
  const rect = envelopeBtn.getBoundingClientRect();
  const sx = rect.left + rect.width * 0.5;
  const sy = rect.top + rect.height * 0.55;
  bouquet.spawnBurstAt(sx, sy, 36);
  // Immediately release a lush cascading shower of peony petals from the top
  bouquet.triggerOpeningPetalFall();

  envelopeStage.classList.add('is-opening');

  setTimeout(() => {
    envelopeStage.classList.add('is-leaving');
    bouquetStage.hidden = false;
    bouquet.startBloom();
    requestAnimationFrame(() => {
      bouquetStage.classList.add('is-visible');
    });
    revealPoemStaggered();

    setTimeout(() => {
      envelopeStage.style.display = 'none';
    }, 900);
  }, 540);
}

envelopeBtn.addEventListener('click', openSurprise);
unsealCta.addEventListener('click', openSurprise);

toggleCardBtn.addEventListener('click', () => {
  cardVisible = !cardVisible;
  poemCard.classList.toggle('is-hidden', !cardVisible);
  toggleCardBtn.setAttribute('aria-pressed', cardVisible ? 'true' : 'false');
  toggleCardLabel.textContent = cardVisible ? 'Mektubu Gizle' : 'Mektubu Oku';
  bouquet.setCardVisible(cardVisible);
  audio.playPetalChime();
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
