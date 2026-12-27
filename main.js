import { BouquetCanvas } from './bouquet.js?v=56';
import { MusicBoxAudio } from './audio.js?v=56';

const giftStage = document.getElementById('gift-stage');
const giftBtn = document.getElementById('gift-btn');
const bgMusic = document.getElementById('bg-music');
const actionBar = document.getElementById('action-bar');

const bouquetStage = document.getElementById('bouquet-stage');
const poemCard = document.getElementById('poem-card');
const noteCloseBtn = document.getElementById('note-close-btn');
const tapHint = document.getElementById('tap-hint');
const finaleBanner = document.getElementById('finale-banner');
const loveCounterTimeEl = document.getElementById('love-counter-time');

const cornerPhotosWrap = document.querySelector('.corner-photos');
const cornerPhotoBtns = Array.from(document.querySelectorAll('.corner-photo'));
const photoLightbox = document.getElementById('photo-lightbox');
const photoExpandedCard = document.getElementById('photo-expanded-card');
const photoExpandedImg = document.getElementById('photo-expanded-img');
const photoCloseBtn = document.getElementById('photo-close-btn');

const toggleCardBtn = document.getElementById('toggle-card-btn');
const toggleCardLabel = document.getElementById('toggle-card-label');
const showerBtn = document.getElementById('shower-btn');
const audioBtn = document.getElementById('audio-btn');
const gameOpenBtn = document.getElementById('game-open-btn');
const gameOverlay = document.getElementById('game-overlay');

let ahmetGame = null;

const canvas = document.getElementById('bouquet-canvas');
const audio = new MusicBoxAudio(bgMusic);

let opened = false;
let noteOpen = false;
let interactedOnce = false;
let activePhotoBtn = null;
let photoAnimating = false;
let photoCloseTimer = null;

// #5 Discovery tracker: unlocks secret heart-petal finale once she views note + all 4 photos
let seenNote = false;
let poemRevealedOnce = false;
const seenPhotos = new Set();
let finaleTriggered = false;

// #2 iPhone 14 gyroscope baseline calibration
let gyroBaseBeta = null;
let gyroBaseGamma = null;
let gyroAttached = false;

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

  // #4 Pump live Nilüfer song energy into candlelight aura every frame
  bouquet.setAudioEnergy(audio.getEnergy());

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
  onBloomDoubleTap: () => {
    if (typeof audio.playBloomChord === 'function') {
      audio.playBloomChord();
    }
    if (!interactedOnce) {
      interactedOnce = true;
      tapHint.classList.add('is-faded');
    }
  },
  onPeonyHoldRelease: () => {
    if (typeof audio.playBloomChord === 'function') {
      audio.playBloomChord();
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
  onParallaxUpdate: ({ px, py }) => {
    if (cornerPhotosWrap) {
      cornerPhotosWrap.style.setProperty('--px', `${px.toFixed(1)}px`);
      cornerPhotosWrap.style.setProperty('--py', `${py.toFixed(1)}px`);
    }
  },
});

requestAnimationFrame(updateCardFrame);

function attachGyroListener() {
  if (gyroAttached) return;
  gyroAttached = true;
  window.addEventListener(
    'deviceorientation',
    (e) => {
      if (e.gamma == null || e.beta == null) return;
      if (gyroBaseGamma === null || gyroBaseBeta === null) {
        gyroBaseGamma = e.gamma;
        gyroBaseBeta = e.beta;
        return;
      }
      const dg = e.gamma - gyroBaseGamma;
      const db = e.beta - gyroBaseBeta;
      // Gentle clamping so holding the phone naturally feels lush and calm
      bouquet.setGyroOffset(dg / 22, db / 24);
    },
    { passive: true }
  );
}

let orientPermGranted = false;
let motionPermGranted = false;
let motionPermOpenAttempted = false;

