// ===== GAME DATA =====
const levels = [
  {
    name: "Scene 1: The Study",
    bg: "url('images/study.png')",
    clues: [
      {
        x: 60,  y: 350,
        icon: "📜",
        title: "A Torn Letter",
        text: "A letter ripped in half. The remaining words read: '...meet me at midnight or I will expose everything...' Signed with the initials D.W."
      },
      {
        x: 500, y: 60,
        icon: "🕯️",
        title: "Melted Candle",
        text: "A candle burned down to nothing. The wax dripped onto a hidden compartment beneath the desk — someone was here for a long time."
      },
      {
        x: 680, y: 320,
        icon: "🔑",
        title: "A Strange Key",
        text: "A small brass key engraved with the letter B. It doesn't match any lock in the study. Where does it belong?"
      }
    ]
  },
  {
    name: "Scene 2: The Kitchen",
    bg: "url('images/kitchen.jpeg')",
    clues: [
      {
        x: 90,  y: 200,
        icon: "👟",
        title: "Muddy Footprints",
        text: "Large boot prints lead from the back door toward the basement stairs. The size matches a man's shoe — size 11."
      },
      {
        x: 600, y: 380,
        icon: "🧴",
        title: "Empty Vial",
        text: "A small glass vial, empty but smelling strongly of bitter almonds. A doctor would know exactly what this contained."
      },
      {
        x: 340, y: 420,
        icon: "🧤",
        title: "Leather Glove",
        text: "A single leather glove monogrammed with the letters V.H. — left behind in a hurry near the kitchen counter."
      }
    ]
  },
  {
    name: "Scene 3: The Basement",
    bg: "url('images/basement.jpeg')",
    clues: [
      {
        x: 80,  y: 390,
        icon: "💊",
        title: "Pill Bottle",
        text: "A prescription bottle. The label reads: prescribed by Dr. R. Willy. The pills inside are not what the label says."
      },
      {
        x: 620, y: 100,
        icon: "📋",
        title: "Insurance Papers",
        text: "Documents showing the victim had changed their will recently — cutting out Victor Hudson completely. Motive confirmed."
      },
      {
        x: 360, y: 260,
        icon: "🗝️",
        title: "The Brass Lock",
        text: "A locked box with a brass keyhole — the same key from the study fits perfectly. Inside: a photo of Dr. Willy and the victim arguing."
      }
    ]
  }
];

const CORRECT_KILLER = 2;

// ===== GAME STATE =====
let currentLevel = 0;
let cluesFound   = 0;
let totalPoints  = 0;
let popupOpen    = false;
let gameOver     = false;

let detX = 100;
let detY = 200;

const SPEED          = 20;
const INTERACT_RANGE = 60;

// ===== WEB AUDIO — SPOOKY AMBIENT (no mp3 needed) =====
let audioCtx = null;
let ambienceNodes = [];

function startAmbience() {
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();

    // Layer 1: deep drone
    var osc1 = audioCtx.createOscillator();
    var gain1 = audioCtx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(55, audioCtx.currentTime);
    osc1.frequency.linearRampToValueAtTime(58, audioCtx.currentTime + 8);
    osc1.frequency.linearRampToValueAtTime(54, audioCtx.currentTime + 16);
    gain1.gain.setValueAtTime(0, audioCtx.currentTime);
    gain1.gain.linearRampToValueAtTime(0.18, audioCtx.currentTime + 2);
    osc1.connect(gain1);
    gain1.connect(audioCtx.destination);
    osc1.start();

    // Layer 2: mid eerie tone
    var osc2 = audioCtx.createOscillator();
    var gain2 = audioCtx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(110, audioCtx.currentTime);
    osc2.frequency.linearRampToValueAtTime(107, audioCtx.currentTime + 6);
    osc2.frequency.linearRampToValueAtTime(112, audioCtx.currentTime + 14);
    gain2.gain.setValueAtTime(0, audioCtx.currentTime);
    gain2.gain.linearRampToValueAtTime(0.09, audioCtx.currentTime + 3);
    osc2.connect(gain2);
    gain2.connect(audioCtx.destination);
    osc2.start();

    // Layer 3: high whisper shimmer
    var osc3 = audioCtx.createOscillator();
    var gain3 = audioCtx.createGain();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(220, audioCtx.currentTime);
    osc3.frequency.linearRampToValueAtTime(215, audioCtx.currentTime + 10);
    gain3.gain.setValueAtTime(0, audioCtx.currentTime);
    gain3.gain.linearRampToValueAtTime(0.04, audioCtx.currentTime + 4);
    osc3.connect(gain3);
    gain3.connect(audioCtx.destination);
    osc3.start();

    // Layer 4: noise rumble
    var bufferSize = audioCtx.sampleRate * 3;
    var buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.012;
    }
    var noiseSource = audioCtx.createBufferSource();
    noiseSource.buffer = buffer;
    noiseSource.loop = true;
    var noiseGain = audioCtx.createGain();
    noiseGain.gain.setValueAtTime(0.06, audioCtx.currentTime);
    var noiseFilter = audioCtx.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.setValueAtTime(300, audioCtx.currentTime);
    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(audioCtx.destination);
    noiseSource.start();

    ambienceNodes = [osc1, osc2, osc3, noiseSource];
  } catch(e) {}
}

