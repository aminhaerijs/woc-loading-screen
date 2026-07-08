const LOADING_TEXTS = [
  "LOADING", // English
  "CHARGEMENT", // French
  "LADEN", // German
  "CARGANDO", // Spanish (compact layout)
  "CARICAMENTO", // Italian
  "LADEN", // Dutch
];

const LANGUAGE_LABELS = [
  "English",
  "French",
  "German",
  "Spanish",
  "Italian",
  "Dutch",
];

const SPANISH_LANGUAGE_INDEX = 3;
const FRAME_MS = 16;

const CHAR_REVEAL_STEP = 0x14;
const HOLD_FULL_TEXT = 0x16;
const HOLD_BEFORE_CYCLE = 0x25;
const CYCLE_SEGMENT = 0x3c;
const VISIBLE_IN_CYCLE = 0x34;
const BLINK_OFF_THRESHOLD = 0xd;
const INTRO_EXTRA = 0x1e;
const MID_EXTRA = 0x4b;
const END_EXTRA = 0x87;

function getVisibleCharacterCount(text, frame) {
  const length = text.length;
  const introEnd = (length - 1) * CHAR_REVEAL_STEP;
  const phase = {
    introEnd,
    revealEnd: introEnd + INTRO_EXTRA,
    holdEnd: introEnd + MID_EXTRA,
    cycleEnd: introEnd + END_EXTRA,
  };

  const cyclePosition =
    (phase.holdEnd + frame) -
    Math.floor((phase.holdEnd + frame) / phase.cycleEnd) * phase.cycleEnd;

  if (cyclePosition < phase.introEnd) {
    const step = cyclePosition % CHAR_REVEAL_STEP;
    return step < BLINK_OFF_THRESHOLD ? Math.floor(cyclePosition / CHAR_REVEAL_STEP) + 1 : -1;
  }

  if (cyclePosition < phase.revealEnd) {
    return cyclePosition - phase.introEnd < HOLD_FULL_TEXT ? length : -1;
  }

  if (cyclePosition < phase.holdEnd) {
    return cyclePosition - phase.revealEnd < HOLD_BEFORE_CYCLE ? length : -1;
  }

  return (cyclePosition - phase.holdEnd) % CYCLE_SEGMENT < VISIBLE_IN_CYCLE ? length : -1;
}

function createLanguagePicker(container, onSelect) {
  LANGUAGE_LABELS.forEach((label, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.classList.toggle("is-active", index === 0);
    button.addEventListener("click", () => onSelect(index));
    container.appendChild(button);
  });
}

function renderLoadingText(container, text, visibleCount) {
  container.replaceChildren();

  if (visibleCount <= 0) {
    return;
  }

  for (let index = 0; index < visibleCount; index += 1) {
    const letter = document.createElement("span");
    letter.textContent = text[index];
    container.appendChild(letter);
  }
}

function getCycleLength(text) {
  return (text.length - 1) * CHAR_REVEAL_STEP + END_EXTRA;
}

function startLoadingScreen() {
  const textElement = document.getElementById("text");
  const pickerElement = document.getElementById("lang-picker");
  const captureMode = new URLSearchParams(location.search).has("capture");

  let languageIndex = 0;
  let frame = 0;
  let lastTick = 0;

  const update = () => {
    const text = LOADING_TEXTS[languageIndex];
    const visibleCount = getVisibleCharacterCount(text, frame);
    renderLoadingText(textElement, text, visibleCount);
  };

  const setLanguage = (index) => {
    languageIndex = index;
    frame = 0;
    textElement.classList.toggle("loading-text--compact", index === SPANISH_LANGUAGE_INDEX);
    pickerElement.querySelectorAll("button").forEach((button, buttonIndex) => {
      button.classList.toggle("is-active", buttonIndex === index);
    });
    update();
  };

  createLanguagePicker(pickerElement, setLanguage);
  setLanguage(0);

  if (captureMode) {
    window.__loadingCapture = {
      setFrame(nextFrame) {
        frame = nextFrame;
        update();
      },
      getCycleLength() {
        return getCycleLength(LOADING_TEXTS[languageIndex]);
      },
    };
    return;
  }

  const tick = (now) => {
    if (now - lastTick >= FRAME_MS) {
      frame += 1;
      lastTick = now;
      update();
    }
    requestAnimationFrame(tick);
  };

  requestAnimationFrame(tick);
}

startLoadingScreen();