function hasOrientPermApi() {
  return (
    typeof DeviceOrientationEvent !== 'undefined' &&
    typeof DeviceOrientationEvent.requestPermission === 'function'
  );
}

function hasMotionPermApi() {
  return (
    typeof DeviceMotionEvent !== 'undefined' &&
    typeof DeviceMotionEvent.requestPermission === 'function'
  );
}

function needsMotionPermission() {
  return hasOrientPermApi() || hasMotionPermApi();
}

function isAllMotionGranted() {
  return (
    (!hasOrientPermApi() || orientPermGranted) &&
    (!hasMotionPermApi() || motionPermGranted)
  );
}

function requestMotionPermissions(fromOpenGift = false) {
  if (isAllMotionGranted()) return;
  if (fromOpenGift) {
    if (motionPermOpenAttempted) return;
    motionPermOpenAttempted = true;
  }

  if (hasOrientPermApi() && !orientPermGranted) {
    DeviceOrientationEvent.requestPermission()
      .then((res) => {
        if (res === 'granted') {
          orientPermGranted = true;
          attachGyroListener();
        }
      })
      .catch(() => {});
  } else {
    orientPermGranted = true;
    attachGyroListener();
  }

  if (hasMotionPermApi() && !motionPermGranted) {
    DeviceMotionEvent.requestPermission()
      .then((res) => {
        if (res === 'granted') {
          motionPermGranted = true;
        }
      })
      .catch(() => {});
  } else {
    motionPermGranted = true;
  }
}

if (needsMotionPermission()) {
  // 1) Try automatically on page load
  requestMotionPermissions(false);

  // 2) If not granted yet, retry on first touch anywhere outside the gift box
  const onFirstTouch = (e) => {
    if (isAllMotionGranted()) {
      window.removeEventListener('touchend', onFirstTouch, true);
      window.removeEventListener('click', onFirstTouch, true);
      return;
    }
    if (!opened && giftBtn && giftBtn.contains(e.target)) return;
    requestMotionPermissions(false);
    window.removeEventListener('touchend', onFirstTouch, true);
    window.removeEventListener('click', onFirstTouch, true);
  };
  window.addEventListener('touchend', onFirstTouch, true);
  window.addEventListener('click', onFirstTouch, true);
} else {
  orientPermGranted = true;
  motionPermGranted = true;
  attachGyroListener();
}

function updateAudioUi(on) {
  audioBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
  audioBtn.classList.toggle('is-playing', on);
  audioBtn.classList.toggle('is-muted', !on);
}

function launchFinale() {
  if (finaleTriggered) return;
  finaleTriggered = true;
  tapHint.classList.add('is-faded');
  tapHint.hidden = true;
  finaleBanner.hidden = false;
  finaleBanner.classList.remove('is-docked');

  // Stage 1: Bloom grandly in the center of the screen with heart petal burst
  requestAnimationFrame(() => {
    void finaleBanner.offsetWidth;
    finaleBanner.classList.add('is-hero');
  });
  bouquet.triggerHeartFinale();
  if (typeof audio.playBloomChord === 'function') {
    audio.playBloomChord();
  }

  // Stage 2: After 2.5s, smoothly shrink & glide up to its top resting pill
  setTimeout(() => {
    finaleBanner.classList.remove('is-hero');
    finaleBanner.classList.add('is-docked');
  }, 2500);
}

function checkFinaleCondition() {
  if (
    !finaleTriggered &&
    seenNote &&
    seenPhotos.size >= cornerPhotoBtns.length
  ) {
    setTimeout(launchFinale, 420);
  }
}

function setNoteState(open) {
  if (noteOpen === open) return;
  noteOpen = open;
  document.body.classList.toggle('is-note-open', noteOpen);
  if (noteOpen) {
    seenNote = true;
    if (!poemRevealedOnce) {
      poemRevealedOnce = true;
      poemCard.classList.add('is-revealing');
      setTimeout(() => {
        poemCard.classList.remove('is-revealing');
      }, 3900);
    }
  }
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

  if (!noteOpen) {
    checkFinaleCondition();
  }
}