function stopAmbience() {
  try {
    ambienceNodes.forEach(function(node) {
      node.stop();
    });
    ambienceNodes = [];
    if (audioCtx) {
      audioCtx.close();
      audioCtx = null;
    }
  } catch(e) {}
}

// ===== GET HTML ELEMENTS =====
const titleScreen      = document.getElementById('title-screen');
const gameScreen       = document.getElementById('game-screen');
const accusationScreen = document.getElementById('accusation-screen');
const endScreen        = document.getElementById('end-screen');

const detective        = document.getElementById('detective');
const sceneContainer   = document.getElementById('scene-container');
const sceneTitle       = document.getElementById('scene-title');
const clueObjects      = document.getElementById('clue-objects');

const levelLabel       = document.getElementById('level-label');
const scoreLabel       = document.getElementById('score-label');
const pointsLabel      = document.getElementById('points-label');
const clueList         = document.getElementById('clue-list');

const cluePopup        = document.getElementById('clue-popup');
const popupTitle       = document.getElementById('popup-title');
const popupText        = document.getElementById('popup-text');

const endTitle         = document.getElementById('end-title');
const endMessage       = document.getElementById('end-message');
const endScore         = document.getElementById('end-score');

const skipBtn = document.getElementById('skip-btn');

// ===== START GAME =====
document.getElementById('start-btn').addEventListener('click', function() {
  startAmbience();
  titleScreen.classList.add('hidden');
  gameScreen.classList.remove('hidden');
  loadLevel(currentLevel);
});

// ===== SKIP BUTTON =====
skipBtn.addEventListener('click', function() {
  if (gameOver) return;
  closePopup();
  advanceLevel();
});

// ===== RESTART =====
document.getElementById('restart-btn').addEventListener('click', function() {
  currentLevel = 0;
  cluesFound   = 0;
  totalPoints  = 0;
  popupOpen    = false;
  gameOver     = false;
  detX = 100;
  detY = 200;
  clueList.innerHTML = '<li class="empty-note">No clues yet...</li>';
  endScreen.classList.add('hidden');
  gameScreen.classList.remove('hidden');
  loadLevel(0);
  startAmbience();
});

// ===== LOAD LEVEL =====
function loadLevel(levelIndex) {
  const level = levels[levelIndex];

  sceneContainer.style.backgroundImage    = level.bg;
  sceneContainer.style.backgroundSize     = 'cover';
  sceneContainer.style.backgroundPosition = 'center';
  sceneTitle.textContent = level.name;

  levelLabel.textContent = "📍 " + level.name;
  cluesFound = 0;
  updateHUD();

  detX = 100;
  detY = 200;
  updateDetectivePosition();

  clueObjects.innerHTML = '';
  level.clues.forEach(function(clue, index) {
    const wrapper = document.createElement('div');
    wrapper.classList.add('clue-object');
    wrapper.style.left = clue.x + 'px';
    wrapper.style.top  = clue.y + 'px';
    wrapper.dataset.index     = index;
    wrapper.dataset.collected = 'false';

    const icon = document.createElement('div');
    icon.textContent = clue.icon;
    icon.classList.add('clue-icon');

    const label = document.createElement('div');
    label.textContent = clue.title;
    label.classList.add('clue-label');

    wrapper.appendChild(icon);
    wrapper.appendChild(label);
    clueObjects.appendChild(wrapper);
  });
}

// ===== UPDATE HUD =====
function updateHUD() {
  scoreLabel.textContent  = "🔍 Clues Found: " + cluesFound + " / 3";
  pointsLabel.textContent = "⭐ Points: " + totalPoints;
}

// ===== MOVE DETECTIVE =====
function updateDetectivePosition() {
  detective.style.left = detX + 'px';
  detective.style.top  = detY + 'px';
  checkNearbyClues();
}

// ===== CHECK NEARBY CLUES =====
function checkNearbyClues() {
  const allClues = clueObjects.querySelectorAll('.clue-object');
  allClues.forEach(function(obj) {
    if (obj.dataset.collected === 'true') return;
    const index    = parseInt(obj.dataset.index);
    const clue     = levels[currentLevel].clues[index];
    const dx       = detX - clue.x;
    const dy       = detY - clue.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance < INTERACT_RANGE) {
      obj.classList.add('nearby');
    } else {
      obj.classList.remove('nearby');
    }
  });
}

// ===== BOUNDARIES =====
function getBoundaries() {
  return {
    maxX: sceneContainer.offsetWidth  - 40,
    maxY: sceneContainer.offsetHeight - 40
  };
}

