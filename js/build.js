(() => {
const { defs, parts: art, board: boardArt } = window.BuildArt;

// Each valid component maps to one slot and one story card.
const partDefinitions = {
  cpu: {
    kind: "CPU",
    name: "AMD Ryzen 7 9850X3D",
    slot: "cpu",
    story: "Education: Information Technologies student at ADA University, Class of 2030."
  },
  gpu: {
    kind: "GPU",
    name: "ASUS ROG Astral GeForce RTX 5090 OC White",
    slot: "gpu",
    story: "Esports: I'm passionate about electronic sports and follow Fortnite and CS2."
  },
  ram: {
    kind: "RAM",
    name: "G.Skill Trident Z5 Royal Neo Silver",
    slot: "ram",
    story: "Languages: Azerbaijani and Russian (native), English (C1, IELTS 7.0)."
  },
  ssd: {
    kind: "SSD",
    name: "2x Samsung 9100 PRO 2 TB",
    slot: "ssd",
    story: "Achievements: SAT 1490, IELTS 7.0, school GPA 3.87 / 4.00."
  },
  cooler: {
    kind: "CPU Cooler",
    name: "360 mm AIO Liquid Cooler (White)",
    slot: "cooler",
    story: "Experience: Summer School Program at St. John's University, Queens, New York (2025)."
  },
  psu: {
    kind: "Power Supply",
    name: "1200 W 80+ Platinum PSU (White)",
    slot: "psu",
    story: "Skills: Custom PC building, clean cable management, BIOS setup, XMP/EXPO, diagnostics with 3DMark, HWiNFO64, OCCT and Cinebench."
  }
};

const slotNames = {
  cpu: "CPU socket (AM5)",
  ram: "RAM slots",
  gpu: "PCIe slot",
  ssd: "M.2 SSD slot",
  cooler: "CPU cooler mount",
  psu: "PSU bay"
};

const PASTE = { min: 0.5, max: 1.5, auto: 3 };
const TOTAL_PARTS = 6;

const $ = (selector) => document.querySelector(selector);
const dom = {
  partList: $("#part-list"),
  boardCard: $("#board-card"),
  board: $("#motherboard"),
  boardColumn: $(".build-board-column"),
  progressLabel: $("#progress-label"),
  progressBar: $("#part-progress"),
  steps: $("#build-steps"),
  timer: $("#build-timer"),
  instructions: $("#build-instructions"),
  storyList: $("#story-list"),
  feedback: $("#game-feedback"),
  powerButton: $("#power-on"),
  intelDialog: $("#intel-dialog"),
  intelDismiss: $("#intel-dismiss"),
  pasteTools: $("#paste-tools"),
  pasteHint: $("#paste-hint"),
  pasteWipe: $("#paste-wipe"),
  cableCard: $("#cable-card"),
  cableStage: $("#cable-stage"),
  cableStatus: $("#cable-status"),
  cableDone: $("#cable-done"),
  bootDialog: $("#boot-dialog"),
  bootEyebrow: $("#boot-eyebrow"),
  bootTitle: $("#boot-title"),
  bootLog: $("#boot-log"),
  bios: $("#bios"),
  biosMemory: $("#bios-memory"),
  biosExpo: $("#bios-expo"),
  biosExpoValue: $("#bios-expo-value"),
  biosSave: $("#bios-save"),
  biosTip: $("#bios-tip"),
  bench: $("#bench"),
  benchCanvas: $("#bench-canvas"),
  benchFinal: $("#bench-final"),
  benchScore: $("#bench-score"),
  benchNote: $("#bench-note"),
  benchParts: $("#bench-parts"),
  benchContinue: $("#bench-continue"),
  complete: $("#boot-complete"),
  resultRating: $("#result-rating"),
  resultStats: $("#result-stats"),
  rebuild: $("#rebuild")
};
const benchEls = {
  fps: $("#bench-fps"),
  stage: $("#bench-stage"),
  progress: $("#bench-progress"),
  cpuBar: $("#bench-cpu-bar"),
  gpuBar: $("#bench-gpu-bar"),
  cpuScore: $("#bench-cpu-score"),
  gpuScore: $("#bench-gpu-score")
};
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const cpuSlot = dom.board.querySelector('[data-slot="cpu"]');
const pasteDot = cpuSlot.querySelector(".paste-dot");

const state = {
  phase: "parts",
  installed: new Set(),
  selected: null,
  pasteDone: false,
  pasteDirty: false,
  squeeze: null,
  mistakes: 0,
  startedAt: 0,
  buildSeconds: 0,
  timerId: 0,
  expo: false,
  dialogLocked: false
};

// ---------- Shared helpers ----------

const getSlot = (slotId) => document.querySelector(`[data-slot="${slotId}"]`);
const getPartCard = (partId) => dom.partList.querySelector(`[data-part="${partId}"]`);
const showFeedback = (message) => {
  dom.feedback.textContent = message;
};

const restartAnimation = (element, className, duration = 500) => {
  element.classList.remove(className);
  void element.offsetWidth;
  element.classList.add(className);
  window.setTimeout(() => element.classList.remove(className), duration);
};

const addMistake = (message) => {
  state.mistakes += 1;
  showFeedback(message);
};

const formatTime = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

const setPhase = (phase) => {
  state.phase = phase;
  const order = ["parts", "cables", "bios", "bench"];
  dom.steps.querySelectorAll("li").forEach((item) => {
    const index = order.indexOf(item.dataset.step);
    item.classList.toggle("is-current", item.dataset.step === phase);
    item.classList.toggle("is-done", index < order.indexOf(phase));
  });
};

// ---------- Timer ----------

const updateTimer = () => {
  dom.timer.textContent = `Time ${formatTime((Date.now() - state.startedAt) / 1000)}`;
};

const startTimer = () => {
  if (state.startedAt) {
    return;
  }
  state.startedAt = Date.now();
  state.timerId = window.setInterval(updateTimer, 250);
  updateTimer();
};

const stopTimer = () => {
  window.clearInterval(state.timerId);
  state.timerId = 0;
  if (state.startedAt) {
    state.buildSeconds = Math.round((Date.now() - state.startedAt) / 1000);
    dom.timer.textContent = `Time ${formatTime(state.buildSeconds)}`;
  }
};

const rate = () => {
  if (state.mistakes <= 1 && state.buildSeconds <= 150) {
    return "Pro builder";
  }
  if (state.mistakes <= 4 && state.buildSeconds <= 300) {
    return "Solid build";
  }
  return "First build energy";
};

// ---------- Part selection and installation ----------

const clearSelection = () => {
  state.selected = null;
  dom.partList.querySelectorAll(".part-card").forEach((card) => {
    card.classList.remove("is-selected");
    card.setAttribute("aria-pressed", "false");
    if (!card.disabled) {
      card.querySelector(".part-state").textContent = "Available";
    }
  });
};

const selectPart = (partId) => {
  clearSelection();
  if (!partId) {
    return;
  }
  state.selected = partId;
  const card = getPartCard(partId);
  card.classList.add("is-selected");
  card.setAttribute("aria-pressed", "true");
  card.querySelector(".part-state").textContent = "Selected";
  showFeedback(partId === "intel" ? "Selected the decoy part." : `Selected ${partDefinitions[partId].kind}. Choose its slot.`);
};

const renderSlotArt = (slotId) => {
  const host = getSlot(slotId).querySelector(".slot-art");
  if (slotId === "ram") {
    host.innerHTML = `<span class="ram-stick ram-stick-a">${art.ramTop}</span><span class="ram-stick ram-stick-b">${art.ramTop}</span>`;
  } else {
    host.innerHTML = art[slotId];
  }
};

const unlockStory = (part) => {
  const storyCard = document.createElement("article");
  storyCard.className = "story-card";
  const storyText = document.createElement("p");
  storyText.textContent = part.story;
  storyCard.appendChild(storyText);
  dom.storyList.appendChild(storyCard);
};

const markCardInstalled = (partId) => {
  const card = getPartCard(partId);
  card.disabled = true;
  card.draggable = false;
  card.classList.add("is-installed");
};

const installPart = (partId, slot) => {
  if (state.phase !== "parts") {
    return;
  }
  if (partId === "intel") {
    rejectIntel();
    return;
  }

  const part = partDefinitions[partId];
  const card = getPartCard(partId);
  if (!part || !card || card.disabled) {
    return;
  }

  if (!slot) {
    showFeedback(`Drop ${part.kind} on one of the labeled slots.`);
    restartAnimation(card, "is-shaking", 360);
    return;
  }

  let slotId = slot.dataset.slot;
  if (partId === "cooler" && (slotId === "cpu" || slotId === "cooler")) {
    if (!state.installed.has("cpu")) {
      addMistake("Install the CPU first.");
      restartAnimation(card, "is-shaking", 360);
      return;
    }
    if (!state.pasteDone) {
      addMistake("Thermal paste first!");
      restartAnimation(card, "is-shaking", 360);
      restartAnimation(cpuSlot, "is-nudging", 700);
      return;
    }
    slotId = "cooler";
  }

  if (slotId !== part.slot) {
    addMistake(`${part.kind} doesn't fit in the ${slotNames[slotId]}!`);
    restartAnimation(card, "is-shaking", 360);
    return;
  }
  if (state.installed.has(partId)) {
    return;
  }

  startTimer();
  state.installed.add(partId);
  markCardInstalled(partId);
  clearSelection();

  const target = getSlot(slotId);
  target.classList.add("is-filled");
  target.setAttribute("aria-label", `${slotNames[slotId]}, installed ${part.name}`);
  renderSlotArt(slotId);
  restartAnimation(target, "is-seating", 650);
  unlockStory(part);

  dom.progressLabel.textContent = `Parts installed: ${state.installed.size} / ${TOTAL_PARTS}`;
  dom.progressBar.value = state.installed.size;
  showFeedback(`${part.kind} installed. Story unlocked below the board.`);

  if (partId === "cpu") {
    beginPaste();
  }
  if (partId === "cooler") {
    dom.pasteTools.hidden = true;
  }
  if (state.installed.size === TOTAL_PARTS) {
    window.setTimeout(startCableStage, reducedMotion ? 0 : 900);
  }
};

const rejectIntel = () => {
  const intelCard = getPartCard("intel");
  if (intelCard.disabled) {
    return;
  }
  // The decoy is consumed without counting toward the six valid installations.
  intelCard.disabled = true;
  intelCard.draggable = false;
  intelCard.classList.add("is-rejected");
  intelCard.querySelector(".part-state").textContent = "Rejected";
  clearSelection();
  state.mistakes += 1;
  restartAnimation(dom.boardColumn, "is-shaking", 430);
  showFeedback("Intel Core i9-14900K rejected. It doesn't count toward progress.");
  dom.intelDialog.showModal();
};

// ---------- Thermal paste ----------

const setPasteSize = (seconds) => {
  const diameter = Math.min(8 * seconds + 4 * seconds * seconds, 70);
  pasteDot.style.setProperty("--d", `${seconds > 0 ? diameter : 0}%`);
};

const beginPaste = () => {
  state.pasteDone = false;
  state.pasteDirty = false;
  cpuSlot.classList.add("needs-paste");
  dom.pasteTools.hidden = false;
  dom.pasteWipe.hidden = true;
  dom.pasteHint.textContent = "Thermal paste: press and hold on the CPU for about one second.";
  showFeedback("CPU installed. Now apply thermal paste: press and hold on the CPU.");
};

const startSqueeze = () => {
  if (!state.installed.has("cpu") || state.pasteDone || state.squeeze) {
    return;
  }
  if (state.pasteDirty) {
    showFeedback("Wipe the paste off first, then try again.");
    return;
  }
  const squeeze = { start: performance.now(), frame: 0 };
  state.squeeze = squeeze;
  cpuSlot.classList.add("is-squeezing");
  showFeedback("Squeezing… let go for a pea-sized dot.");

  const tick = (now) => {
    const seconds = (now - squeeze.start) / 1000;
    setPasteSize(seconds);
    if (seconds >= PASTE.auto) {
      releaseSqueeze();
      return;
    }
    squeeze.frame = window.requestAnimationFrame(tick);
  };
  squeeze.frame = window.requestAnimationFrame(tick);
};

const releaseSqueeze = () => {
  const squeeze = state.squeeze;
  if (!squeeze) {
    return;
  }
  window.cancelAnimationFrame(squeeze.frame);
  state.squeeze = null;
  cpuSlot.classList.remove("is-squeezing");
  const seconds = (performance.now() - squeeze.start) / 1000;
  setPasteSize(Math.min(seconds, PASTE.auto));

  if (seconds >= PASTE.min && seconds <= PASTE.max) {
    state.pasteDone = true;
    cpuSlot.classList.remove("needs-paste");
    cpuSlot.classList.add("paste-done");
    getSlot("cooler").classList.add("is-ready");
    dom.pasteHint.textContent = "Thermal paste applied. Now install the cooler.";
    showFeedback("Perfect pea-sized dot ✓");
    return;
  }

  state.pasteDirty = true;
  state.mistakes += 1;
  dom.pasteWipe.hidden = false;
  dom.pasteHint.textContent = "Wrong amount. Wipe the paste off and try again.";
  showFeedback(seconds < PASTE.min ? "Not enough paste, the CPU will overheat!" : "That's a whole tube, bro 💀");
};

const wipePaste = () => {
  state.pasteDirty = false;
  setPasteSize(0);
  dom.pasteWipe.hidden = true;
  dom.pasteHint.textContent = "Thermal paste: press and hold on the CPU for about one second.";
  showFeedback("Paste wiped off. Try again.");
};

cpuSlot.addEventListener("pointerdown", (event) => {
  if (!cpuSlot.classList.contains("needs-paste") || state.selected) {
    return;
  }
  event.preventDefault();
  cpuSlot.setPointerCapture(event.pointerId);
  startSqueeze();
});
["pointerup", "pointercancel", "lostpointercapture"].forEach((type) => {
  cpuSlot.addEventListener(type, releaseSqueeze);
});
cpuSlot.addEventListener("contextmenu", (event) => {
  if (cpuSlot.classList.contains("needs-paste")) {
    event.preventDefault();
  }
});
cpuSlot.addEventListener("keydown", (event) => {
  if ((event.key === " " || event.key === "Enter") && cpuSlot.classList.contains("needs-paste") && !state.selected) {
    event.preventDefault();
    if (!event.repeat) {
      startSqueeze();
    }
  }
});
cpuSlot.addEventListener("keyup", (event) => {
  if (event.key === " " || event.key === "Enter") {
    releaseSqueeze();
  }
});
dom.pasteWipe.addEventListener("click", wipePaste);

// ---------- Cable management ----------

const cables = window.BuildCables.create(dom.cableStage, {
  onMessage: showFeedback,
  onWrong() {
    addMistake("That doesn't fit there.");
  },
  onConnect(count, name, id) {
    dom.progressLabel.textContent = `Cables connected: ${count} / ${cables.total}`;
    dom.progressBar.value = count;
    dom.cableStatus.querySelector(`[data-cable="${id}"]`).classList.add("is-done");
    showFeedback(`${name} connected.`);
  },
  onComplete() {
    dom.cableDone.hidden = false;
    showFeedback("Clean cable management ✓");
    dom.powerButton.hidden = false;
    dom.powerButton.focus({ preventScroll: true });
  }
});

const startCableStage = () => {
  setPhase("cables");
  dom.boardCard.hidden = true;
  dom.cableCard.hidden = false;
  dom.progressBar.max = cables.total;
  dom.progressBar.value = 0;
  dom.progressLabel.textContent = `Cables connected: 0 / ${cables.total}`;
  dom.instructions.textContent = "Drag each cable end to its connector, or tap a cable end and then a connector.";
  showFeedback("Almost there. Connect the three loose PSU cables.");
};

// ---------- Boot, BIOS and benchmark ----------

const bootLines = [
  "Detecting CPU... AMD Ryzen 7 9850X3D ... OK",
  "CPU cooler... 360 mm AIO Liquid Cooler (White) ... OK",
  "Memory: 64 GB DDR5 @ 4800 MT/s ... OK",
  "Detecting GPU... ASUS ROG Astral GeForce RTX 5090 OC White ... OK",
  "Detecting SSD... 2x Samsung 9100 PRO 2 TB ... OK",
  "Power supply... 1200 W 80+ Platinum PSU (White) ... OK",
  "BIOS: ASUS ROG Crosshair X870E Glacial ... OK",
  "System check ... OK"
];

const showDialogSection = (name) => {
  dom.bootLog.hidden = name !== "log";
  dom.bios.hidden = name !== "bios";
  dom.bench.hidden = name !== "bench";
  dom.complete.hidden = name !== "complete";
};

const startBoot = async () => {
  if (state.dialogLocked || state.phase !== "cables" || dom.cableDone.hidden) {
    return;
  }
  stopTimer();
  state.dialogLocked = true;
  dom.bootLog.replaceChildren();
  dom.bootEyebrow.textContent = "ASUS UEFI BIOS";
  dom.bootTitle.textContent = "System initialization";
  showDialogSection("log");
  dom.bootDialog.showModal();

  // Keep the POST output readable while respecting reduced-motion preferences.
  const lineDelay = reducedMotion ? 0 : 340;
  for (const line of bootLines) {
    const bootLine = document.createElement("div");
    bootLine.className = "boot-line";
    bootLine.textContent = line;
    dom.bootLog.appendChild(bootLine);
    await new Promise((resolve) => window.setTimeout(resolve, lineDelay));
    if (!dom.bootDialog.open) {
      return;
    }
  }
  await new Promise((resolve) => window.setTimeout(resolve, reducedMotion ? 0 : 350));
  if (dom.bootDialog.open) {
    openBios();
  }
};

const renderBios = () => {
  dom.biosExpoValue.textContent = state.expo ? "EXPO I: 6000 MT/s CL28" : "Disabled";
  dom.biosMemory.textContent = state.expo ? "64 GB DDR5 @ 6000 MT/s" : "64 GB DDR5 @ 4800 MT/s";
  dom.biosTip.textContent = state.expo ? "EXPO enabled. Your RAM now runs at full speed." : "Tip: your RAM isn't running at full speed!";
  dom.biosTip.classList.toggle("is-good", state.expo);
};

const openBios = () => {
  setPhase("bios");
  state.expo = false;
  renderBios();
  dom.bootEyebrow.textContent = "ASUS UEFI BIOS";
  dom.bootTitle.textContent = "BIOS setup";
  showDialogSection("bios");
  dom.biosExpo.focus();
};

const biosRows = [dom.biosExpo, dom.biosSave];
dom.bios.addEventListener("keydown", (event) => {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") {
    return;
  }
  event.preventDefault();
  const index = biosRows.indexOf(document.activeElement);
  const next = event.key === "ArrowDown" ? index + 1 : index - 1;
  biosRows[(next + biosRows.length) % biosRows.length].focus();
});
dom.biosExpo.addEventListener("click", () => {
  state.expo = !state.expo;
  renderBios();
});
dom.biosSave.addEventListener("click", () => startBenchmark());

const startBenchmark = async () => {
  setPhase("bench");
  dom.bootTitle.textContent = "KR BENCH";
  dom.benchFinal.hidden = true;
  showDialogSection("bench");
  const result = await window.BuildBench.run({
    canvas: dom.benchCanvas,
    els: benchEls,
    expo: state.expo,
    reducedMotion
  });
  if (!dom.bootDialog.open) {
    return;
  }

  dom.benchScore.textContent = result.total.toLocaleString("en-US");
  dom.benchNote.textContent = state.expo ? "EXPO enabled: +10% performance" : "EXPO disabled: enable it in the BIOS for +10% performance";
  dom.benchNote.classList.toggle("is-good", state.expo);
  dom.benchParts.replaceChildren();
  Object.values(partDefinitions).forEach((part) => {
    const item = document.createElement("li");
    const kind = document.createElement("span");
    kind.textContent = part.kind;
    item.append(kind, document.createTextNode(part.name));
    dom.benchParts.appendChild(item);
  });
  dom.benchFinal.hidden = false;
  dom.benchContinue.focus();
};

dom.benchContinue.addEventListener("click", () => {
  dom.resultRating.textContent = rate();
  dom.resultStats.textContent = `Build time ${formatTime(state.buildSeconds)} · ${state.mistakes} ${state.mistakes === 1 ? "mistake" : "mistakes"}`;
  dom.bootEyebrow.textContent = "ASUS UEFI BIOS";
  dom.bootTitle.textContent = "Build complete";
  showDialogSection("complete");
  state.dialogLocked = false;
  dom.rebuild.focus();
});

// ---------- Reset ----------

const resetGame = () => {
  window.BuildBench.stop();
  window.clearInterval(state.timerId);
  window.cancelAnimationFrame(state.squeeze ? state.squeeze.frame : 0);
  Object.assign(state, {
    installed: new Set(),
    selected: null,
    pasteDone: false,
    pasteDirty: false,
    squeeze: null,
    mistakes: 0,
    startedAt: 0,
    buildSeconds: 0,
    timerId: 0,
    expo: false,
    dialogLocked: false
  });
  setPhase("parts");
  dom.timer.textContent = "Time 0:00";
  dom.instructions.textContent = "Drag each part to its slot, or tap a part and then a slot.";
  dom.boardColumn.classList.remove("is-shaking");
  dom.storyList.replaceChildren();
  dom.feedback.textContent = "";
  dom.progressLabel.textContent = `Parts installed: 0 / ${TOTAL_PARTS}`;
  dom.progressBar.max = TOTAL_PARTS;
  dom.progressBar.value = 0;
  dom.powerButton.hidden = true;
  dom.pasteTools.hidden = true;
  dom.pasteWipe.hidden = true;
  setPasteSize(0);
  dom.boardCard.hidden = false;
  dom.cableCard.hidden = true;
  dom.cableDone.hidden = true;
  dom.cableStatus.querySelectorAll("li").forEach((row) => row.classList.remove("is-done"));
  cables.reset();

  document.querySelectorAll(".board-slot").forEach((slot) => {
    slot.classList.remove("is-filled", "is-seating", "needs-paste", "paste-done", "is-ready", "is-squeezing", "is-nudging");
    slot.setAttribute("aria-label", `${slotNames[slot.dataset.slot]}, empty`);
    slot.querySelector(".slot-art").replaceChildren();
  });

  dom.partList.querySelectorAll(".part-card").forEach((card) => {
    card.disabled = false;
    card.draggable = true;
    card.classList.remove("is-installed", "is-rejected", "is-selected", "is-shaking");
    card.setAttribute("aria-pressed", "false");
    card.querySelector(".part-state").textContent = "Available";
  });

  if (dom.bootDialog.open) {
    dom.bootDialog.close();
  }
  dom.bootLog.replaceChildren();
  window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
};

// ---------- Events ----------

dom.partList.addEventListener("click", (event) => {
  const card = event.target.closest(".part-card");
  if (!card || card.disabled || state.phase !== "parts") {
    return;
  }
  selectPart(state.selected === card.dataset.part ? null : card.dataset.part);
});

dom.partList.addEventListener("dragstart", (event) => {
  const card = event.target.closest(".part-card");
  if (!card || card.disabled || state.phase !== "parts") {
    event.preventDefault();
    return;
  }
  selectPart(card.dataset.part);
  event.dataTransfer.setData("text/plain", card.dataset.part);
  event.dataTransfer.effectAllowed = "copy";
});

dom.boardCard.addEventListener("dragover", (event) => {
  event.preventDefault();
  event.dataTransfer.dropEffect = "copy";
});

dom.boardCard.addEventListener("drop", (event) => {
  event.preventDefault();
  const partId = event.dataTransfer.getData("text/plain");
  if (partId) {
    installPart(partId, event.target.closest(".board-slot"));
  }
});

// Drag-and-drop and tap-to-select use the same installation path.
dom.boardCard.addEventListener("click", (event) => {
  const slot = event.target.closest(".board-slot");
  if (!slot) {
    return;
  }
  if (!state.selected) {
    if (!(slot.dataset.slot === "cpu" && state.installed.has("cpu") && !state.pasteDone)) {
      showFeedback("Choose a part first, then choose its matching slot.");
    }
    return;
  }
  installPart(state.selected, slot);
});

dom.intelDismiss.addEventListener("click", () => {
  dom.boardColumn.classList.remove("is-shaking");
  dom.intelDialog.close();
  dom.feedback.focus?.();
});

dom.bootDialog.addEventListener("cancel", (event) => {
  if (state.dialogLocked) {
    event.preventDefault();
  }
});

dom.powerButton.addEventListener("click", startBoot);
dom.rebuild.addEventListener("click", resetGame);

// ---------- Init ----------

document.body.insertAdjacentHTML("afterbegin", defs);
dom.board.insertAdjacentHTML("afterbegin", boardArt());
dom.partList.querySelectorAll(".part-card").forEach((card) => {
  card.querySelector(".part-art").innerHTML = art[card.dataset.part];
});
})();