function revealCornerPhotos() {
  cornerPhotoBtns.forEach((btn, idx) => {
    setTimeout(() => {
      btn.classList.add('is-shown');
    }, 480 + idx * 140);
  });
}

function getFlipTransform(btn, cardEl) {
  const srcRect = btn.getBoundingClientRect();
  const dstRect = cardEl.getBoundingClientRect();
  const srcCx = srcRect.left + srcRect.width * 0.5;
  const srcCy = srcRect.top + srcRect.height * 0.5;
  const dstCx = dstRect.left + dstRect.width * 0.5;
  const dstCy = dstRect.top + dstRect.height * 0.5;
  const dx = srcCx - dstCx;
  const dy = srcCy - dstCy;
  const scale = dstRect.width > 0 ? srcRect.width / dstRect.width : 0.25;
  const rot = Number(btn.dataset.rot || 0);
  return `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) rotate(${rot}deg) scale(${scale.toFixed(
    4
  )})`;
}

function openPhoto(btn) {
  if (photoAnimating || activePhotoBtn === btn) return;
  if (photoCloseTimer) {
    clearTimeout(photoCloseTimer);
    photoCloseTimer = null;
  }

  seenPhotos.add(btn.dataset.photoIdx);

  if (noteOpen) {
    setNoteState(false);
  }
  if (!interactedOnce) {
    interactedOnce = true;
    tapHint.classList.add('is-faded');
  }

  const img = btn.querySelector('img');
  if (!img) return;

  activePhotoBtn = btn;
  photoAnimating = true;
  photoExpandedImg.src = img.currentSrc || img.src;
  photoExpandedImg.alt = img.alt || 'Anı fotoğrafı';

  const startFlight = () => {
    photoLightbox.hidden = false;
    photoExpandedCard.style.transition = 'none';
    photoExpandedCard.style.transform = 'none';
    void photoExpandedCard.offsetWidth;
    const fromTransform = getFlipTransform(btn, photoExpandedCard);
    photoExpandedCard.style.transform = fromTransform;
    photoExpandedCard.style.opacity = '1';
    btn.classList.add('is-flying-out');

    void photoExpandedCard.offsetWidth;
    photoExpandedCard.style.transition =
      'transform 0.56s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.35s ease';
    photoExpandedCard.style.transform = 'translate3d(0, 0, 0) rotate(0deg) scale(1)';
    photoLightbox.classList.add('is-open');

    if (typeof audio.playPetalChime === 'function') {
      audio.playPetalChime();
    }

    setTimeout(() => {
      photoAnimating = false;
    }, 580);
  };

  if (photoExpandedImg.complete && photoExpandedImg.naturalWidth > 0) {
    startFlight();
  } else {
    photoExpandedImg.onload = () => {
      photoExpandedImg.onload = null;
      startFlight();
    };
  }
}

function closePhoto() {
  if (!activePhotoBtn || photoAnimating) return;
  const btn = activePhotoBtn;
  photoAnimating = true;

  photoExpandedCard.style.transition = 'none';
  photoExpandedCard.style.transform = 'translate3d(0, 0, 0) rotate(0deg) scale(1)';
  void photoExpandedCard.offsetWidth;
  const backTransform = getFlipTransform(btn, photoExpandedCard);

  photoExpandedCard.style.transition =
    'transform 0.44s cubic-bezier(0.32, 0.08, 0.24, 1), opacity 0.32s ease';
  photoExpandedCard.style.transform = backTransform;
  photoLightbox.classList.remove('is-open');

  photoCloseTimer = setTimeout(() => {
    btn.classList.remove('is-flying-out');
    photoLightbox.hidden = true;
    photoExpandedCard.style.transition = 'none';
    photoExpandedCard.style.transform = 'none';
    activePhotoBtn = null;
    photoAnimating = false;
    photoCloseTimer = null;
    checkFinaleCondition();
  }, 450);
}

