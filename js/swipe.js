// Card-swipe mini-game for the Welcome Center turnstile.
// The player drags the student card left to right through the reader at a steady speed.
(() => {
  const TOO_FAST_MS = 400;
  const TOO_SLOW_MS = 1200;
  const START_DRAG_PX = 4;
  const FINISH_RATIO = 0.97;
  const FAILS_BEFORE_TIP = 3;

  const modal = document.querySelector("#swipe-modal");
  const stage = document.querySelector("#swipe-stage");
  const card = document.querySelector("#swipe-card");
  const screen = document.querySelector("#swipe-screen");
  const light = document.querySelector("#swipe-light");
  const hint = document.querySelector("#swipe-hint");
  const closeButton = document.querySelector("#swipe-close");
  const portrait = document.querySelector("#swipe-portrait");

  const DEFAULT_HINT = "Drag your card through the reader at a steady speed.";
  const TIP_HINT = "Tip: cross the reader in about one second. A quick flick is too fast and a crawl is too slow.";

  let isOpen = false;
  let locked = false;
  let options = null;
  let failures = 0;
  let drag = null;
  let blinkTimer = 0;
  let closeTimer = 0;

  const drawPortrait = (skin) => {
    const source = document.createElement("canvas");
    source.width = 16;
    source.height = 26;
    window.AdaPlayerSprite.draw(
      source.getContext("2d"), 0, 0, { facing: "down", moving: false, walkTime: 0 }, 0, skin
    );
    const context = portrait.getContext("2d");
    context.imageSmoothingEnabled = false;
    context.fillStyle = "#d9dde0";
    context.fillRect(0, 0, portrait.width, portrait.height);
    context.drawImage(source, 0, 0, 16, 18, 0, 0, portrait.width, portrait.height);
  };

  const maxTravel = () => Math.max(1, stage.clientWidth - card.offsetWidth);

  const setCardX = (x) => {
    card.style.transform = `translateX(${x}px)`;
  };

  const setStatus = (text, state) => {
    screen.textContent = text;
    screen.dataset.state = state || "";
  };

  const returnCard = () => {
    card.classList.add("is-returning");
    setCardX(0);
    window.setTimeout(() => card.classList.remove("is-returning"), 320);
  };

  const fail = (message) => {
    failures += 1;
    setStatus(message, "error");
    light.classList.remove("is-green");
    light.classList.add("is-blinking");
    window.clearTimeout(blinkTimer);
    blinkTimer = window.setTimeout(() => light.classList.remove("is-blinking"), 900);
    hint.textContent = failures >= FAILS_BEFORE_TIP ? TIP_HINT : DEFAULT_HINT;
    hint.classList.toggle("is-tip", failures >= FAILS_BEFORE_TIP);
    returnCard();
  };

  const succeed = () => {
    locked = true;
    setStatus("Welcome, Kamal Rahimov", "ok");
    light.classList.remove("is-blinking");
    light.classList.add("is-green");
    options.onBeep?.();
    const onSuccess = options.onSuccess;
    closeTimer = window.setTimeout(() => {
      close();
      onSuccess?.();
    }, 1000);
  };

  const finishSwipe = () => {
    const elapsed = performance.now() - drag.startedAt;
    if (elapsed < TOO_FAST_MS) {
      fail("Too fast. Try again.");
    } else if (elapsed > TOO_SLOW_MS) {
      fail("Too slow. Try again.");
    } else {
      succeed();
    }
  };

  card.addEventListener("pointerdown", (event) => {
    if (locked || !isOpen) {
      return;
    }
    event.preventDefault();
    card.setPointerCapture(event.pointerId);
    card.classList.remove("is-returning");
    drag = { id: event.pointerId, originX: event.clientX, startedAt: null, x: 0, done: false };
    setStatus("Swipe…", "");
  });

  card.addEventListener("pointermove", (event) => {
    if (!drag || drag.done || event.pointerId !== drag.id) {
      return;
    }
    const x = Math.min(Math.max(event.clientX - drag.originX, 0), maxTravel());
    if (drag.startedAt === null && x > START_DRAG_PX) {
      drag.startedAt = performance.now();
    }
    drag.x = x;
    setCardX(x);
    if (drag.startedAt !== null && x >= maxTravel() * FINISH_RATIO) {
      drag.done = true;
      setCardX(maxTravel());
      finishSwipe();
    }
  });

  const release = (event) => {
    if (!drag || event.pointerId !== drag.id) {
      return;
    }
    const wasDone = drag.done;
    const moved = drag.x > START_DRAG_PX;
    drag = null;
    if (wasDone || locked) {
      return;
    }
    if (moved) {
      fail("Swipe the whole card.");
    } else {
      setStatus("Ready", "");
    }
  };
  card.addEventListener("pointerup", release);
  card.addEventListener("pointercancel", release);

  function close() {
    window.clearTimeout(closeTimer);
    window.clearTimeout(blinkTimer);
    isOpen = false;
    locked = false;
    drag = null;
    modal.hidden = true;
  }

  const open = (config) => {
    if (isOpen) {
      return;
    }
    options = config;
    failures = 0;
    isOpen = true;
    locked = false;
    drag = null;
    modal.hidden = false;
    drawPortrait(config.skin);
    card.classList.remove("is-returning");
    setCardX(0);
    setStatus("Ready", "");
    light.classList.remove("is-green", "is-blinking");
    hint.textContent = DEFAULT_HINT;
    hint.classList.remove("is-tip");
    closeButton.focus({ preventScroll: true });
  };

  closeButton.addEventListener("click", close);
  modal.addEventListener("pointerdown", (event) => {
    if (event.target === modal) {
      close();
    }
  });
  window.addEventListener("keydown", (event) => {
    if (isOpen && event.code === "Escape") {
      event.preventDefault();
      close();
    }
  });

  window.AdaSwipe = Object.freeze({ open, close, isOpen: () => isOpen });
})();
