// Title screen for "A Day at ADA": main menu, skin picker and controls panel.
// The backdrop and the idle character are drawn by ada.js; this file owns the DOM menu,
// keyboard/touch navigation and the remembered skin choice.
(() => {
  const SKIN_KEY = "adaSkin";
  const sprite = window.AdaPlayerSprite;
  const root = document.querySelector("#title-screen");
  const fade = document.querySelector("#title-fade");
  const menuItems = [...root.querySelectorAll(".title-menu button")];
  const skinPanel = root.querySelector("#title-skins");
  const controlsPanel = root.querySelector("#title-controls");
  const skinButtons = [...skinPanel.querySelectorAll("[data-skin]")];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let active = true;
  let starting = false;
  let panel = null; // "skins" | "controls" | null
  let menuIndex = 0;
  let skinIndex = 0;
  let handlers = { onStart() {}, onSkip() {} };

  // localStorage can throw in private mode or when blocked, so every access is guarded.
  const loadSkin = () => {
    try {
      return sprite.clampSkin(Number.parseInt(window.localStorage.getItem(SKIN_KEY), 10));
    } catch (error) {
      return 0;
    }
  };
  const saveSkin = (index) => {
    try {
      window.localStorage.setItem(SKIN_KEY, String(index));
    } catch (error) {
      // Ignore: the skin simply will not be remembered.
    }
  };

  skinIndex = loadSkin();

  const getSkin = () => skinIndex;
  const setSkin = (index) => {
    skinIndex = sprite.clampSkin(index);
    saveSkin(skinIndex);
    skinButtons.forEach((button, buttonIndex) => {
      button.classList.toggle("is-current", buttonIndex === skinIndex);
    });
  };
  const cycleSkin = () => {
    setSkin(skinIndex + 1);
    return sprite.skins[skinIndex].name;
  };

  const highlightMenu = (index) => {
    menuIndex = (index + menuItems.length) % menuItems.length;
    menuItems.forEach((item, itemIndex) => {
      item.classList.toggle("is-selected", itemIndex === menuIndex);
    });
    menuItems[menuIndex].focus({ preventScroll: true });
  };

  let skinCursor = 0;
  const highlightSkin = (index) => {
    skinCursor = (index + skinButtons.length) % skinButtons.length;
    skinButtons.forEach((button, buttonIndex) => {
      button.classList.toggle("is-selected", buttonIndex === skinCursor);
    });
    skinButtons[skinCursor].focus({ preventScroll: true });
  };

  const openPanel = (name) => {
    panel = name;
    skinPanel.hidden = name !== "skins";
    controlsPanel.hidden = name !== "controls";
    root.classList.toggle("has-panel", Boolean(name));
    if (name === "skins") {
      highlightSkin(skinIndex);
    } else if (name === "controls") {
      controlsPanel.querySelector("button").focus({ preventScroll: true });
    }
  };

  const closePanel = () => {
    openPanel(null);
    highlightMenu(menuIndex);
  };

  const start = () => {
    if (starting) {
      return;
    }
    starting = true;
    // Fade to black, hand control to the game, then fade the new scene in.
    fade.classList.add("is-black");
    window.setTimeout(() => {
      active = false;
      root.hidden = true;
      handlers.onStart();
      window.requestAnimationFrame(() => fade.classList.remove("is-black"));
    }, reducedMotion ? 0 : 450);
  };

  const activate = (action) => {
    if (action === "start") {
      start();
    } else if (action === "skins") {
      openPanel("skins");
    } else if (action === "controls") {
      openPanel("controls");
    } else if (action === "skip") {
      handlers.onSkip();
    }
  };

  menuItems.forEach((item, index) => {
    item.addEventListener("click", () => {
      highlightMenu(index);
      activate(item.dataset.title);
    });
    item.addEventListener("pointerenter", () => {
      if (!panel) {
        menuIndex = index;
        menuItems.forEach((other, otherIndex) => other.classList.toggle("is-selected", otherIndex === index));
      }
    });
  });

  skinButtons.forEach((button, index) => {
    button.addEventListener("click", () => {
      setSkin(index);
      closePanel();
    });
    button.addEventListener("pointerenter", () => {
      skinCursor = index;
      skinButtons.forEach((other, otherIndex) => other.classList.toggle("is-selected", otherIndex === index));
    });
  });

  root.querySelectorAll("[data-title-back]").forEach((button) => {
    button.addEventListener("click", closePanel);
  });

  window.addEventListener("keydown", (event) => {
    if (!active || starting || root.hidden) {
      return;
    }
    // The title screen only reacts while the game section is visible.
    if (document.querySelector("#game-section")?.hidden) {
      return;
    }
    const key = event.code;
    if (key === "Escape" && panel) {
      event.preventDefault();
      closePanel();
      return;
    }
    if (panel === "skins") {
      if (key === "ArrowLeft" || key === "ArrowUp" || key === "KeyA" || key === "KeyW") {
        event.preventDefault();
        highlightSkin(skinCursor - 1);
      } else if (key === "ArrowRight" || key === "ArrowDown" || key === "KeyD" || key === "KeyS") {
        event.preventDefault();
        highlightSkin(skinCursor + 1);
      } else if (key === "Enter" || key === "NumpadEnter") {
        event.preventDefault();
        setSkin(skinCursor);
        closePanel();
      }
      return;
    }
    if (panel === "controls") {
      if (key === "Enter" || key === "NumpadEnter") {
        event.preventDefault();
        closePanel();
      }
      return;
    }
    if (key === "ArrowUp" || key === "KeyW") {
      event.preventDefault();
      highlightMenu(menuIndex - 1);
    } else if (key === "ArrowDown" || key === "KeyS") {
      event.preventDefault();
      highlightMenu(menuIndex + 1);
    } else if (key === "Enter" || key === "NumpadEnter") {
      event.preventDefault();
      activate(menuItems[menuIndex].dataset.title);
    }
  }, true);

  // Animated skin previews, redrawn every frame while the skin panel is open.
  const previews = skinButtons.map((button) => button.querySelector("canvas").getContext("2d"));
  const update = (now) => {
    if (panel !== "skins") {
      return;
    }
    previews.forEach((previewContext, index) => {
      previewContext.clearRect(0, 0, 16, 26);
      previewContext.fillStyle = "rgb(0 0 0 / 30%)";
      previewContext.fillRect(3, 24, 10, 1);
      sprite.draw(
        previewContext,
        0,
        0,
        { facing: "down", moving: true, walkTime: now / 1000 + index * 0.2 },
        now,
        index
      );
    });
  };

  const init = (options) => {
    handlers = options;
    setSkin(skinIndex);
    highlightMenu(0);
  };

  window.AdaTitle = Object.freeze({
    init,
    update,
    isActive: () => active,
    getSkin,
    setSkin,
    cycleSkin,
    skinName: () => sprite.skins[skinIndex].name
  });
})();
