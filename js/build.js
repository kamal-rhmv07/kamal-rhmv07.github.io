(() => {
// Each valid component maps to one slot and one story card.
const partDefinitions = {
  cpu: {
    kind: "CPU",
    name: "AMD Ryzen 7 9850X3D",
    slot: "cpu",
    slotName: "CPU socket (AM5)",
    story: "Education: Information Technologies student at ADA University, Class of 2030."
  },
  gpu: {
    kind: "GPU",
    name: "ASUS ROG Astral GeForce RTX 5090 OC White",
    slot: "gpu",
    slotName: "PCIe slot",
    story: "Esports: I'm passionate about electronic sports and follow Fortnite and CS2."
  },
  ram: {
    kind: "RAM",
    name: "G.Skill Trident Z5 Royal Neo Silver",
    slot: "ram",
    slotName: "RAM slots",
    story: "Languages: Azerbaijani and Russian (native), English (C1, IELTS 7.0)."
  },
  ssd: {
    kind: "SSD",
    name: "2x Samsung 9100 PRO 2 TB",
    slot: "ssd",
    slotName: "M.2 SSD slot",
    story: "Achievements: SAT 1490, IELTS 7.0, school GPA 3.87 / 4.00."
  },
  cooler: {
    kind: "CPU Cooler",
    name: "360 mm AIO Liquid Cooler (White)",
    slot: "cooler",
    slotName: "CPU cooler mount",
    story: "Experience: Summer School Program at St. John's University, Queens, New York (2025)."
  },
  psu: {
    kind: "Power Supply",
    name: "1200 W 80+ Platinum PSU (White)",
    slot: "psu",
    slotName: "PSU bay",
    story: "Skills: Custom PC building, clean cable management, BIOS setup, XMP/EXPO, diagnostics with 3DMark, HWiNFO64, OCCT and Cinebench."
  }
};

const partList = document.querySelector("#part-list");
const board = document.querySelector("#motherboard");
const boardColumn = document.querySelector(".build-board-column");
const progressLabel = document.querySelector("#progress-label");
const progressBar = document.querySelector("#part-progress");
const storyList = document.querySelector("#story-list");
const gameFeedback = document.querySelector("#game-feedback");
const powerButton = document.querySelector("#power-on");
const intelDialog = document.querySelector("#intel-dialog");
const intelDismiss = document.querySelector("#intel-dismiss");
const bootDialog = document.querySelector("#boot-dialog");
const bootLog = document.querySelector("#boot-log");
const bootComplete = document.querySelector("#boot-complete");
const rebuildButton = document.querySelector("#rebuild");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const installedParts = new Set();
let selectedPart = null;
let bootInProgress = false;

const getPartCard = (partId) =>
  partList.querySelector(`[data-part="${partId}"]`);

const showFeedback = (message) => {
  gameFeedback.textContent = message;
};

const selectPart = (partId) => {
  selectedPart = partId;
  partList.querySelectorAll(".part-card").forEach((card) => {
    const isSelected = card.dataset.part === partId;
    card.classList.toggle("is-selected", isSelected);
    card.setAttribute("aria-pressed", String(isSelected));
    if (!card.disabled) {
      card.querySelector(".part-state").textContent = isSelected ? "Selected" : "Available";
    }
  });

  if (partId && partId !== "intel") {
    showFeedback(`Selected ${partDefinitions[partId].kind}. Choose its labeled slot.`);
  } else if (partId === "intel") {
    showFeedback("Selected the decoy part.");
  }
};

const shake = (element, className) => {
  element.classList.remove(className);
  void element.offsetWidth;
  element.classList.add(className);
  window.setTimeout(() => element.classList.remove(className), 500);
};

const installPart = (partId, slot) => {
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
    shake(card, "is-shaking");
    return;
  }

  if (slot.dataset.slot !== part.slot) {
    const slotName = {
      cpu: "CPU socket (AM5)",
      ram: "RAM slots",
      gpu: "PCIe slot",
      ssd: "M.2 SSD slot",
      cooler: "CPU cooler mount",
      psu: "PSU bay"
    }[slot.dataset.slot];
    showFeedback(`${part.kind} doesn't fit in the ${slotName}!`);
    shake(card, "is-shaking");
    return;
  }

  if (installedParts.has(partId)) {
    return;
  }

  installedParts.add(partId);
  card.disabled = true;
  card.draggable = false;
  card.classList.remove("is-selected");
  card.classList.add("is-installed");
  card.setAttribute("aria-pressed", "false");
  card.querySelector(".part-state").textContent = "Installed";
  selectedPart = null;

  partList.querySelectorAll(".part-card:not(:disabled)").forEach((availableCard) => {
    availableCard.setAttribute("aria-pressed", "false");
    availableCard.classList.remove("is-selected");
    availableCard.querySelector(".part-state").textContent = "Available";
  });

  slot.classList.add("is-filled");
  slot.setAttribute("aria-label", `${slot.querySelector(".slot-label").textContent}, installed ${part.name}`);
  slot.querySelector(".slot-value").textContent = part.name;
  shake(slot, "is-snapping");

  const storyCard = document.createElement("article");
  storyCard.className = "story-card";
  const storyText = document.createElement("p");
  storyText.textContent = part.story;
  storyCard.appendChild(storyText);
  storyList.appendChild(storyCard);

  progressLabel.textContent = `Parts installed: ${installedParts.size} / 6`;
  progressBar.value = installedParts.size;
  showFeedback(`${part.kind} installed. Story unlocked below the board.`);

  if (installedParts.size === 6) {
    powerButton.hidden = false;
    showFeedback("All six parts are installed. Power on when ready.");
  }
};

const rejectIntel = () => {
  if (getPartCard("intel").disabled) {
    return;
  }

  // The decoy is consumed without counting toward the six valid installations.
  const intelCard = getPartCard("intel");
  intelCard.disabled = true;
  intelCard.draggable = false;
  intelCard.classList.remove("is-selected");
  intelCard.classList.add("is-rejected");
  intelCard.setAttribute("aria-pressed", "false");
  intelCard.querySelector(".part-state").textContent = "Rejected";
  selectedPart = null;

  partList.querySelectorAll(".part-card:not(:disabled)").forEach((card) => {
    card.setAttribute("aria-pressed", "false");
    card.classList.remove("is-selected");
    card.querySelector(".part-state").textContent = "Available";
  });

  shake(boardColumn, "is-shaking");
  showFeedback("Intel Core i9 CPU rejected. It doesn't count toward progress.");
  intelDialog.showModal();
};

const bootLines = [
  "Detecting CPU... AMD Ryzen 7 9850X3D ... OK",
  "CPU cooler... 360 mm AIO Liquid Cooler (White) ... OK",
  "Memory: 64 GB DDR5 CL28 ... OK",
  "Detecting GPU... ASUS ROG Astral GeForce RTX 5090 OC White ... OK",
  "Detecting SSD... 2x Samsung 9100 PRO 2 TB ... OK",
  "Power supply... 1200 W 80+ Platinum PSU (White) ... OK",
  "BIOS: ASUS ROG Crosshair X870E Glacial ... OK",
  "System check ... OK"
];

const startBoot = async () => {
  if (bootInProgress || installedParts.size !== 6) {
    return;
  }

  bootInProgress = true;
  bootLog.replaceChildren();
  bootComplete.hidden = true;
  bootDialog.showModal();

  // Keep the POST output readable while respecting reduced-motion preferences.
  const lineDelay = reducedMotion ? 0 : 340;
  for (const line of bootLines) {
    const bootLine = document.createElement("div");
    bootLine.className = "boot-line";
    bootLine.textContent = line;
    bootLog.appendChild(bootLine);
    await new Promise((resolve) => window.setTimeout(resolve, lineDelay));
  }

  bootComplete.hidden = false;
  rebuildButton.focus();
  bootInProgress = false;
};

const resetGame = () => {
  installedParts.clear();
  selectedPart = null;
  bootInProgress = false;
  boardColumn.classList.remove("is-shaking");
  storyList.replaceChildren();
  gameFeedback.textContent = "";
  progressLabel.textContent = "Parts installed: 0 / 6";
  progressBar.value = 0;
  powerButton.hidden = true;

  board.querySelectorAll(".board-slot").forEach((slot) => {
    slot.classList.remove("is-filled", "is-snapping");
    slot.setAttribute("aria-label", `${slot.querySelector(".slot-label").textContent}, empty`);
    slot.querySelector(".slot-value").textContent = "EMPTY";
  });

  partList.querySelectorAll(".part-card").forEach((card) => {
    card.disabled = false;
    card.draggable = true;
    card.classList.remove("is-installed", "is-rejected", "is-selected", "is-shaking");
    card.setAttribute("aria-pressed", "false");
    card.querySelector(".part-state").textContent = "Available";
  });

  if (bootDialog.open) {
    bootDialog.close();
  }
  bootLog.replaceChildren();
  bootComplete.hidden = true;
};

bootDialog.addEventListener("cancel", (event) => {
  if (bootInProgress) {
    event.preventDefault();
  }
});

partList.addEventListener("click", (event) => {
  const card = event.target.closest(".part-card");
  if (!card || card.disabled) {
    return;
  }

  selectPart(selectedPart === card.dataset.part ? null : card.dataset.part);
});

partList.addEventListener("dragstart", (event) => {
  const card = event.target.closest(".part-card");
  if (!card || card.disabled) {
    event.preventDefault();
    return;
  }

  selectPart(card.dataset.part);
  event.dataTransfer.setData("text/plain", card.dataset.part);
  event.dataTransfer.effectAllowed = "copy";
});

board.addEventListener("dragover", (event) => {
  event.preventDefault();
  event.dataTransfer.dropEffect = "copy";
});

board.addEventListener("drop", (event) => {
  event.preventDefault();
  const partId = event.dataTransfer.getData("text/plain");
  if (!partId) {
    return;
  }

  installPart(partId, event.target.closest(".board-slot"));
});

// Drag-and-drop and tap-to-select use the same installation path.
board.addEventListener("click", (event) => {
  const slot = event.target.closest(".board-slot");
  if (!slot) {
    return;
  }

  if (!selectedPart) {
    showFeedback("Choose a part first, then choose its matching slot.");
    return;
  }

  installPart(selectedPart, slot);
});

intelDismiss.addEventListener("click", () => {
  boardColumn.classList.remove("is-shaking");
  intelDialog.close();
  gameFeedback.focus?.();
});

powerButton.addEventListener("click", startBoot);
rebuildButton.addEventListener("click", resetGame);
})();