// ===== KEYBOARD EVENTS =====
document.addEventListener('keydown', function(event) {
  if (gameOver) return;
  const bounds = getBoundaries();

  if (event.key === 'ArrowUp') {
    event.preventDefault();
    detY = Math.max(0, detY - SPEED);
    updateDetectivePosition();
  } else if (event.key === 'ArrowDown') {
    event.preventDefault();
    detY = Math.min(bounds.maxY, detY + SPEED);
    updateDetectivePosition();
  } else if (event.key === 'ArrowLeft') {
    event.preventDefault();
    detX = Math.max(0, detX - SPEED);
    updateDetectivePosition();
  } else if (event.key === 'ArrowRight') {
    event.preventDefault();
    detX = Math.min(bounds.maxX, detX + SPEED);
    updateDetectivePosition();
  } else if (event.key === 'e' || event.key === 'E') {
    if (!popupOpen) inspectClue();
  } else if (event.key === 'Escape') {
    closePopup();
  } else if (event.key === '1' || event.key === '2' || event.key === '3') {
    if (!accusationScreen.classList.contains('hidden')) {
      makeAccusation(parseInt(event.key) - 1);
    }
  }
});

document.addEventListener('keyup', function(event) {
  if (gameOver) return;
  if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key)) {
    detective.style.filter = 'drop-shadow(0 0 10px #ffffff88)';
    setTimeout(function() {
      detective.style.filter = 'drop-shadow(0 0 6px #c9a0ff66)';
    }, 150);
  }
});

document.addEventListener('keypress', function(event) {
  if (gameOver) return;
  if (!accusationScreen.classList.contains('hidden')) return;
  if (popupOpen) return;
  sceneContainer.style.borderColor = '#c9a0ff';
  setTimeout(function() {
    sceneContainer.style.borderColor = '#4a2a6a';
  }, 100);
});

// ===== INSPECT CLUE =====
function inspectClue() {
  const allClues = clueObjects.querySelectorAll('.clue-object');
  allClues.forEach(function(obj) {
    if (obj.dataset.collected === 'true') return;
    const index    = parseInt(obj.dataset.index);
    const clue     = levels[currentLevel].clues[index];
    const dx       = detX - clue.x;
    const dy       = detY - clue.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance < INTERACT_RANGE) {
      obj.dataset.collected = 'true';
      obj.classList.remove('nearby');
      obj.classList.add('collected');

      popupTitle.textContent = "🔎 " + clue.title;
      popupText.textContent  = clue.text;
      cluePopup.classList.remove('hidden');
      popupOpen = true;

      addToNotebook(clue.title);
      totalPoints += 100;
      cluesFound  += 1;
      updateHUD();

      if (cluesFound === 3) {
        setTimeout(function() { advanceLevel(); }, 800);
      }
    }
  });
}

// ===== ADD TO NOTEBOOK =====
function addToNotebook(title) {
  const empty = clueList.querySelector('.empty-note');
  if (empty) empty.remove();
  const li = document.createElement('li');
  li.textContent = "✔ " + title;
  li.classList.add('clue-entry-new');
  clueList.appendChild(li);
}

// ===== CLOSE POPUP =====
function closePopup() {
  if (!popupOpen) return;
  cluePopup.classList.add('hidden');
  popupOpen = false;
}

// ===== ADVANCE LEVEL =====
function advanceLevel() {
  currentLevel += 1;
  if (currentLevel < levels.length) {
    loadLevel(currentLevel);
  } else {
    gameScreen.classList.add('hidden');
    accusationScreen.classList.remove('hidden');
  }
}

// ===== MAKE ACCUSATION =====
function makeAccusation(suspectIndex) {
  if (gameOver) return;
  gameOver = true;
  const cards = document.querySelectorAll('.accuse-card');
  cards[suspectIndex].classList.add('selected');
  setTimeout(function() {
    accusationScreen.classList.add('hidden');
    showEndScreen(suspectIndex);
  }, 700);
}

// ===== END SCREEN =====
const suspectNames = ["Victor Hudson", "Mrs. Doyle", "Dr. Willy"];

function showEndScreen(suspectIndex) {
  stopAmbience();
  endScreen.classList.remove('hidden');

  if (suspectIndex === CORRECT_KILLER) {
    endTitle.textContent   = "🎉 Case Closed!";
    endTitle.style.color   = "#4cff72";
    endMessage.textContent =
      "Brilliant work, Holmes! Dr. Willy poisoned the victim using a disguised prescription. " +
      "The vial, the pill bottle, and the photo sealed his fate. Justice is served at Hudson Manor.";
  } else {
    endTitle.textContent   = "❌ Wrong Suspect!";
    endTitle.style.color   = "#ff4444";
    endMessage.textContent =
      "You accused " + suspectNames[suspectIndex] + " but the real killer was Dr. Willy. " +
      "The bitter almond vial and forged prescriptions pointed straight to him. Better luck next time, Detective Holmes.";
  }
  endScore.textContent = "Final Score: " + totalPoints + " points";
}