function openGift() {
  if (opened) return;
  opened = true;

  // 3) Verify permission status; if auto/early request didn't grant it, request on gift click
  if (needsMotionPermission() && !isAllMotionGranted()) {
    requestMotionPermissions(true);
  }

  // Start Nilüfer - Ta Uzak Yollardan synchronously inside the click gesture
  audio.startMusic();
  updateAudioUi(true);

  const rect = giftBtn.getBoundingClientRect();
  const sx = rect.left + rect.width * 0.5;
  const sy = rect.top + rect.height * 0.51;
  bouquet.spawnSealSparkles(sx, sy);
  bouquet.triggerOpeningPetalFall();

  giftStage.classList.add('is-opening');

  setTimeout(() => {
    bouquetStage.hidden = false;
    bouquet.startBloom();
    revealCornerPhotos();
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

finaleBanner.addEventListener('click', () => {
  bouquet.triggerHeartFinale();
  if (typeof audio.playBloomChord === 'function') {
    audio.playBloomChord();
  }
});

cornerPhotoBtns.forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    openPhoto(btn);
  });
});

photoCloseBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  closePhoto();
});

photoExpandedCard.addEventListener('click', (e) => {
  e.stopPropagation();
  closePhoto();
});

photoLightbox.addEventListener('click', (e) => {
  if (e.target === photoLightbox) {
    closePhoto();
  }
});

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
  if (e.key === 'Escape') {
    if (activePhotoBtn) {
      closePhoto();
    } else if (noteOpen) {
      setNoteState(false);
    }
  }
});

showerBtn.addEventListener('click', () => {
  bouquet.triggerPetalShower();
});

audioBtn.addEventListener('click', () => {
  const on = audio.toggle();
  updateAudioUi(on);
  if (ahmetGame) {
    ahmetGame.syncMusicState(on);
  }
});

if (gameOpenBtn && gameOverlay) {
  gameOpenBtn.addEventListener('click', async () => {
    if (!ahmetGame) {
      const mod = await import('./game.js?v=56');
      ahmetGame = new mod.AhmetGame({
        overlayEl: gameOverlay,
        onClose: () => {
          if (typeof audio.setVoiceDuck === 'function') {
            audio.setVoiceDuck(false);
          }
          if (typeof audio.setDucked === 'function') {
            audio.setDucked(false);
          }
        },
        onToggleMusic: () => {
          const on = audio.toggle();
          updateAudioUi(on);
          return on;
        },
        onVoiceDuck: (speaking) => {
          if (typeof audio.setVoiceDuck === 'function') {
            audio.setVoiceDuck(speaking);
          }
        },
        getAudioContext: () =>
          typeof audio.getAudioContext === 'function'
            ? audio.getAudioContext()
            : null,
      });
    }
    if (typeof audio.setDucked === 'function') {
      audio.setDucked(true);
    }
    ahmetGame.open(audio.enabled);
  });
}

updateAudioUi(false);

// Live elapsed counter since "Melike selamm" (02.09.2024 00:57 TRT / UTC+3)
if (loveCounterTimeEl) {
  const FIRST_MSG_MS = new Date('2024-09-02T00:57:00+03:00').getTime();
  const updateLoveCounter = () => {
    const diff = Math.max(0, Math.floor((Date.now() - FIRST_MSG_MS) / 1000));
    const days = Math.floor(diff / 86400);
    const hrs = Math.floor((diff % 86400) / 3600);
    const mins = Math.floor((diff % 3600) / 60);
    const secs = diff % 60;
    loveCounterTimeEl.textContent = `Melike selamm yazalı ${days} gün ${hrs} saat ${mins} dk ${secs} sn oldu`;
  };
  updateLoveCounter();
  setInterval(updateLoveCounter, 1000);
}
