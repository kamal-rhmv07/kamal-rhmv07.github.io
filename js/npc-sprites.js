// Pixel-art NPC sprites for "A Day at ADA".
// Every character is drawn in a 16x24 cell with a dark outline, shaded skin,
// hair highlights, eyes with glints, four facing directions and idle breathing.
// Appearance is data-driven through a `look` object (see ada.js for examples).
(() => {
  const OUTLINE = "#141922";
  const GOLD = "#e0b440";
  const shadeCache = new Map();

  // Lightens (amount > 0) or darkens (amount < 0) a #rrggbb colour.
  const shade = (hex, amount) => {
    const key = `${hex}|${amount}`;
    if (shadeCache.has(key)) {
      return shadeCache.get(key);
    }
    const channels = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));
    const adjusted = channels.map((channel) => Math.round(
      amount > 0 ? channel + (255 - channel) * amount : channel * (1 + amount)
    ));
    const result = `#${adjusted.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
    shadeCache.set(key, result);
    return result;
  };

  const buildColors = (look) => {
    const skin = look.skin || "#e1b18d";
    const hair = look.hair || "#2c2422";
    const top = look.top || "#4a5a78";
    const pants = look.pants || "#334156";
    const shoes = look.shoes || "#f2f1ec";
    return {
      skin,
      skinShade: shade(skin, -0.2),
      skinLight: shade(skin, 0.14),
      mouth: shade(skin, -0.4),
      h: hair,
      l: shade(hair, 0.32),
      d: shade(hair, -0.28),
      o: OUTLINE,
      top,
      topLight: shade(top, 0.22),
      topShade: shade(top, -0.24),
      sleeve: look.sleeve || top,
      sleeveLight: shade(look.sleeve || top, 0.2),
      pants,
      pantsLight: shade(pants, 0.22),
      pantsShade: shade(pants, -0.22),
      shoes,
      shoeLight: shade(shoes, 0.28),
      eye: look.eye || "#1b1d24",
      accent: look.accent || "#ffffff"
    };
  };

  // Hair shapes as [x, y, width, height, colour key] rectangles per view.
  // Keys: h = base, l = highlight, d = shadow, o = outline.
  const BACK_BASE = [[3, 2, 10, 8, "h"], [4, 2, 5, 1, "l"], [5, 9, 6, 1, "d"], [7, 4, 2, 3, "d"]];
  const SIDE_BASE = [
    [4, 2, 8, 3, "h"], [8, 3, 5, 7, "h"], [4, 4, 3, 1, "h"], [5, 2, 4, 1, "l"],
    [11, 6, 2, 1, "d"], [9, 9, 3, 1, "d"]
  ];
  const SHORT_FRONT = [
    [3, 2, 10, 3, "h"], [3, 4, 1, 3, "h"], [12, 4, 1, 3, "h"], [5, 4, 3, 1, "h"],
    [9, 4, 2, 1, "h"], [4, 2, 5, 1, "l"], [10, 3, 2, 1, "l"], [8, 3, 2, 1, "d"]
  ];
  const HAIR = {
    short: { front: SHORT_FRONT, back: BACK_BASE, side: SIDE_BASE, outline: [] },
    quiff: {
      front: [
        [3, 1, 10, 4, "h"], [3, 4, 1, 3, "h"], [12, 4, 1, 3, "h"], [5, 4, 5, 1, "h"],
        [4, 1, 6, 1, "l"], [4, 2, 3, 1, "l"], [9, 2, 3, 1, "d"]
      ],
      back: [...BACK_BASE, [3, 1, 10, 1, "h"], [4, 1, 5, 1, "l"]],
      side: [...SIDE_BASE, [4, 1, 8, 1, "h"], [6, 1, 4, 1, "l"]],
      outline: [[4, 0, 8, 1, "o"]],
      sideOutline: [[5, 0, 7, 1, "o"]]
    },
    long: {
      front: [
        [3, 2, 10, 3, "h"], [2, 3, 2, 12, "h"], [12, 3, 2, 12, "h"], [3, 4, 1, 3, "h"],
        [12, 4, 1, 3, "h"], [5, 4, 5, 1, "h"], [4, 2, 5, 1, "l"], [2, 13, 2, 2, "d"], [12, 13, 2, 2, "d"]
      ],
      back: [...BACK_BASE, [2, 6, 12, 9, "h"], [3, 14, 10, 1, "d"], [5, 9, 1, 4, "l"], [10, 10, 1, 3, "l"]],
      side: [...SIDE_BASE, [9, 9, 4, 7, "h"], [10, 14, 3, 2, "d"]],
      outline: [[1, 4, 1, 11, "o"], [14, 4, 1, 11, "o"], [2, 15, 12, 1, "o"]],
      sideOutline: [[13, 9, 1, 7, "o"], [9, 16, 4, 1, "o"]]
    },
    bun: {
      front: [...SHORT_FRONT, [6, 0, 4, 2, "h"], [7, 0, 2, 1, "l"]],
      back: [...BACK_BASE, [6, 0, 4, 3, "h"], [7, 0, 2, 1, "l"]],
      side: [...SIDE_BASE, [9, 0, 4, 3, "h"], [10, 0, 2, 1, "l"]],
      outline: [[6, -1, 4, 1, "o"], [5, 0, 1, 2, "o"], [10, 0, 1, 2, "o"]],
      sideOutline: [[9, -1, 4, 1, "o"]]
    },
    curly: {
      front: [
        [2, 2, 12, 4, "h"], [2, 4, 2, 5, "h"], [12, 4, 2, 5, "h"], [3, 1, 10, 1, "h"],
        [4, 4, 8, 1, "h"], [3, 2, 3, 1, "l"], [8, 2, 2, 1, "l"], [11, 3, 2, 1, "l"],
        [2, 8, 1, 1, "d"], [13, 8, 1, 1, "d"]
      ],
      back: [[2, 2, 12, 8, "h"], [3, 1, 10, 1, "h"], [3, 3, 3, 1, "l"], [9, 4, 2, 1, "l"], [3, 9, 10, 1, "d"], [7, 5, 2, 2, "d"]],
      side: [...SIDE_BASE, [4, 1, 9, 1, "h"], [9, 2, 4, 9, "h"], [10, 4, 2, 1, "l"]],
      outline: [[3, 0, 10, 1, "o"], [1, 2, 1, 7, "o"], [14, 2, 1, 7, "o"]],
      sideOutline: [[4, 0, 9, 1, "o"], [13, 2, 1, 9, "o"]]
    },
    buzz: {
      front: [[3, 2, 10, 2, "h"], [3, 4, 1, 2, "h"], [12, 4, 1, 2, "h"], [5, 2, 5, 1, "l"]],
      back: [[3, 2, 10, 5, "h"], [5, 2, 5, 1, "l"], [3, 7, 10, 1, "d"]],
      side: [[4, 2, 8, 2, "h"], [8, 4, 4, 3, "h"], [5, 2, 4, 1, "l"]],
      outline: []
    }
  };

  const paintRects = (p, rects, colors) => {
    for (const [x, y, width, height, key] of rects) {
      p(x, y, width, height, colors[key]);
    }
  };

  // ---- Adult outfits -------------------------------------------------

  const outfitFront = (p, look, c) => {
    switch (look.outfit) {
      case "hoodie":
        p(4, 10, 8, 2, c.topShade);
        p(6, 10, 4, 1, c.skin);
        p(6, 11, 4, 1, c.skinShade);
        p(6, 12, 1, 3, "#f1f1ec");
        p(9, 12, 1, 3, "#f1f1ec");
        p(5, 15, 6, 2, c.topShade);
        p(5, 15, 6, 1, c.topLight);
        break;
      case "denim":
        p(6, 11, 4, 7, look.inner || "#f1f1ec");
        p(5, 11, 1, 7, c.topShade);
        p(10, 11, 1, 7, c.topShade);
        p(5, 10, 2, 2, c.topLight);
        p(9, 10, 2, 2, c.topLight);
        p(5, 13, 1, 2, c.topLight);
        p(10, 13, 1, 2, c.topLight);
        p(6, 17, 4, 1, c.topShade);
        break;
      case "sweater": {
        const shirt = look.shirt || "#f4f2ea";
        p(6, 10, 4, 1, shirt);
        p(5, 10, 1, 2, shirt);
        p(10, 10, 1, 2, shirt);
        p(7, 11, 2, 1, c.skinShade);
        p(4, 17, 8, 1, shirt);
        p(5, 13, 1, 1, c.topLight);
        p(7, 15, 1, 1, c.topLight);
        p(9, 13, 1, 1, c.topLight);
        p(10, 15, 1, 1, c.topLight);
        break;
      }
      case "uniform":
        p(6, 10, 4, 1, "#e8ecef");
        p(6, 10, 1, 2, "#e8ecef");
        p(9, 10, 1, 2, "#e8ecef");
        p(7, 11, 2, 5, "#0b0f16");
        p(3, 10, 2, 2, GOLD);
        p(11, 10, 2, 2, GOLD);
        p(5, 12, 3, 3, c.topShade);
        p(5, 12, 3, 1, c.topLight);
        p(9, 12, 2, 2, GOLD);
        p(9, 12, 1, 1, "#fff1a8");
        p(4, 16, 8, 1, "#0b0e12");
        p(7, 16, 2, 1, "#c9cdd1");
        p(10, 15, 2, 3, "#2b3038");
        p(10, 15, 2, 1, "#6a7280");
        p(11, 13, 1, 2, "#2b3038");
        p(10, 17, 1, 1, "#e14b4b");
        break;
      case "chef":
        p(6, 10, 4, 1, "#d6d4c9");
        p(7, 11, 2, 1, "#c0392b");
        p(6, 12, 1, 1, "#bfbdb2");
        p(9, 12, 1, 1, "#bfbdb2");
        p(5, 11, 1, 2, look.apron || "#2f5a68");
        p(10, 11, 1, 2, look.apron || "#2f5a68");
        p(5, 13, 6, 5, look.apron || "#2f5a68");
        p(6, 12, 4, 1, look.apron || "#2f5a68");
        p(6, 16, 4, 2, shade(look.apron || "#2f5a68", 0.2));
        p(5, 13, 1, 4, shade(look.apron || "#2f5a68", -0.2));
        break;
      case "blazer":
        p(7, 11, 2, 2, "#e9eef2");
        p(7, 13, 2, 3, "#e9eef2");
        p(6, 10, 1, 2, "#e9eef2");
        p(9, 10, 1, 2, "#e9eef2");
        p(6, 12, 1, 4, c.topLight);
        p(9, 12, 1, 4, c.topLight);
        p(5, 12, 1, 2, c.topShade);
        p(10, 12, 1, 2, c.topShade);
        p(10, 14, 2, 1, "#a43a52");
        p(8, 16, 1, 1, "#0b0f16");
        break;
      default:
        p(6, 10, 4, 1, c.topShade);
        p(7, 13, 2, 2, c.topLight);
    }
  };

  const outfitBack = (p, look, c) => {
    switch (look.outfit) {
      case "hoodie":
        p(5, 11, 6, 3, c.topShade);
        p(6, 11, 4, 1, c.top);
        p(5, 15, 6, 1, c.topShade);
        break;
      case "denim":
        p(5, 11, 6, 1, c.topLight);
        p(8, 12, 1, 6, c.topShade);
        p(4, 16, 8, 1, c.topShade);
        break;
      case "uniform":
        p(3, 10, 2, 2, GOLD);
        p(11, 10, 2, 2, GOLD);
        p(5, 12, 6, 1, "#cdd5df");
        p(4, 16, 8, 1, "#0b0e12");
        p(10, 14, 2, 3, "#2b3038");
        break;
      case "chef":
        p(4, 14, 8, 1, look.apron || "#2f5a68");
        p(7, 14, 2, 3, look.apron || "#2f5a68");
        p(6, 10, 4, 1, "#d6d4c9");
        break;
      case "blazer":
        p(8, 12, 1, 6, c.topShade);
        p(5, 11, 6, 1, c.topLight);
        break;
      default:
        p(6, 10, 4, 1, c.topShade);
    }
  };

  const outfitSide = (p, look, c) => {
    switch (look.outfit) {
      case "hoodie":
        p(8, 10, 3, 2, c.topShade);
        p(5, 15, 5, 2, c.topShade);
        break;
      case "denim":
        p(5, 10, 2, 2, c.topLight);
        p(5, 12, 1, 5, look.inner || "#f1f1ec");
        break;
      case "sweater":
        p(5, 10, 3, 1, look.shirt || "#f4f2ea");
        p(5, 17, 6, 1, look.shirt || "#f4f2ea");
        break;
      case "uniform":
        p(5, 10, 3, 1, "#e8ecef");
        p(5, 12, 1, 2, GOLD);
        p(4, 16, 8, 1, "#0b0e12");
        p(10, 14, 2, 3, "#2b3038");
        p(11, 12, 1, 2, "#2b3038");
        break;
      case "chef":
        p(5, 12, 3, 6, look.apron || "#2f5a68");
        p(5, 10, 3, 1, "#d6d4c9");
        break;
      case "blazer":
        p(5, 11, 1, 5, "#e9eef2");
        p(6, 12, 1, 4, c.topLight);
        break;
      default:
        p(5, 10, 3, 1, c.topShade);
    }
  };

  // ---- Accessories ---------------------------------------------------

  const drawHeadphones = (p, view, color) => {
    const cup = shade(color, 0.3);
    if (view === "front") {
      p(4, 10, 1, 1, color);
      p(11, 10, 1, 1, color);
      p(5, 11, 1, 1, color);
      p(10, 11, 1, 1, color);
      p(3, 11, 3, 4, OUTLINE);
      p(10, 11, 3, 4, OUTLINE);
      p(4, 12, 1, 2, cup);
      p(11, 12, 1, 2, cup);
    } else if (view === "back") {
      p(4, 10, 8, 1, color);
      p(3, 11, 3, 3, OUTLINE);
      p(10, 11, 3, 3, OUTLINE);
      p(4, 12, 1, 1, cup);
      p(11, 12, 1, 1, cup);
    } else {
      p(5, 10, 6, 1, color);
      p(5, 11, 4, 4, OUTLINE);
      p(6, 12, 2, 2, cup);
    }
  };

  const drawGlasses = (p, view, frame) => {
    if (view === "front") {
      p(4, 5, 8, 1, frame);
      p(4, 8, 3, 1, frame);
      p(9, 8, 3, 1, frame);
      p(4, 5, 1, 4, frame);
      p(7, 5, 1, 4, frame);
      p(8, 5, 1, 4, frame);
      p(11, 5, 1, 4, frame);
      p(5, 6, 1, 1, "rgb(255 255 255 / 55%)");
      p(9, 6, 1, 1, "rgb(255 255 255 / 55%)");
    } else if (view === "side") {
      p(4, 5, 4, 1, frame);
      p(4, 8, 4, 1, frame);
      p(4, 5, 1, 4, frame);
      p(7, 5, 1, 4, frame);
      p(8, 6, 4, 1, frame);
      p(5, 6, 1, 1, "rgb(255 255 255 / 55%)");
    }
  };

  const drawBackpackBack = (p, color) => {
    p(3, 11, 10, 8, OUTLINE);
    p(4, 12, 8, 6, color);
    p(4, 12, 8, 1, shade(color, 0.25));
    p(5, 15, 6, 3, shade(color, -0.2));
    p(5, 15, 6, 1, shade(color, 0.1));
    p(7, 13, 2, 1, shade(color, 0.4));
  };

  const drawBackpackFront = (p, color) => {
    p(4, 11, 1, 6, OUTLINE);
    p(11, 11, 1, 6, OUTLINE);
    p(4, 12, 1, 4, color);
    p(11, 12, 1, 4, color);
  };

  const drawBackpackSide = (p, color) => {
    p(10, 11, 4, 9, OUTLINE);
    p(11, 12, 2, 7, color);
    p(11, 12, 2, 1, shade(color, 0.3));
    p(11, 16, 2, 3, shade(color, -0.2));
    p(6, 11, 1, 5, color);
  };

  // ---- Adult body ----------------------------------------------------

  const drawLegs = (p, c, view, swing, seated) => {
    if (seated) {
      if (view === "side") {
        p(1, 18, 9, 3, OUTLINE);
        p(2, 18, 8, 2, c.pants);
        p(2, 18, 8, 1, c.pantsLight);
        p(0, 19, 3, 5, OUTLINE);
        p(1, 20, 1, 3, c.shoes);
      } else {
        p(3, 17, 10, 4, OUTLINE);
        p(4, 17, 8, 3, c.pants);
        p(8, 17, 1, 3, c.pantsShade);
        p(2, 21, 5, 3, OUTLINE);
        p(3, 21, 3, 2, c.shoes);
        p(9, 21, 5, 3, OUTLINE);
        p(10, 21, 3, 2, c.shoes);
      }
      return;
    }
    if (view === "side") {
      const back = 6 - swing;
      const front = 6 + swing;
      p(back, 17, 4, 7, OUTLINE);
      p(back + 1, 17, 2, 5, c.pantsShade);
      p(back - 1, 21, 5, 3, OUTLINE);
      p(back, 21, 3, 2, c.shoes);
      p(front, 17, 4, 7, OUTLINE);
      p(front + 1, 17, 2, 5, c.pants);
      p(front + 1, 17, 1, 5, c.pantsLight);
      p(front - 1, 21, 5, 3, OUTLINE);
      p(front, 21, 3, 2, c.shoes);
      p(front, 21, 3, 1, c.shoeLight);
      return;
    }
    for (const [x, offset] of [[3, swing], [9, -swing]]) {
      p(x + offset, 17, 5, 7, OUTLINE);
      p(x + 1 + offset, 17, 3, 5, c.pants);
      if (view === "front") {
        p(x + 1 + offset, 17, 1, 5, c.pantsLight);
      } else {
        p(x + 3 + offset, 17, 1, 5, c.pantsShade);
      }
      p(x + offset, 21, 5, 3, OUTLINE);
      p(x + 1 + offset, 21, 3, 2, c.shoes);
      p(x + 1 + offset, 21, 3, 1, c.shoeLight);
    }
  };

  const drawArms = (p, look, c, view, swing) => {
    const skinStart = look.shortSleeve ? 3 : 5;
    const arm = (x, y) => {
      p(x - 1, y, 4, 7, OUTLINE);
      p(x, y + 1, 2, 7 - 3, c.sleeve);
      p(x, y + 1, 1, 3, c.sleeveLight);
      p(x, y + skinStart, 2, 7 - skinStart, c.skin);
    };
    if (view === "side") {
      const armX = 7 + swing;
      p(armX - 1, 11, 4, 7, OUTLINE);
      p(armX, 12, 2, 4, c.sleeve);
      p(armX, 12, 1, 3, c.sleeveLight);
      p(armX, 11 + skinStart, 2, 7 - skinStart, c.skin);
      return;
    }
    arm(2, 11 + swing);
    arm(12, 11 - swing);
  };

  const drawHead = (p, look, c, view) => {
    const hair = HAIR[look.hairStyle] || HAIR.short;
    p(3, 1, 10, 10, OUTLINE);
    paintRects(p, view === "side" ? hair.sideOutline || [] : hair.outline, c);
    if (view === "back") {
      p(4, 4, 8, 6, c.skin);
      paintRects(p, hair.back, c);
      p(6, 10, 4, 1, c.skinShade);
    } else if (view === "side") {
      p(4, 4, 7, 6, c.skin);
      p(3, 7, 1, 2, c.skin);
      p(3, 8, 1, 1, c.skinShade);
      p(4, 5, 1, 4, c.skinLight);
      p(5, 6, 2, 2, c.eye);
      p(5, 6, 1, 1, "#ffffff");
      p(4, 5, 3, 1, c.d);
      p(5, 9, 2, 1, c.mouth);
      paintRects(p, hair.side, c);
      p(8, 6, 2, 3, c.skinShade);
      p(9, 7, 1, 1, c.skin);
    } else {
      p(4, 4, 8, 6, c.skin);
      p(4, 5, 1, 4, c.skinShade);
      p(11, 5, 1, 4, c.skinShade);
      p(6, 4, 4, 1, c.skinLight);
      p(5, 6, 2, 2, c.eye);
      p(9, 6, 2, 2, c.eye);
      p(5, 6, 1, 1, "#ffffff");
      p(9, 6, 1, 1, "#ffffff");
      p(6, 8, 1, 1, shade(c.eye, 0.25));
      p(10, 8, 1, 1, shade(c.eye, 0.25));
      p(5, 5, 2, 1, c.d);
      p(9, 5, 2, 1, c.d);
      p(8, 8, 1, 1, c.skinShade);
      p(7, 9, 2, 1, c.mouth);
      paintRects(p, hair.front, c);
    }
    if (look.cap) {
      drawCap(p, look.cap, view, c);
    }
    if (look.glasses) {
      drawGlasses(p, view, look.glassColor || "#8b94a3");
    }
  };

  // Uniform cap or chef cap sitting on top of the head.
  const drawCap = (p, cap, view, c) => {
    const base = cap.color;
    const light = shade(base, 0.25);
    const dark = shade(base, -0.3);
    if (cap.style === "chef") {
      p(4, -1, 8, 1, OUTLINE);
      p(3, 0, 1, 3, OUTLINE);
      p(12, 0, 1, 3, OUTLINE);
      p(4, 0, 8, 3, base);
      p(4, 0, 8, 1, light);
      p(3, 3, 10, 1, dark);
      p(5, 2, 1, 1, dark);
      p(10, 1, 1, 1, dark);
      if (view !== "front") {
        p(3, 3, 10, 2, dark);
      }
      return;
    }
    if (view === "side") {
      p(4, -1, 8, 1, OUTLINE);
      p(4, 0, 8, 3, base);
      p(4, 0, 8, 1, light);
      p(1, 3, 5, 2, OUTLINE);
      p(2, 3, 4, 1, dark);
      p(8, 3, 4, 3, base);
      p(5, 1, 2, 1, GOLD);
    } else if (view === "back") {
      p(3, -1, 10, 1, OUTLINE);
      p(3, 0, 10, 6, base);
      p(3, 0, 10, 1, light);
      p(4, 5, 8, 1, dark);
      p(6, 2, 4, 1, light);
    } else {
      p(3, -1, 10, 1, OUTLINE);
      p(3, 0, 10, 3, base);
      p(3, 0, 10, 1, light);
      p(3, 3, 10, 2, OUTLINE);
      p(4, 3, 8, 1, dark);
      p(7, 1, 2, 2, GOLD);
      p(7, 1, 1, 1, "#fff1a8");
      p(3, 5, 1, 2, c.h);
      p(12, 5, 1, 2, c.h);
    }
  };

  const drawAdult = (p, look, c, view, swing, seated) => {
    drawLegs(p, c, view, swing, seated);
    if (view === "side" && look.backpack) {
      drawBackpackSide(p, look.backpack);
    }
    if (view !== "side" && !(look.armsCrossed && view === "front")) {
      drawArms(p, look, c, view, swing);
    }

    if (view === "side") {
      p(4, 10, 8, 9, OUTLINE);
      p(5, 11, 6, 7, c.top);
      p(5, 11, 3, 1, c.topLight);
      p(5, 17, 6, 1, c.topShade);
      p(6, 10, 3, 2, c.skin);
      outfitSide(p, look, c);
      drawArms(p, look, c, view, swing);
      if (look.backpack) {
        p(6, 11, 1, 5, look.backpack);
      }
      if (look.headphones) {
        drawHeadphones(p, view, look.headphones);
      }
    } else {
      p(3, 10, 10, 9, OUTLINE);
      p(4, 11, 8, 7, c.top);
      p(5, 11, 5, 1, c.topLight);
      p(4, 12, 1, 5, c.topShade);
      p(4, 17, 8, 1, c.topShade);
      p(6, 10, 4, 2, c.skin);
      if (view === "front") {
        outfitFront(p, look, c);
        if (look.armsCrossed) {
          p(2, 13, 12, 5, OUTLINE);
          p(3, 14, 10, 3, c.sleeve);
          p(3, 14, 10, 1, c.sleeveLight);
          p(3, 15, 2, 2, c.skin);
          p(11, 15, 2, 2, c.skin);
          p(7, 14, 2, 1, c.topShade);
        }
        if (look.backpack) {
          drawBackpackFront(p, look.backpack);
        }
      } else {
        outfitBack(p, look, c);
        if (look.backpack) {
          drawBackpackBack(p, look.backpack);
        }
      }
      if (look.headphones) {
        drawHeadphones(p, view, look.headphones);
      }
    }
    drawHead(p, look, c, view);
  };

  // ---- Kids ----------------------------------------------------------

  const KID_HAIR = {
    bowl: {
      front: [[3, 3, 10, 3, "h"], [2, 5, 2, 4, "h"], [12, 5, 2, 4, "h"], [5, 6, 6, 1, "h"], [5, 3, 4, 1, "l"], [10, 4, 1, 1, "l"]],
      outline: [[4, 2, 8, 1, "o"]],
      extra: []
    },
    pigtails: {
      front: [[3, 3, 10, 3, "h"], [2, 5, 2, 3, "h"], [12, 5, 2, 3, "h"], [5, 6, 6, 1, "h"], [5, 3, 4, 1, "l"], [10, 4, 1, 1, "l"]],
      outline: [[4, 2, 8, 1, "o"], [0, 7, 1, 5, "o"], [15, 7, 1, 5, "o"]],
      extra: [[1, 8, 2, 4, "h"], [13, 8, 2, 4, "h"], [1, 7, 2, 1, "accent"], [13, 7, 2, 1, "accent"], [1, 8, 1, 2, "l"], [13, 8, 1, 2, "l"]]
    },
    spiky: {
      front: [[3, 3, 10, 3, "h"], [2, 5, 2, 3, "h"], [12, 5, 2, 3, "h"], [3, 1, 3, 2, "h"], [6, 0, 3, 3, "h"], [10, 1, 3, 2, "h"], [5, 6, 3, 1, "h"], [10, 6, 1, 1, "h"], [6, 0, 1, 1, "l"], [4, 3, 3, 1, "l"]],
      outline: [],
      extra: []
    }
  };

  const drawKid = (p, look, c, view, facing) => {
    const hair = KID_HAIR[look.hairStyle] || KID_HAIR.bowl;
    const accent = c.accent;
    // Legs and shoes
    p(4, 19, 4, 5, OUTLINE);
    p(5, 19, 2, 3, c.pants);
    p(8, 19, 4, 5, OUTLINE);
    p(9, 19, 2, 3, c.pants);
    p(5, 22, 2, 1, c.shoes);
    p(9, 22, 2, 1, c.shoes);
    // Arms
    p(1, 14, 4, 5, OUTLINE);
    p(2, 15, 2, 2, c.sleeve);
    p(2, 17, 2, 2, c.skin);
    p(11, 14, 4, 5, OUTLINE);
    p(12, 15, 2, 2, c.sleeve);
    p(12, 17, 2, 2, c.skin);
    // Torso
    p(4, 13, 8, 7, OUTLINE);
    p(5, 14, 6, 5, c.top);
    p(5, 14, 3, 1, c.topLight);
    p(5, 18, 6, 1, c.topShade);
    if (view !== "back") {
      p(5, 16, 6, 1, accent);
      if (look.emblem) {
        p(7, 14, 2, 2, accent);
      }
    } else {
      p(5, 16, 6, 1, c.topShade);
    }
    // Round head
    p(4, 3, 8, 1, OUTLINE);
    p(3, 4, 10, 1, OUTLINE);
    p(2, 5, 12, 8, OUTLINE);
    p(3, 13, 10, 1, OUTLINE);
    p(4, 14, 8, 1, OUTLINE);
    paintRects(p, hair.outline, c);
    if (view === "back") {
      p(3, 4, 10, 9, c.h);
      p(4, 4, 5, 1, c.l);
      p(4, 12, 8, 1, c.d);
      paintRects(p, hair.extra, { ...c, accent });
      return;
    }
    p(4, 4, 8, 1, c.skin);
    p(3, 5, 10, 8, c.skin);
    p(4, 13, 8, 1, c.skin);
    p(3, 6, 1, 6, c.skinShade);
    // Side-facing kids glance sideways; right-facing sprites are mirrored later.
    const shift = facing === "left" || facing === "right" ? -1 : 0;
    p(5 + shift, 8, 2, 3, c.eye);
    p(9 + shift, 8, 2, 3, c.eye);
    p(5 + shift, 8, 1, 1, "#ffffff");
    p(9 + shift, 8, 1, 1, "#ffffff");
    p(6 + shift, 10, 1, 1, "#9ec9e8");
    p(10 + shift, 10, 1, 1, "#9ec9e8");
    p(5 + shift, 7, 2, 1, c.d);
    p(9 + shift, 7, 2, 1, c.d);
    p(4 + shift, 11, 2, 1, "#f09a94");
    p(10 + shift, 11, 2, 1, "#f09a94");
    p(7 + shift, 12, 2, 1, "#a24a4a");
    paintRects(p, hair.front, c);
    paintRects(p, hair.extra, { ...c, accent });
  };

  // ---- Public entry point --------------------------------------------

  const fallbackLook = (palette = {}) => ({
    hair: palette.H,
    skin: palette.S,
    top: palette.T,
    pants: palette.P,
    hairStyle: "short",
    outfit: "tee"
  });

  const draw = (context, x, y, character, now) => {
    const look = character.look || fallbackLook(character.palette);
    const colors = buildColors(look);
    const facing = character.facing || "down";
    const seated = Boolean(character.seated);
    const moving = Boolean(character.moving);
    const phase = moving ? Math.floor(character.walkTime * 12) % 4 : 0;
    const swing = moving ? [-1, 0, 1, 0][phase] : 0;
    const breathing = moving ? 0 : Math.round(Math.sin(now * 0.003 + character.x * 0.07) * 0.5);
    const view = facing === "left" || facing === "right"
      ? "side"
      : seated || facing === "down" ? "front" : "back";
    const mirrored = facing === "right";

    const p = (px, py, width, height, color) => {
      context.fillStyle = color;
      context.fillRect(x + px, y + breathing + py, width, height);
    };

    context.save();
    if (mirrored) {
      context.translate(x * 2 + 16, 0);
      context.scale(-1, 1);
    }
    if (look.kind === "kid") {
      drawKid(p, look, colors, view, facing);
    } else {
      drawAdult(p, look, colors, view, swing, seated);
    }
    context.restore();
  };

  window.AdaNpcSprites = { draw };
})();


