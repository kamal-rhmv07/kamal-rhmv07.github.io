(() => {
  // World and viewport use native 16-pixel tiles; CSS scales the canvas crisply.
  const TILE = 16;
  const VIEW_WIDTH = 320;
  const VIEW_HEIGHT = 192;
  const MAP_WIDTH = 60;
  const MAP_HEIGHT = 38;
  const PLAYER_SPEED = 68;
  const canvas = document.querySelector("#ada-canvas");
  const context = canvas.getContext("2d");
  const gameSection = document.querySelector("#game-section");
  const skipButton = document.querySelector("#skip-game");
  const skipInfo = document.querySelector("#skip-info");
  const questGoal = document.querySelector("#quest-goal");
  const roomChecklist = document.querySelector("#room-checklist");
  const actionButton = document.querySelector("#action-button");
  const pressedKeys = new Set();
  const visitedRooms = new Set(["lobby"]);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
  const tileKey = (x, y) => `${x},${y}`;

  // Map construction: the building is one connected floor plan with open doorways.
  const map = Array.from({ length: MAP_HEIGHT }, () => Array(MAP_WIDTH).fill("floor"));
  for (let x = 0; x < MAP_WIDTH; x += 1) {
    map[0][x] = "wall";
    map[MAP_HEIGHT - 1][x] = "wall";
  }
  for (let y = 0; y < MAP_HEIGHT; y += 1) {
    map[y][0] = "wall";
    map[y][MAP_WIDTH - 1] = "wall";
  }

  const topDoors = [
    { start: 8, label: "101", signY: 15 },
    { start: 27, label: "B011", signY: 15 },
    { start: 45, label: "COMPUTER LAB", signY: 15 }
  ];
  const lowerDoors = [
    { start: 9, label: "LOBBY", signY: 21 },
    { start: 47, label: "INSTRUCTOR", signY: 21 }
  ];

  for (let x = 1; x < MAP_WIDTH - 1; x += 1) {
    map[16][x] = topDoors.some(({ start }) => x === start || x === start + 1) ? "floor" : "wall";
    map[22][x] = lowerDoors.some(({ start }) => x === start || x === start + 1) ? "floor" : "wall";
  }

  for (let y = 1; y <= 16; y += 1) {
    map[y][18] = "wall";
    map[y][19] = "wall";
    map[y][36] = "wall";
    map[y][37] = "wall";
  }
  for (let y = 22; y < MAP_HEIGHT - 1; y += 1) {
    for (let x = 19; x <= 38; x += 1) {
      map[y][x] = "wall";
    }
  }

  for (const x of [6, 7, 8, 27, 28, 29, 46, 47, 48]) {
    map[0][x] = "window";
  }
  for (const y of [6, 7, 27, 28]) {
    map[y][0] = "window";
    map[y][MAP_WIDTH - 1] = "window";
  }

  const solidTiles = new Set();
  const decorations = [];
  const addDecoration = (decoration) => {
    decorations.push(decoration);
    if (decoration.blocks !== false) {
      const width = decoration.tileWidth || 1;
      const height = decoration.tileHeight || 1;
      for (let y = decoration.y; y < decoration.y + height; y += 1) {
        for (let x = decoration.x; x < decoration.x + width; x += 1) {
          solidTiles.add(tileKey(x, y));
        }
      }
    }
  };

  // Room furnishings and landmarks.
  addDecoration({ type: "whiteboard", x: 5, y: 1, width: 76, text: "CLASSROOM" });
  addDecoration({ type: "desk", x: 3, y: 4, tileWidth: 2 });
  addDecoration({ type: "desk", x: 8, y: 4, tileWidth: 2 });
  addDecoration({ type: "desk", x: 13, y: 4, tileWidth: 2 });
  addDecoration({ type: "desk", x: 3, y: 9, tileWidth: 2 });
  addDecoration({ type: "desk", x: 8, y: 9, tileWidth: 2 });
  addDecoration({ type: "desk", x: 13, y: 9, tileWidth: 2 });
  addDecoration({ type: "plant", x: 2, y: 2 });
  addDecoration({ type: "plant", x: 16, y: 13 });

  addDecoration({ type: "workbench", x: 21, y: 4, tileWidth: 3 });
  addDecoration({ type: "workbench", x: 28, y: 4, tileWidth: 3 });
  addDecoration({ type: "workbench", x: 21, y: 10, tileWidth: 3 });
  addDecoration({ type: "workbench", x: 28, y: 10, tileWidth: 3 });
  addDecoration({ type: "plant", x: 33, y: 2 });

  addDecoration({ type: "whiteboard", x: 40, y: 1, width: 96, text: "COMPUTER LAB" });
  for (const y of [4, 9]) {
    for (const x of [39, 44, 49, 54]) {
      addDecoration({ type: "computer", x, y, tileWidth: 2 });
    }
  }
  addDecoration({ type: "plant", x: 56, y: 13 });

  addDecoration({ type: "welcome", x: 2, y: 26, blocks: false });
  addDecoration({ type: "reception", x: 3, y: 27, tileWidth: 4 });
  addDecoration({ type: "mat", x: 8, y: 34, tileWidth: 3, blocks: false });
  addDecoration({ type: "plant", x: 2, y: 33 });
  addDecoration({ type: "plant", x: 16, y: 24 });
  addDecoration({ type: "bench", x: 21, y: 19, tileWidth: 2 });
  addDecoration({ type: "bench", x: 34, y: 19, tileWidth: 2 });
  addDecoration({ type: "plant", x: 56, y: 19 });

  addDecoration({ type: "whiteboard", x: 43, y: 24, width: 96, text: "SITE 1101" });
  addDecoration({ type: "teacherDesk", x: 47, y: 27, tileWidth: 3 });
  addDecoration({ type: "plant", x: 56, y: 33 });

  const rooms = [
    { id: "room101", x1: 1, x2: 17, y1: 1, y2: 15 },
    { id: "makerspace", x1: 20, x2: 35, y1: 1, y2: 15 },
    { id: "computerLab", x1: 38, x2: 58, y1: 1, y2: 15 },
    { id: "lobby", x1: 1, x2: 18, y1: 23, y2: 36 },
    { id: "instructor", x1: 39, x2: 58, y1: 23, y2: 36 }
  ];

  const doorways = [
    ...topDoors.map((door) => ({ ...door, y: 16 })),
    ...lowerDoors.map((door) => ({ ...door, y: 22 }))
  ];

  // Player and NPC data are kept separate from map art and collision geometry.
  const player = {
    x: 7 * TILE + TILE / 2,
    y: 32 * TILE + TILE / 2,
    facing: "down",
    walkTime: 0,
    moving: false,
    actionUntil: 0,
    palette: {
      H: "#39251e",
      S: "#d9a77f",
      E: "#171717",
      T: "#13233c",
      P: "#30323a",
      B: "#17191d"
    }
  };

  const npcs = [
    {
      name: "Student",
      x: 6 * TILE + 8,
      y: 7 * TILE + 14,
      facing: "down",
      palette: { H: "#2c2422", S: "#e1b18d", E: "#171717", T: "#a34642", P: "#334156", B: "#17191d" }
    },
    {
      name: "Student",
      x: 12 * TILE + 8,
      y: 12 * TILE + 14,
      facing: "left",
      palette: { H: "#ba8148", S: "#e8bb94", E: "#171717", T: "#568268", P: "#453b39", B: "#17191d" }
    },
    {
      name: "Student",
      x: 33 * TILE + 8,
      y: 13 * TILE + 14,
      facing: "up",
      palette: { H: "#34221c", S: "#c99272", E: "#171717", T: "#9868a8", P: "#323747", B: "#17191d" }
    },
    {
      name: "Student",
      x: 52 * TILE + 8,
      y: 13 * TILE + 14,
      facing: "right",
      palette: { H: "#1d1b19", S: "#e3b18d", E: "#171717", T: "#c58c3c", P: "#39454f", B: "#17191d" }
    },
    {
      name: "Mr. Shahaliyev",
      role: "instructor",
      x: 51 * TILE + 8,
      y: 31 * TILE + 14,
      facing: "down",
      actionUntil: 0,
      palette: { H: "#302720", S: "#d4a47f", E: "#171717", T: "#25354a", P: "#1c2837", B: "#111820", G: "#dce8f1" }
    }
  ];
  const instructor = npcs.find((npc) => npc.role === "instructor");
  let questComplete = false;

  const camera = {
    x: clamp(player.x - VIEW_WIDTH / 2, 0, MAP_WIDTH * TILE - VIEW_WIDTH),
    y: clamp(player.y - VIEW_HEIGHT / 2, 0, MAP_HEIGHT * TILE - VIEW_HEIGHT)
  };

  // Rendering helpers draw the tile map, furniture, pixel characters, and signs.
  const drawFloorTile = (x, y, tileX, tileY) => {
    const tone = (tileX * 7 + tileY * 11) % 4;
    const floorColors = ["#d9d3c8", "#ded8cd", "#d4cec3", "#e1dbd0"];
    context.fillStyle = floorColors[tone];
    context.fillRect(x, y, TILE, TILE);
    context.fillStyle = "#c8c0b5";
    context.fillRect(x, y + TILE - 1, TILE, 1);
    context.fillRect(x + TILE - 1, y, 1, TILE);
    if ((tileX + tileY) % 3 === 0) {
      context.fillStyle = "rgb(255 255 255 / 28%)";
      context.fillRect(x + 3, y + 4, 2, 1);
      context.fillRect(x + 10, y + 11, 2, 1);
    }
  };

  const drawWallTile = (x, y) => {
    context.fillStyle = "#f2f2ee";
    context.fillRect(x, y, TILE, TILE);
    context.fillStyle = "#e2e5e7";
    context.fillRect(x, y, TILE, 3);
    context.fillStyle = "#c6cbd0";
    context.fillRect(x, y + 12, TILE, 3);
    context.fillStyle = "#aeb5bc";
    context.fillRect(x, y + 15, TILE, 1);
  };

  const drawWindowTile = (x, y) => {
    drawWallTile(x, y);
    context.fillStyle = "#9dc9dc";
    context.fillRect(x + 3, y + 3, 10, 9);
    context.fillStyle = "#d9f0f7";
    context.fillRect(x + 4, y + 4, 3, 7);
    context.fillStyle = "#718da0";
    context.fillRect(x + 7, y + 7, 1, 5);
    context.fillRect(x + 3, y + 11, 10, 1);
  };

  const drawMap = () => {
    const firstX = Math.max(0, Math.floor(camera.x / TILE));
    const firstY = Math.max(0, Math.floor(camera.y / TILE));
    const lastX = Math.min(MAP_WIDTH, firstX + Math.ceil(VIEW_WIDTH / TILE) + 2);
    const lastY = Math.min(MAP_HEIGHT, firstY + Math.ceil(VIEW_HEIGHT / TILE) + 2);

    for (let tileY = firstY; tileY < lastY; tileY += 1) {
      for (let tileX = firstX; tileX < lastX; tileX += 1) {
        const x = tileX * TILE - camera.x;
        const y = tileY * TILE - camera.y;
        const tile = map[tileY][tileX];
        if (tile === "window") {
          drawWindowTile(x, y);
        } else if (tile === "wall") {
          drawWallTile(x, y);
        } else {
          drawFloorTile(x, y, tileX, tileY);
        }
      }
    }
  };

  const drawPlaque = (door) => {
    const textWidth = Math.max(18, door.label.length * 4 + 4);
    const x = door.start * TILE + TILE - textWidth / 2 - camera.x;
    const y = door.signY * TILE + 2 - camera.y;
    context.fillStyle = "#344453";
    context.fillRect(x, y, textWidth, 9);
    context.fillStyle = "#eef3f6";
    context.fillRect(x + 1, y + 1, textWidth - 2, 7);
    context.fillStyle = "#263748";
    context.font = "bold 4px monospace";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(door.label, x + textWidth / 2, y + 4.5, textWidth - 2);
  };

  const drawDoorway = (door) => {
    const x = door.start * TILE - camera.x;
    const y = door.y * TILE - camera.y;
    context.fillStyle = "#53606b";
    context.fillRect(x, y, TILE * 2, TILE);
    context.fillStyle = "#c4cbd0";
    context.fillRect(x + 2, y + 1, TILE * 2 - 4, TILE - 2);
    context.fillStyle = "#8b755d";
    context.fillRect(x + 3, y + 2, 6, 12);
    context.fillStyle = "#cbb89c";
    context.fillRect(x + 7, y + 7, 1, 1);
    context.fillStyle = "#ffffff";
    context.fillRect(x + 10, y + 2, TILE - 12, 12);
    context.fillStyle = "#73808a";
    context.fillRect(x + 10, y + 2, 1, 12);
    drawPlaque(door);
  };

  const drawDesk = (item, frontColor = "#8e7257") => {
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    const width = (item.tileWidth || 2) * TILE;
    context.fillStyle = "#5b493a";
    context.fillRect(x + 1, y + 5, width - 2, 8);
    context.fillStyle = "#c6a37b";
    context.fillRect(x, y + 3, width, 5);
    context.fillStyle = frontColor;
    context.fillRect(x + 2, y + 8, width - 4, 4);
    context.fillStyle = "#75604d";
    context.fillRect(x + 3, y + 12, 2, 3);
    context.fillRect(x + width - 5, y + 12, 2, 3);
    context.fillStyle = "#e1c49b";
    context.fillRect(x + 3, y + 3, width - 6, 1);
  };

  const drawComputer = (item) => {
    drawDesk(item, "#8a745d");
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    context.fillStyle = "#343d47";
    context.fillRect(x + 5, y - 2, 10, 8);
    context.fillStyle = "#91bed0";
    context.fillRect(x + 6, y - 1, 8, 6);
    context.fillStyle = "#59636d";
    context.fillRect(x + 9, y + 6, 2, 2);
    context.fillRect(x + 7, y + 8, 6, 1);
    context.fillStyle = "#2c343c";
    context.fillRect(x + 6, y + 9, 8, 2);
    context.fillStyle = "#c1c8cc";
    context.fillRect(x + 7, y + 10, 1, 1);
    context.fillRect(x + 10, y + 10, 1, 1);
  };

  const drawWorkbench = (item) => {
    drawDesk(item, "#5f6967");
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    context.fillStyle = "#497d7a";
    context.fillRect(x + 4, y + 2, 8, 4);
    context.fillStyle = "#b5d17b";
    context.fillRect(x + 5, y + 3, 2, 2);
    context.fillRect(x + 9, y + 3, 1, 1);
    context.fillStyle = "#d29d4b";
    context.fillRect(x + 16, y + 1, 3, 3);
    context.fillStyle = "#36454a";
    context.fillRect(x + 16, y + 4, 5, 2);
    context.fillStyle = "#d8dfe2";
    context.fillRect(x + 18, y + 2, 1, 1);
  };

  const drawPlant = (item) => {
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    context.fillStyle = "#7b5946";
    context.fillRect(x + 4, y + 10, 8, 5);
    context.fillStyle = "#bd9372";
    context.fillRect(x + 3, y + 9, 10, 2);
    context.fillStyle = "#477557";
    context.fillRect(x + 5, y + 3, 3, 7);
    context.fillRect(x + 8, y + 1, 4, 6);
    context.fillRect(x + 2, y + 5, 4, 4);
    context.fillStyle = "#6b9b69";
    context.fillRect(x + 6, y + 2, 2, 3);
    context.fillRect(x + 9, y + 2, 2, 3);
  };

  const drawBench = (item) => {
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    const width = (item.tileWidth || 2) * TILE;
    context.fillStyle = "#72563e";
    context.fillRect(x + 1, y + 5, width - 2, 7);
    context.fillStyle = "#b88a5d";
    context.fillRect(x, y + 3, width, 4);
    context.fillStyle = "#dcc09c";
    context.fillRect(x + 2, y + 4, width - 4, 1);
    context.fillStyle = "#514c46";
    context.fillRect(x + 3, y + 12, 2, 3);
    context.fillRect(x + width - 5, y + 12, 2, 3);
  };

  const drawWhiteboard = (item) => {
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    context.fillStyle = "#78838b";
    context.fillRect(x, y + 1, item.width, 9);
    context.fillStyle = "#f8fbfc";
    context.fillRect(x + 2, y + 2, item.width - 4, 6);
    context.fillStyle = "#dce7ed";
    context.fillRect(x + 3, y + 3, item.width - 6, 1);
    context.fillStyle = "#455c6b";
    context.font = "bold 5px monospace";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(item.text, x + item.width / 2, y + 5, item.width - 6);
    context.fillStyle = "#a7b3b9";
    context.fillRect(x + 4, y + 9, item.width - 8, 1);
  };

  const drawWelcome = (item) => {
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    context.fillStyle = "#60717f";
    context.fillRect(x, y + 1, 74, 16);
    context.fillStyle = "#f8f6ef";
    context.fillRect(x + 2, y + 2, 70, 12);
    context.fillStyle = "#354c60";
    context.font = "bold 5px monospace";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("ADA University", x + 37, y + 8, 66);
    context.fillStyle = "#b79b70";
    context.fillRect(x + 5, y + 15, 64, 1);
  };

  const drawReception = (item) => {
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    const width = item.tileWidth * TILE;
    context.fillStyle = "#394653";
    context.fillRect(x, y + 3, width, 11);
    context.fillStyle = "#d6c3a6";
    context.fillRect(x + 1, y + 2, width - 2, 5);
    context.fillStyle = "#788894";
    context.fillRect(x + 3, y + 8, width - 6, 4);
    context.fillStyle = "#f2f1e9";
    context.fillRect(x + width - 11, y + 3, 5, 2);
  };

  const drawDoormat = (item) => {
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    context.fillStyle = "#4c5d6c";
    context.fillRect(x + 1, y + 4, item.tileWidth * TILE - 2, 8);
    context.fillStyle = "#728596";
    for (let lineX = x + 4; lineX < x + item.tileWidth * TILE - 3; lineX += 5) {
      context.fillRect(lineX, y + 6, 2, 1);
      context.fillRect(lineX, y + 9, 2, 1);
    }
  };

  const drawTeacherDesk = (item) => {
    drawDesk(item, "#536473");
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    context.fillStyle = "#f7f7f1";
    context.fillRect(x + 7, y + 1, 9, 3);
    context.fillStyle = "#3e5b79";
    context.fillRect(x + 9, y + 1, 1, 2);
  };

  const decorationDrawers = {
    desk: drawDesk,
    computer: drawComputer,
    workbench: drawWorkbench,
    plant: drawPlant,
    bench: drawBench,
    whiteboard: drawWhiteboard,
    welcome: drawWelcome,
    reception: drawReception,
    mat: drawDoormat,
    teacherDesk: drawTeacherDesk
  };

  const drawDecorations = () => {
    for (const decoration of decorations) {
      const screenX = decoration.x * TILE - camera.x;
      const screenY = decoration.y * TILE - camera.y;
      if (screenX < -160 || screenX > VIEW_WIDTH + 160 || screenY < -48 || screenY > VIEW_HEIGHT + 48) {
        continue;
      }
      decorationDrawers[decoration.type](decoration);
    }
  };

  const pixelSprites = {
    down: [
      ["..HHHH..", ".HHHHHH.", ".HSSSSE.", ".HSSSSE.", "..SSSS..", ".TTTTTT.", "TTTTTTTT", ".TTTTTT.", "..TTTT..", ".PP..PP.", ".PP..PP.", ".BB..BB."],
      ["..HHHH..", ".HHHHHH.", ".HSSSSE.", ".HSSSSE.", "..SSSS..", ".TTTTTT.", "TTTTTTTT", ".TTTTTT.", ".TTTT...", "..PPPP..", ".PP..PP.", ".BB..BB."]
    ],
    up: [
      ["..HHHH..", ".HHHHHH.", ".HHHHHH.", ".HHHHHH.", "..HHHH..", ".TTTTTT.", "TTTTTTTT", ".TTTTTT.", "..TTTT..", ".PP..PP.", ".PP..PP.", ".BB..BB."],
      ["..HHHH..", ".HHHHHH.", ".HHHHHH.", ".HHHHHH.", "..HHHH..", ".TTTTTT.", "TTTTTTTT", ".TTTTTT.", ".TTTT...", "..PPPP..", ".PP..PP.", ".BB..BB."]
    ],
    left: [
      ["..HH....", ".HHHH...", "HHSSSE..", "HHSSSE..", ".SSSS...", ".TTTT...", "TTTTTT..", ".TTTT...", "..TTT...", ".PP.PP..", ".PP.PP..", ".BB.BB.."],
      ["..HH....", ".HHHH...", "HHSSSE..", "HHSSSE..", ".SSSS...", ".TTTT...", "TTTTTT..", ".TTTT...", "..TTT...", "..PPPP..", ".PP.PP..", ".BB.BB.."]
    ]
  };

  const drawPixelSprite = (sprite, x, y, palette) => {
    sprite.forEach((row, rowIndex) => {
      [...row].forEach((pixel, columnIndex) => {
        if (pixel !== "." && palette[pixel]) {
          context.fillStyle = palette[pixel];
          context.fillRect(x + columnIndex * 2, y + rowIndex * 2, 2, 2);
        }
      });
    });
  };

  const drawCharacter = (character, now) => {
    const screenX = Math.round(character.x - camera.x - 8);
    const screenY = Math.round(character.y - camera.y - 24);
    if (screenX < -20 || screenX > VIEW_WIDTH + 20 || screenY < -28 || screenY > VIEW_HEIGHT + 28) {
      return;
    }

    context.fillStyle = "rgb(31 39 42 / 25%)";
    context.fillRect(screenX + 3, screenY + 22, 10, 3);
    const frames = pixelSprites[character.facing === "right" ? "left" : character.facing] || pixelSprites.down;
    const frame = character.moving ? Math.floor(character.walkTime / 0.16) % frames.length : 0;
    const sprite = frames[frame];

    if (character.facing === "right") {
      context.save();
      context.translate(screenX + 16, 0);
      context.scale(-1, 1);
      drawPixelSprite(sprite, 0, screenY, character.palette);
      context.restore();
    } else {
      drawPixelSprite(sprite, screenX, screenY, character.palette);
    }

    if (character.role === "instructor" && character.facing !== "up") {
      context.fillStyle = character.palette.G;
      if (character.facing === "left" || character.facing === "right") {
        const glassesX = character.facing === "left" ? screenX + 4 : screenX + 8;
        context.fillRect(glassesX, screenY + 7, 4, 1);
      } else {
        context.fillRect(screenX + 4, screenY + 7, 8, 1);
        context.fillRect(screenX + 7, screenY + 7, 1, 2);
      }
      context.fillStyle = "#dce4ec";
      context.fillRect(screenX + 7, screenY + 12, 2, 7);
    }

    if (character.actionUntil > now) {
      context.fillStyle = "#ffffff";
      context.fillRect(screenX + 5, screenY - 7, 7, 8);
      context.fillRect(screenX + 6, screenY - 8, 5, 1);
      context.fillStyle = "#4da3ff";
      context.font = "bold 7px monospace";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText("!", screenX + 8, screenY - 3);
    }
  };

  const drawCharacters = (now) => {
    [...npcs, player]
      .sort((first, second) => first.y - second.y)
      .forEach((character) => drawCharacter(character, now));
  };

  const draw = (now) => {
    context.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    drawMap();
    doorways.forEach(drawDoorway);
    drawDecorations();
    drawCharacters(now);
  };

  const collides = (x, y) => {
    const left = x - 5;
    const right = x + 5;
    const top = y - 8;
    const bottom = y - 1;
    const samples = [
      [left, top],
      [right, top],
      [left, bottom],
      [right, bottom]
    ];

    return samples.some(([sampleX, sampleY]) => {
      const tileX = Math.floor(sampleX / TILE);
      const tileY = Math.floor(sampleY / TILE);
      return map[tileY]?.[tileX] !== "floor" || solidTiles.has(tileKey(tileX, tileY));
    });
  };

  const updateRoomChecklist = () => {
    const tileX = Math.floor(player.x / TILE);
    const tileY = Math.floor(player.y / TILE);
    rooms.forEach((room) => {
      if (tileX < room.x1 || tileX > room.x2 || tileY < room.y1 || tileY > room.y2) {
        return;
      }
      if (!visitedRooms.has(room.id)) {
        visitedRooms.add(room.id);
        const item = roomChecklist.querySelector(`[data-room="${room.id}"]`);
        item.classList.add("is-visited");
        item.querySelector(".room-check").textContent = "✓";
      }
    });

    if (!questComplete && Math.hypot(player.x - instructor.x, player.y - instructor.y) < TILE * 2) {
      questComplete = true;
      questGoal.textContent = "Found Mr. Shahaliyev";
      questGoal.classList.add("is-complete");
    }
  };

  const updateNPCs = () => {
    npcs.forEach((npc) => {
      const deltaX = player.x - npc.x;
      const deltaY = player.y - npc.y;
      if (Math.hypot(deltaX, deltaY) > TILE * 5) {
        return;
      }
      if (Math.abs(deltaX) > Math.abs(deltaY)) {
        npc.facing = deltaX < 0 ? "left" : "right";
      } else {
        npc.facing = deltaY < 0 ? "up" : "down";
      }
    });
  };

  const updatePlayer = (deltaTime) => {
    const left = pressedKeys.has("left") ? 1 : 0;
    const right = pressedKeys.has("right") ? 1 : 0;
    const up = pressedKeys.has("up") ? 1 : 0;
    const down = pressedKeys.has("down") ? 1 : 0;
    let moveX = right - left;
    let moveY = down - up;
    const length = Math.hypot(moveX, moveY);
    player.moving = length > 0;

    if (player.moving) {
      moveX /= length;
      moveY /= length;
      player.walkTime += deltaTime;
      if (Math.abs(moveX) > Math.abs(moveY)) {
        player.facing = moveX < 0 ? "left" : "right";
      } else {
        player.facing = moveY < 0 ? "up" : "down";
      }
      const step = PLAYER_SPEED * deltaTime;
      const nextX = player.x + moveX * step;
      const nextY = player.y + moveY * step;
      if (!collides(nextX, player.y)) {
        player.x = nextX;
      }
      if (!collides(player.x, nextY)) {
        player.y = nextY;
      }
    }

    updateRoomChecklist();
    updateNPCs();
  };

  // Movement bindings are shared by keyboard and the touch D-pad.
  const keyDirections = {
    ArrowUp: "up",
    KeyW: "up",
    ArrowDown: "down",
    KeyS: "down",
    ArrowLeft: "left",
    KeyA: "left",
    ArrowRight: "right",
    KeyD: "right"
  };

  window.addEventListener("keydown", (event) => {
    const direction = keyDirections[event.code];
    if (direction) {
      event.preventDefault();
      pressedKeys.add(direction);
    } else if (["Space", "Enter", "KeyJ"].includes(event.code)) {
      if (event.target instanceof HTMLButtonElement) {
        return;
      }
      event.preventDefault();
      triggerAction();
    }
  });

  window.addEventListener("keyup", (event) => {
    const direction = keyDirections[event.code];
    if (direction) {
      pressedKeys.delete(direction);
    }
  });

  window.addEventListener("blur", () => pressedKeys.clear());
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      pressedKeys.clear();
    }
  });

  document.querySelectorAll(".dpad [data-direction]").forEach((button) => {
    const direction = button.dataset.direction;
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      pressedKeys.add(direction);
    });
    const release = () => pressedKeys.delete(direction);
    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", release);
  });

  const triggerAction = () => {
    const nearest = npcs
      .map((npc) => ({ npc, distance: Math.hypot(player.x - npc.x, player.y - npc.y) }))
      .filter(({ distance }) => distance < TILE * 3)
      .sort((first, second) => first.distance - second.distance)[0];
    if (nearest) {
      nearest.npc.actionUntil = performance.now() + 700;
    }
  };

  actionButton.addEventListener("click", triggerAction);

  skipButton.addEventListener("click", () => {
    const showInfo = skipButton.getAttribute("aria-expanded") !== "true";
    skipButton.setAttribute("aria-expanded", String(showInfo));
    skipButton.textContent = showInfo ? "Return to game" : "Skip game, show info";
    gameSection.hidden = showInfo;
    skipInfo.hidden = !showInfo;
    pressedKeys.clear();
    if (showInfo) {
      skipInfo.focus();
    } else {
      canvas.focus();
    }
  });

  let previousTime = 0;
  const renderFrame = (time) => {
    const deltaTime = previousTime ? Math.min((time - previousTime) / 1000, 0.05) : 0;
    previousTime = time;

    if (!gameSection.hidden) {
      updatePlayer(deltaTime);
      const follow = reducedMotion ? 1 : 1 - Math.exp(-deltaTime * 10);
      const targetX = clamp(player.x - VIEW_WIDTH / 2, 0, MAP_WIDTH * TILE - VIEW_WIDTH);
      const targetY = clamp(player.y - VIEW_HEIGHT / 2, 0, MAP_HEIGHT * TILE - VIEW_HEIGHT);
      camera.x += (targetX - camera.x) * follow;
      camera.y += (targetY - camera.y) * follow;
      draw(time);
    }

    window.requestAnimationFrame(renderFrame);
  };

  // Draw only to the 320x192 logical canvas; image rendering stays nearest-neighbor.
  context.imageSmoothingEnabled = false;
  window.requestAnimationFrame(renderFrame);
})();
