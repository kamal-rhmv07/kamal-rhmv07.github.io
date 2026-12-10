(() => {
  // World and viewport use native 16-pixel tiles; CSS scales the canvas crisply.
  const TILE = 16;
  const VIEW_WIDTH = 480;
  const VIEW_HEIGHT = 288;
  let MAP_WIDTH = 40;
  let MAP_HEIGHT = 28;
  const PLAYER_SPEED = 68 * 1.8;
  const RUN_MULTIPLIER = 1.5;
  const canvas = document.querySelector("#ada-canvas");
  const context = canvas.getContext("2d");
  const gameSection = document.querySelector("#game-section");
  const skipButton = document.querySelector("#skip-game");
  const skipInfo = document.querySelector("#skip-info");
  const questGoal = document.querySelector("#quest-goal");
  const roomChecklist = document.querySelector("#room-checklist");
  const roomVisitPanel = document.querySelector("#room-visit-panel");
  const badgeSlots = document.querySelector("#badge-slots");
  const floorIndicator = document.querySelector("#floor-indicator");
  const actionButton = document.querySelector("#action-button");
  const runButton = document.querySelector("#run-button");
  const guideButton = document.querySelector("#guide-button");
  const gameMessage = document.querySelector("#game-message");
  const studentCardModal = document.querySelector("#student-card-modal");
  const studentCardClose = document.querySelector("#student-card-close");
  const dialogueBox = document.querySelector("#dialogue-box");
  const dialogueName = document.querySelector("#dialogue-name");
  const dialogueText = document.querySelector("#dialogue-text");
  const adaFlagLogo = document.querySelector(".id-card-logo");
  const pressedKeys = new Set();
  let runHeld = false;
  let activeDialogue = null;
  let dialogueTimer = 0;
  let dialogueAudio = null;
  let welcomeDoorOpen = 0;
  let teacherQuestStarted = false;
  let questStartedAt = 0;
  const earnedBadges = new Set();
  const visitedRooms = new Set(["lobby"]);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fx = window.AdaFx;
  let fxNow = 0;
  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
  const tileKey = (x, y) => `${x},${y}`;

  // Floor 1 is the ground-floor map; the upper and lower floors are built below.
  let map = Array.from({ length: MAP_HEIGHT }, () => Array(MAP_WIDTH).fill("floor"));
  for (let x = 0; x < MAP_WIDTH; x += 1) {
    map[0][x] = "wall";
    map[MAP_HEIGHT - 1][x] = "wall";
  }
  for (let y = 0; y < MAP_HEIGHT; y += 1) {
    map[y][0] = "wall";
    map[y][MAP_WIDTH - 1] = "wall";
  }

  const topDoors = [
    { start: 8, label: "ROOM 101", signY: 10, y: 12 },
    { start: 29, label: "COMPUTER LAB", signY: 10, y: 12 }
  ];
  const lowerDoors = [{ start: 19, label: "LOBBY", signY: 24, y: 27 }];

  for (let x = 1; x < MAP_WIDTH - 1; x += 1) {
    map[12][x] = topDoors.some(({ start }) => x === start || x === start + 1) ? "floor" : "wall";
    map[27][x] = lowerDoors.some(({ start }) => x === start || x === start + 1) ? "floor" : "wall";
  }

  for (let y = 1; y < 12; y += 1) {
    map[y][20] = "wall";
  }
  for (const x of [5, 6, 7, 30, 31, 32]) {
    map[0][x] = "window";
  }
  for (const y of [4, 5, 9, 10, 17, 18, 22, 23]) {
    map[y][0] = "window";
    map[y][MAP_WIDTH - 1] = "window";
  }

  let solidTiles = new Set();
  let decorations = [];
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
  const upperStair = { x: 7, y: 19, tileWidth: 2, tileHeight: 3 };
  const lowerStair = { x: 14, y: 19, tileWidth: 2, tileHeight: 3 };

  addDecoration({ type: "whiteboard", x: 4, y: 1, width: 112, text: "ROOM 101" });
  for (const x of [3, 9, 15]) {
    addDecoration({ type: "desk", x, y: 4, tileWidth: 2 });
    addDecoration({ type: "desk", x, y: 8, tileWidth: 2 });
  }
  addDecoration({ type: "plant", x: 2, y: 2 });
  addDecoration({ type: "plant", x: 17, y: 10 });

  addDecoration({ type: "whiteboard", x: 23, y: 1, width: 112, text: "COMPUTER LAB" });
  for (const y of [4, 8]) {
    for (const x of [22, 28, 34]) {
      addDecoration({ type: "computer", x, y, tileWidth: 2 });
    }
  }
  addDecoration({ type: "plant", x: 36, y: 10 });

  addDecoration({ type: "welcome", x: 13, y: 14, blocks: false });
  addDecoration({ type: "reception", x: 16, y: 16, tileWidth: 8 });
  addDecoration({ type: "mat", x: 18, y: 24, tileWidth: 4, blocks: false });
  addDecoration({ type: "plant", x: 4, y: 15 });
  addDecoration({ type: "welcomeInteriorSofa", x: 2, y: 15, tileWidth: 2, tileHeight: 2 });
  addDecoration({ type: "plant", x: 4, y: 22 });
  addDecoration({ type: "welcomeInteriorSofa", x: 2, y: 22, tileWidth: 2, tileHeight: 2 });
  addDecoration({ type: "plant", x: 33, y: 15 });
  addDecoration({ type: "welcomeInteriorSofa", x: 35, y: 15, tileWidth: 2, tileHeight: 2 });
  addDecoration({ type: "plant", x: 33, y: 22 });
  addDecoration({ type: "welcomeInteriorSofa", x: 35, y: 22, tileWidth: 2, tileHeight: 2 });
  addDecoration({ ...upperStair, type: "stairs", sign: "↑ Floor 2", blocks: false });
  addDecoration({ ...lowerStair, type: "stairs", sign: "↓ Canteen", blocks: false });

  let rooms = [
    { id: "room101", x1: 1, x2: 19, y1: 1, y2: 11 },
    { id: "computerLab", x1: 21, x2: 38, y1: 1, y2: 11 },
    { id: "lobby", x1: 1, x2: 38, y1: 13, y2: 26 }
  ];

  let doorways = [
    ...topDoors,
    ...lowerDoors
  ];

  const buildingB = {
    map,
    decorations,
    solidTiles,
    rooms,
    doorways,
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    floorLabel: "Floor 1"
  };
  const buildingScenes = new Set(["buildingB", "buildingB2", "buildingBMinus1"]);
  const isBuildingScene = () => buildingScenes.has(activeScene);
  const makeBuildingFloor = (width, height, floorTile = "floor") => {
    const floorMap = Array.from({ length: height }, () => Array(width).fill(floorTile));
    for (let x = 0; x < width; x += 1) {
      floorMap[0][x] = "wall";
      floorMap[height - 1][x] = "wall";
    }
    for (let y = 0; y < height; y += 1) {
      floorMap[y][0] = "wall";
      floorMap[y][width - 1] = "wall";
    }
    return floorMap;
  };
  const addFloorDecoration = (world, decoration) => {
    world.decorations.push(decoration);
    if (decoration.blocks !== false) {
      for (let y = decoration.y; y < decoration.y + (decoration.tileHeight || 1); y += 1) {
        for (let x = decoration.x; x < decoration.x + (decoration.tileWidth || 1); x += 1) {
          world.solidTiles.add(tileKey(x, y));
        }
      }
    }
  };
  // Floor 2 has separate MakerSpace and instructor rooms off a windowed hall.
  const floor2Map = makeBuildingFloor(60, 38);
  const floor2Doors = [
    { start: 17, label: "B011", signY: 13, y: 15 },
    { start: 43, label: "INSTRUCTOR", signY: 13, y: 15 }
  ];
  for (let x = 1; x < 59; x += 1) {
    floor2Map[15][x] = floor2Doors.some(({ start }) => x === start || x === start + 1) ? "floor" : "wall";
  }
  for (let y = 1; y < 15; y += 1) {
    floor2Map[y][30] = "wall";
  }
  for (const x of [5, 6, 7, 8, 37, 38, 39, 40, 48, 49]) {
    floor2Map[0][x] = "window";
  }
  for (const y of [4, 5, 9, 10, 20, 21, 32, 33]) {
    floor2Map[y][0] = "window";
    floor2Map[y][59] = "window";
  }
  const floor2 = {
    map: floor2Map,
    width: 60,
    height: 38,
    solidTiles: new Set(),
    decorations: [],
    rooms: [
      { id: "makerspace", x1: 1, x2: 29, y1: 1, y2: 14 },
      { id: "instructor", x1: 31, x2: 58, y1: 1, y2: 14 }
    ],
    doorways: floor2Doors,
    floorLabel: "Floor 2"
  };
  for (let y = 0; y < floor2Map.length; y += 1) {
    for (let x = 0; x < floor2Map[y].length; x += 1) {
      if (floor2Map[y][x] !== "floor") {
        floor2.solidTiles.add(tileKey(x, y));
      }
    }
  }
  addFloorDecoration(floor2, { type: "whiteboard", x: 2, y: 1, width: 160, text: "B011 MAKERSPACE" });
  addFloorDecoration(floor2, { type: "activitySign", x: 1, y: 2, tileWidth: 9, tileHeight: 2, title: "LOGIC GATES", subtitle: "WORKBENCH", activity: "logic", blocks: false });
  addFloorDecoration(floor2, { type: "logicWorkbench", x: 4, y: 4, tileWidth: 3, activity: "logic" });
  addFloorDecoration(floor2, { type: "activitySign", x: 11, y: 2, tileWidth: 9, tileHeight: 2, title: "EV3 ROBOTICS", subtitle: "ROBOT TABLE", activity: "robotics", blocks: false });
  addFloorDecoration(floor2, { type: "robotTable", x: 14, y: 4, tileWidth: 3, activity: "robotics" });
  addFloorDecoration(floor2, { type: "workbench", x: 4, y: 10, tileWidth: 3 });
  addFloorDecoration(floor2, { type: "workbench", x: 12, y: 10, tileWidth: 3 });
  addFloorDecoration(floor2, { type: "plant", x: 26, y: 2 });
  addFloorDecoration(floor2, { type: "whiteboard", x: 34, y: 1, width: 176, text: "SITE 1101" });
  addFloorDecoration(floor2, { type: "teacherDesk", x: 43, y: 5, tileWidth: 3 });
  addFloorDecoration(floor2, { type: "lectern", x: 49, y: 8 });
  addFloorDecoration(floor2, { type: "plant", x: 55, y: 11 });
  addFloorDecoration(floor2, { ...upperStair, type: "stairs", sign: "↓ Floor 1", blocks: false });
  addFloorDecoration(floor2, { type: "bench", x: 22, y: 20, tileWidth: 2 });
  addFloorDecoration(floor2, { type: "bench", x: 35, y: 20, tileWidth: 2 });

  // Floor -1 is an open canteen with a matching staircase landing.
  const canteenMap = makeBuildingFloor(60, 38, "canteen");
  for (let x = 1; x < 59; x += 1) {
    canteenMap[0][x] = "wall";
  }
  const canteen = {
    map: canteenMap,
    width: 60,
    height: 38,
    solidTiles: new Set(),
    decorations: [],
    rooms: [{ id: "canteen", x1: 1, x2: 58, y1: 1, y2: 36 }],
    doorways: [],
    floorLabel: "Floor -1"
  };
  for (let y = 0; y < canteenMap.length; y += 1) {
    for (let x = 0; x < canteenMap[y].length; x += 1) {
      if (canteenMap[y][x] === "wall") {
        canteen.solidTiles.add(tileKey(x, y));
      }
    }
  }
  addFloorDecoration(canteen, { type: "canteenAccentWall", x: 1, y: 1, tileWidth: 25, tileHeight: 2, blocks: false });
  addFloorDecoration(canteen, { type: "canteenPortraits", x: 29, y: 1, tileWidth: 20, blocks: false });
  addFloorDecoration(canteen, { ...lowerStair, type: "canteenStairs", sign: "↑ Floor 1", blocks: false });
  addFloorDecoration(canteen, { type: "canteenPillar", x: 18, y: 6 });
  addFloorDecoration(canteen, { type: "canteenPillar", x: 18, y: 16 });
  addFloorDecoration(canteen, { type: "canteenPillar", x: 18, y: 27 });
  addFloorDecoration(canteen, { type: "canteenPillar", x: 39, y: 16 });
  addFloorDecoration(canteen, { type: "canteenPillar", x: 42, y: 27 });
  addFloorDecoration(canteen, { type: "canteenSofa", x: 2, y: 12, tileWidth: 5, tileHeight: 2 });
  addFloorDecoration(canteen, { type: "canteenSofa", x: 2, y: 23, tileWidth: 5, tileHeight: 2 });
  addFloorDecoration(canteen, { type: "canteenMenu", x: 47, y: 7, tileWidth: 3, tileHeight: 2 });
  addFloorDecoration(canteen, { type: "canteenTrayStack", x: 50, y: 4, tileWidth: 2, tileHeight: 2 });
  addFloorDecoration(canteen, { type: "canteenVending", x: 52, y: 1, tileWidth: 7, tileHeight: 3, drinks: true });
  addFloorDecoration(canteen, { type: "canteenCounter", x: 52, y: 4, tileWidth: 7, tileHeight: 32, orientation: "vertical" });
  addFloorDecoration(canteen, { type: "canteenRegister", x: 52, y: 33, blocks: false });
  const canteenTables = [];
  // Tiles that must stay free of furniture (the stairs landing and its approach).
  const canteenReserved = new Set();
  for (let y = lowerStair.y - 1; y < lowerStair.y + (lowerStair.tileHeight || 3) + 1; y += 1) {
    for (let x = lowerStair.x - 1; x < lowerStair.x + (lowerStair.tileWidth || 2) + 1; x += 1) {
      canteenReserved.add(tileKey(x, y));
    }
  }
  // True when every tile of the rectangle, plus a one-tile margin, is free.
  const isCanteenAreaFree = (x, y, width, height, margin = 0) => {
    for (let row = y - margin; row < y + height + margin; row += 1) {
      for (let column = x - margin; column < x + width + margin; column += 1) {
        const key = tileKey(column, row);
        if (canteen.solidTiles.has(key) || canteenReserved.has(key)) {
          return false;
        }
      }
    }
    return true;
  };
  // Furniture is only placed on unoccupied tiles; conflicts are skipped with a warning.
  const placeCanteenFurniture = (decoration) => {
    const width = decoration.tileWidth || 1;
    const height = decoration.tileHeight || 1;
    if (!isCanteenAreaFree(decoration.x, decoration.y, width, height)) {
      console.warn(`Canteen furniture skipped, tiles occupied: ${decoration.type} at ${decoration.x},${decoration.y}`);
      return false;
    }
    addFloorDecoration(canteen, decoration);
    return true;
  };
  // Each seating group is chair + 2x2 table + chair, with a free tile around it for walking.
  for (let y = 4; y <= 28; y += 6) {
    for (let x = 8; x <= 44; x += 4) {
      if (!isCanteenAreaFree(x, y, 2, 4, 1)) {
        continue;
      }
      placeCanteenFurniture({ type: "canteenTable", x, y: y + 1, tileWidth: 2, tileHeight: 2 });
      placeCanteenFurniture({ type: "canteenChair", x, y, color: "#f1f0e9" });
      placeCanteenFurniture({ type: "canteenChair", x, y: y + 3, color: "#f1f0e9" });
      canteenTables.push({ x, y });
    }
  }

  let activeScene = "welcome";
  let sceneTransition = null;
  let studentCardShown = false;
  let gateUnlocked = false;
  let gateOpenedAt = 0;
  let studentCardTimer = 0;
  let currentMessageTimer = 0;
  const sceneWorlds = {};

  const makeOutdoorWorld = (width, height) =>
    Array.from({ length: height }, () => Array(width).fill("grass"));
  const addOutdoorRect = (target, x, y, width, height, tile) => {
    for (let row = y; row < y + height; row += 1) {
      for (let column = x; column < x + width; column += 1) {
        if (target[row] && column >= 0 && column < target[row].length) {
          target[row][column] = tile;
        }
      }
    }
  };
  const addSolidRect = (target, x, y, width, height) => {
    for (let row = y; row < y + height; row += 1) {
      for (let column = x; column < x + width; column += 1) {
        target.add(tileKey(column, row));
      }
    }
  };
  const welcomeMap = makeOutdoorWorld(40, 40);
  addOutdoorRect(welcomeMap, 2, 0, 7, 40, "road");
  addOutdoorRect(welcomeMap, 16, 0, 1, 40, "border");
  addOutdoorRect(welcomeMap, 17, 0, 5, 40, "stone");
  addOutdoorRect(welcomeMap, 22, 0, 1, 40, "border");
  addOutdoorRect(welcomeMap, 8, 21, 21, 4, "stone");
  addOutdoorRect(welcomeMap, 27, 4, 12, 16, "buildingFloor");
  const welcomeSolids = new Set();
  // The Welcome Center has a left-side doorway and a walkable interior.
  addSolidRect(welcomeSolids, 28, 4, 11, 1);
  addSolidRect(welcomeSolids, 28, 19, 11, 1);
  addSolidRect(welcomeSolids, 38, 4, 1, 16);
  addSolidRect(welcomeSolids, 28, 4, 1, 7);
  addSolidRect(welcomeSolids, 28, 15, 1, 5);
  addSolidRect(welcomeSolids, 30, 12, 4, 1);
  addSolidRect(welcomeSolids, 16, 8, 7, 1);
  const welcomeWorld = {
    map: welcomeMap,
    width: 40,
    height: 40,
    solidTiles: welcomeSolids,
    buildings: [{ id: "welcome", x: 27, y: 4, width: 12, height: 16, name: "WELCOME CENTER" }],
    trees: [
      ...Array.from({ length: 20 }, (_, index) => ({ x: 15, y: index * 2 })),
      ...Array.from({ length: 20 }, (_, index) => ({ x: 23, y: index * 2 }))
        .filter((tree) => tree.y < 10 || tree.y > 16)
    ],
    hedges: [
      ...Array.from({ length: 40 }, (_, y) => ({ x: 16, y })),
      ...Array.from({ length: 40 }, (_, y) => ({ x: 22, y }))
        .filter((hedge) => hedge.y < 12 || hedge.y > 15)
    ],
    lamps: [
      ...[3, 9, 17, 27, 35].map((y) => ({ x: 10, y })),
      ...[23, 29, 35].map((y) => ({ x: 26, y }))
    ],
    benches: [{ x: 10, y: 27 }, { x: 27, y: 27 }],
    flowers: [
      { x: 3, y: 12, color: "#f3d567" }, { x: 8, y: 16, color: "#f3eee2" },
      { x: 28, y: 24, color: "#f3d567" }, { x: 31, y: 29, color: "#f3eee2" },
      { x: 5, y: 32, color: "#d8a9e3" }, { x: 30, y: 36, color: "#d8a9e3" }
    ],
    turnstiles: [17, 18, 19, 20, 21],
    npcs: [
      ...[
        { x: 18 * TILE + 8, y: 17 * TILE, minY: 14, maxY: 21, direction: 1, shirt: "#a34642" },
        { x: 20 * TILE + 8, y: 28 * TILE, minY: 24, maxY: 32, direction: -1, shirt: "#568268" },
        { x: 21 * TILE + 8, y: 36 * TILE, minY: 33, maxY: 38, direction: 1, shirt: "#9868a8" }
      ].map((student, index) => ({
        name: "Student",
        dialogueLines: [
          [
            "Hey! Are you going to class too?",
            "I heard the SITE 1101 projects are due soon. Good luck!"
          ],
          [
            "The campus cafe has great coffee between classes.",
            "It's a nice place to take a study break."
          ],
          [
            "The library is quiet if you need to focus.",
            "Good luck with your classes!"
          ]
        ][index],
        role: "walker",
        x: student.x,
        y: student.y,
        minY: student.minY * TILE,
        maxY: student.maxY * TILE,
        direction: student.direction,
        facing: student.direction > 0 ? "down" : "up",
        moving: true,
        walkTime: index * 0.2,
        speed: 13,
        look: [
          { outfit: "hoodie", hairStyle: "quiff", hair: "#2c2422", skin: "#e1b18d", top: "#c0392b", pants: "#2f3a4e", backpack: "#3f4c63" },
          { outfit: "denim", hairStyle: "long", hair: "#9a6a38", skin: "#e8bb94", top: "#4b79a8", inner: "#f1f1ec", pants: "#262b38", headphones: "#262b33" },
          { outfit: "sweater", hairStyle: "bun", hair: "#34221c", skin: "#c99272", top: "#7a5ca8", shirt: "#f4f2ea", pants: "#3a3f4b", glasses: true }
        ][index]
      }))
    ]
  };
  const campusMap = makeOutdoorWorld(64, 48);
  addOutdoorRect(campusMap, 28, 0, 6, 48, "stone");
  addOutdoorRect(campusMap, 0, 22, 64, 5, "stone");
  addOutdoorRect(campusMap, 22, 8, 6, 4, "stone");
  addOutdoorRect(campusMap, 5, 11, 5, 14, "stone");
  addOutdoorRect(campusMap, 31, 7, 5, 17, "stone");
  addOutdoorRect(campusMap, 34, 22, 13, 5, "stone");
  addOutdoorRect(campusMap, 42, 14, 5, 13, "stone");
  addOutdoorRect(campusMap, 19, 28, 4, 10, "stone");
  addOutdoorRect(campusMap, 8, 38, 22, 4, "stone");
  addOutdoorRect(campusMap, 30, 27, 5, 4, "stone");
  addOutdoorRect(campusMap, 22, 32, 6, 4, "stone");
  const plazaCenter = { x: 32, y: 34 };
  const plazaHedges = [];
  const plazaBollards = [];
  const angleDistance = (first, second) => {
    const difference = Math.abs(first - second) % (Math.PI * 2);
    return Math.min(difference, Math.PI * 2 - difference);
  };
  const addPlazaRing = (target, radius, count, openingAngle) => {
    const cardinalAngles = [0, Math.PI / 2, Math.PI, Math.PI * 1.5];
    const placed = new Set();
    for (let index = 0; index < count; index += 1) {
      const angle = (index / count) * Math.PI * 2;
      if (cardinalAngles.some((cardinal) => angleDistance(angle, cardinal) < openingAngle)) {
        continue;
      }
      const x = Math.round(plazaCenter.x + Math.cos(angle) * radius);
      const y = Math.round(plazaCenter.y + Math.sin(angle) * radius);
      const key = tileKey(x, y);
      if (!placed.has(key)) {
        placed.add(key);
        target.push({ x, y });
      }
    }
  };
  addPlazaRing(plazaHedges, 7.25, 40, 0.39);
  addPlazaRing(plazaBollards, 5.85, 24, 0.25);
  const campusSolids = new Set();
  const campusBuildings = [
    { id: "a", x: 8, y: 4, width: 14, height: 8, name: "BUILDING A", label: "A" },
    { id: "c", x: 5, y: 30, width: 14, height: 8, name: "BUILDING C", label: "C" },
    { id: "b", x: 36, y: 8, width: 16, height: 13, name: "BUILDING B", label: "B", doorStart: 47, doorWidth: 4 }
  ];
  for (const building of campusBuildings) {
    const doorWidth = building.doorWidth || 0;
    for (let x = building.x; x < building.x + building.width; x += 1) {
      if (building.id !== "b" || x < building.doorStart || x >= building.doorStart + doorWidth) {
        campusSolids.add(tileKey(x, building.y + building.height));
      }
      campusSolids.add(tileKey(x, building.y));
    }
    for (let y = building.y; y < building.y + building.height; y += 1) {
      campusSolids.add(tileKey(building.x, y));
      campusSolids.add(tileKey(building.x + building.width - 1, y));
    }
  }
  const campusWorld = {
    map: campusMap,
    width: 64,
    height: 48,
    solidTiles: campusSolids,
    buildings: campusBuildings,
    trees: [
      { x: 3, y: 4 }, { x: 3, y: 16 }, { x: 3, y: 33 }, { x: 12, y: 16 },
      { x: 19, y: 17 }, { x: 23, y: 31 }, { x: 34, y: 5 }, { x: 58, y: 5 },
      { x: 59, y: 24 }, { x: 39, y: 28 }, { x: 42, y: 30 }, { x: 52, y: 30 },
      { x: 56, y: 35 }, { x: 59, y: 42 }, { x: 20, y: 43 }
    ],
    hedges: [
      { x: 24, y: 14 }, { x: 25, y: 14 }, { x: 19, y: 28 }, { x: 20, y: 28 }, { x: 21, y: 28 },
      ...plazaHedges
    ],
    bollards: plazaBollards,
    lamps: [{ x: 26, y: 20 }, { x: 35, y: 28 }, { x: 27, y: 35 }, { x: 37, y: 23 }],
    benches: [
      { x: 20, y: 23 }, { x: 36, y: 25, style: "metal" }, { x: 39, y: 25, style: "metal" },
      { x: 52, y: 25, style: "metal" }, { x: 55, y: 25, style: "metal" }, { x: 47, y: 35 }
    ],
    flowers: [
      { x: 35, y: 23, color: "#b58adb" }, { x: 35, y: 26, color: "#b58adb" },
      { x: 52, y: 23, color: "#b58adb" }, { x: 52, y: 26, color: "#b58adb" }
    ],
    plaza: { x: plazaCenter.x, y: plazaCenter.y, radius: 96 },
    flagpoles: [
      { x: 28, y: 33, flag: "azerbaijan" },
      { x: 36, y: 33, flag: "ada" }
    ],
    npcs: []
  };
  const welcomeInteriorMap = Array.from({ length: 16 }, () => Array(23).fill("floor"));
  for (let x = 0; x < 23; x += 1) {
    welcomeInteriorMap[0][x] = "wall";
    welcomeInteriorMap[15][x] = "wall";
  }
  for (let y = 0; y < 16; y += 1) {
    welcomeInteriorMap[y][0] = "wall";
    welcomeInteriorMap[y][22] = "wall";
  }
  for (let x = 2; x <= 20; x += 1) {
    welcomeInteriorMap[0][x] = "glass";
    welcomeInteriorMap[15][x] = "glass";
  }
  for (const y of [3, 4, 11, 12]) {
    welcomeInteriorMap[y][0] = "glass";
    welcomeInteriorMap[y][22] = "glass";
  }
  welcomeInteriorMap[7][0] = "floor";
  welcomeInteriorMap[8][0] = "floor";
  const welcomeInteriorSolids = new Set();
  for (let y = 0; y < welcomeInteriorMap.length; y += 1) {
    for (let x = 0; x < welcomeInteriorMap[y].length; x += 1) {
      if (welcomeInteriorMap[y][x] !== "floor") {
        welcomeInteriorSolids.add(tileKey(x, y));
      }
    }
  }
  const welcomeInteriorDecorations = [
    { type: "rug", x: 5, y: 7, tileWidth: 13, tileHeight: 7, blocks: false },
    { type: "welcomeInteriorDoor", x: 0, y: 7, blocks: false },
    { type: "welcomeInteriorScreen", x: 8, y: 1, tileWidth: 7, blocks: false },
    { type: "welcomeInteriorSofa", x: 2, y: 3, tileWidth: 4, tileHeight: 2 },
    { type: "welcomeInteriorSofa", x: 2, y: 11, tileWidth: 4, tileHeight: 2 },
    { type: "welcomeInteriorTable", x: 6, y: 8, tileWidth: 3, tileHeight: 2 },
    { type: "welcomeInteriorChair", x: 3, y: 6 },
    { type: "welcomeInteriorChair", x: 3, y: 9 },
    { type: "welcomeInteriorChair", x: 17, y: 11 },
    { type: "welcomeInteriorDesk", x: 9, y: 6, tileWidth: 7, tileHeight: 2 },
    { type: "plant", x: 2, y: 2 },
    { type: "plant", x: 19, y: 2 },
    { type: "plant", x: 19, y: 12 },
    { type: "welcomeInteriorCooler", x: 19, y: 7, tileHeight: 2 }
  ];
  for (const item of welcomeInteriorDecorations) {
    if (item.blocks !== false) {
      addSolidRect(welcomeInteriorSolids, item.x, item.y, item.tileWidth || 1, item.tileHeight || 1);
    }
  }
  const welcomeInteriorWorld = {
    map: welcomeInteriorMap,
    width: 23,
    height: 16,
    solidTiles: welcomeInteriorSolids,
    decorations: welcomeInteriorDecorations,
    npcs: [{
      name: "Security",
      role: "security",
      seated: true,
      x: 12.5 * TILE,
      y: 5.4 * TILE,
      facing: "down",
      dialogueLines: [
        "Good morning! Welcome to ADA University.",
        "Don't forget to scan your student card at the turnstiles.",
        "Building B? Go straight through the campus, you can't miss it."
      ],
      look: {
        outfit: "uniform", hairStyle: "short", hair: "#17191d", skin: "#bd8f70", top: "#1f2b3f",
        pants: "#161c27", shoes: "#111418", cap: { color: "#1b2a45" }
      }
    }]
  };
  for (const tree of welcomeWorld.trees) {
    addSolidRect(welcomeWorld.solidTiles, tree.x, tree.y + 1, 1, 1);
  }
  for (const hedge of welcomeWorld.hedges) {
    addSolidRect(welcomeWorld.solidTiles, hedge.x, hedge.y, 1, 1);
  }
  for (const bench of welcomeWorld.benches) {
    addSolidRect(welcomeWorld.solidTiles, bench.x, bench.y, 2, 1);
  }
  for (const lamp of welcomeWorld.lamps) {
    addSolidRect(welcomeWorld.solidTiles, lamp.x, lamp.y, 1, 1);
  }
  for (const tree of campusWorld.trees) {
    addSolidRect(campusWorld.solidTiles, tree.x, tree.y + 1, 1, 1);
  }
  for (const hedge of campusWorld.hedges) {
    addSolidRect(campusWorld.solidTiles, hedge.x, hedge.y, 1, 1);
  }
  for (const bench of campusWorld.benches) {
    addSolidRect(campusWorld.solidTiles, bench.x, bench.y, bench.tileWidth || 2, 1);
  }
  for (const lamp of campusWorld.lamps) {
    addSolidRect(campusWorld.solidTiles, lamp.x, lamp.y, 1, 1);
  }
  for (const bollard of campusWorld.bollards) {
    addSolidRect(campusWorld.solidTiles, bollard.x, bollard.y, 1, 1);
  }
  for (const flagpole of campusWorld.flagpoles) {
    addSolidRect(campusWorld.solidTiles, flagpole.x, flagpole.y, 1, 1);
  }
  sceneWorlds.welcome = welcomeWorld;
  sceneWorlds.campus = campusWorld;
  sceneWorlds.welcomeInterior = welcomeInteriorWorld;
  map = welcomeWorld.map;
  solidTiles = welcomeWorld.solidTiles;
  decorations = [];
  rooms = [];
  doorways = [];
  MAP_WIDTH = welcomeWorld.width;
  MAP_HEIGHT = welcomeWorld.height;
  // Player and NPC data are kept separate from map art and collision geometry.
  const player = {
    x: 19 * TILE + TILE / 2,
    y: 35 * TILE + TILE / 2,
    facing: "up",
    walkTime: 0,
    moving: false,
    palette: {
      H: "#39251e",
      S: "#d9a77f",
      E: "#171717",
      T: "#13233c",
      P: "#30323a",
      B: "#17191d"
    }
  };

  const buildingNpcs = [
    {
      name: "Student",
      dialogueLines: [
        "Hey! Are you going to class too?",
        "I heard the SITE 1101 projects are due soon. Good luck!"
      ],
      x: 25 * TILE + 8,
      y: 10 * TILE + 8,
      facing: "down",
      look: { outfit: "hoodie", hairStyle: "quiff", hair: "#2c2422", skin: "#e1b18d", top: "#c0392b", pants: "#2f3a4e", backpack: "#3f4c63" }
    },
    {
      name: "Student",
      dialogueLines: [
        "The campus cafe is a good place to recharge.",
        "There's always someone studying over a cup of coffee."
      ],
      x: 12 * TILE + 8,
      y: 12 * TILE + 14,
      facing: "left",
      look: { outfit: "sweater", hairStyle: "curly", hair: "#5b3a22", skin: "#e8bb94", top: "#4f8466", shirt: "#f4f2ea", pants: "#453b39", glasses: true, shoes: "#d9d4c8" }
    },
    {
      name: "Student",
      dialogueLines: [
        "Exam week keeps everyone busy.",
        "Take a break and enjoy the campus!"
      ],
      x: 33 * TILE + 8,
      y: 13 * TILE + 14,
      facing: "up",
      look: { outfit: "denim", hairStyle: "long", hair: "#1d1b19", skin: "#c99272", top: "#5a84b4", inner: "#d9b8e8", pants: "#323747", headphones: "#c0392b" }
    },
    {
      name: "Student",
      dialogueLines: [
        "The library has plenty of quiet study spots.",
        "See you around campus!"
      ],
      x: 34 * TILE + 8,
      y: 10 * TILE + 8,
      facing: "right",
      look: { outfit: "tee", hairStyle: "buzz", hair: "#1d1b19", skin: "#e3b18d", top: "#c58c3c", pants: "#39454f", shortSleeve: true, backpack: "#3a6b4e" }
    },
    {
      name: "Mr. Shahaliyev",
      role: "instructor",
      dialogueLines: [
        "Welcome to SITE 1101. Keep learning and building!",
        "I'm glad you made it to the classroom."
      ],
      x: 47 * TILE + 8,
      y: 8 * TILE + 14,
      facing: "down",
      look: {
        outfit: "blazer", hairStyle: "short", hair: "#2a211c", skin: "#d4a47f", top: "#1d2634", sleeve: "#1d2634",
        pants: "#2a3038", shoes: "#3a2a20", glasses: true, glassColor: "#c3cad4", armsCrossed: true
      }
    }
  ];
  const room101Kids = [
    { x: 4, look: { hairStyle: "bowl", hair: "#6b4a30", top: "#f3c93a", pants: "#4f6b9a", accent: "#ffffff", emblem: true } },
    { x: 10, look: { hairStyle: "pigtails", hair: "#22201f", top: "#f08a3a", pants: "#4a5b7a", accent: "#7fc4ee" } },
    { x: 16, look: { hairStyle: "spiky", hair: "#70442f", top: "#7fc4ee", pants: "#3d4a63", accent: "#f3c93a", emblem: true } }
  ].map((kid) => ({
    name: "Kid",
    role: "aiKid",
    seated: true,
    x: kid.x * TILE + 8,
    y: 6 * TILE + 8,
    facing: "up",
    dialogueLines: ["Teacher, can you help my robot reach the star?"],
    look: { kind: "kid", skin: "#f0c3a0", ...kid.look }
  }));
  buildingB.npcs = [buildingNpcs[0], buildingNpcs[3], ...room101Kids];
  floor2.npcs = [buildingNpcs[1], buildingNpcs[2], buildingNpcs[4]];
  canteen.npcs = [
    {
      name: "Cashier",
      role: "cashier",
      seated: true,
      x: 50 * TILE + 8,
      y: 33 * TILE + 8,
      facing: "down",
      dialogueLines: ["What would you like today? The plov is fresh!"],
      look: { outfit: "chef", hairStyle: "short", hair: "#49332a", skin: "#d5a580", top: "#f4f2ea", apron: "#ffffff", pants: "#2b3341", cap: { color: "#ffffff", style: "chef" } }
    },
    ...[
      {
        tableIndex: 3, side: "top",
        look: { outfit: "hoodie", hairStyle: "quiff", hair: "#2c2422", skin: "#e1b18d", top: "#a34642", pants: "#334156" },
        lines: ["This plov is delicious!", "I always come here between classes."]
      },
      {
        tableIndex: 10, side: "bottom",
        look: { outfit: "sweater", hairStyle: "curly", hair: "#ba8148", skin: "#e8bb94", top: "#568268", shirt: "#f4f2ea", pants: "#453b39", glasses: true },
        lines: ["The canteen is a great place to relax.", "I saved room for dessert."]
      },
      {
        tableIndex: 17, side: "top",
        look: { outfit: "denim", hairStyle: "long", hair: "#34221c", skin: "#c99272", top: "#5a84b4", inner: "#9868a8", pants: "#323747", headphones: "#262b33" },
        lines: ["We have a big exam next week.", "A good lunch helps me focus."]
      },
      {
        tableIndex: 24, side: "bottom",
        look: { outfit: "tee", hairStyle: "buzz", hair: "#1d1b19", skin: "#e3b18d", top: "#c58c3c", pants: "#39454f", shortSleeve: true },
        lines: ["I like meeting friends here.", "The food counter has something for everyone."]
      }
    ].map((student) => {
      const table = canteenTables[Math.min(student.tableIndex, canteenTables.length - 1)];
      const top = student.side === "top";
      return {
        name: "Student",
        role: "canteenStudent",
        seated: true,
        x: table.x * TILE + 8,
        y: (table.y + (top ? 0 : 3)) * TILE + 8,
        facing: top ? "down" : "up",
        dialogueLines: student.lines,
        look: student.look
      };
    })
  ];
  let buildingBVisited = false;
  const getNpcs = () => {
    if (isBuildingScene()) {
      return activeWorld.npcs || [];
    }
    if (activeScene === "welcome") {
      return welcomeWorld.npcs;
    }
    if (activeScene === "welcomeInterior") {
      return welcomeInteriorWorld.npcs;
    }
    return campusWorld.npcs;
  };
  const getNearbyNpc = () => getNpcs()
    .map((npc) => ({ npc, distance: Math.hypot(player.x - npc.x, player.y - npc.y) }))
    .filter(({ distance }) => distance < TILE * 3)
    .sort((first, second) => first.distance - second.distance)[0]?.npc || null;
  let questComplete = false;

  const updateQuestGoal = () => {
    if (questComplete) {
      questGoal.textContent = "Portfolio approved!";
      questGoal.classList.add("is-complete");
    } else if (!gateUnlocked) {
      questGoal.textContent = "Scan your student card";
      questGoal.classList.remove("is-complete");
    } else if (!buildingBVisited) {
      questGoal.textContent = "Find Building B";
      questGoal.classList.remove("is-complete");
    } else if (!teacherQuestStarted) {
      questGoal.textContent = "Find Mr. Shahaliyev";
      questGoal.classList.remove("is-complete");
    } else if (earnedBadges.size < 3) {
      questGoal.textContent = `Earn 3 project badges (${earnedBadges.size} / 3)`;
      questGoal.classList.remove("is-complete");
    } else {
      questGoal.textContent = "Return to Mr. Shahaliyev for your final exam";
      questGoal.classList.remove("is-complete");
    }
  };

  const awardBadge = (badge) => {
    if (earnedBadges.has(badge)) return;
    earnedBadges.add(badge);
    const slot = badgeSlots.querySelector(`[data-badge="${badge}"]`);
    slot?.classList.add("is-earned");
    updateQuestGoal();
    showMessage(`Badge earned: ${badge === "logic" ? "Logic Gates 🔌" : badge === "robotics" ? "Robotics 🤖" : "Hour of AI 🎓"}`, 3200);
  };

  let activeWorld = welcomeWorld;
  const camera = {
    x: clamp(player.x - VIEW_WIDTH / 2, 0, MAP_WIDTH * TILE - VIEW_WIDTH),
    y: clamp(player.y - VIEW_HEIGHT / 2, 0, MAP_HEIGHT * TILE - VIEW_HEIGHT)
  };
  const guideWorlds = {
    welcome: welcomeWorld,
    welcomeInterior: welcomeInteriorWorld,
    campus: campusWorld,
    buildingB,
    buildingB2: floor2,
    buildingBMinus1: canteen
  };
  const guideLinks = () => [
    {
      from: "welcome",
      to: "campus",
      label: "Turnstiles to campus",
      fromGoals: [{ x: 19, y: 1 }],
      fromMarker: { x: 19.5, y: 1.5 },
      toGoals: [{ x: 31, y: 2 }]
    },
    {
      from: "campus",
      to: "welcome",
      label: "Welcome Center exit",
      fromGoals: [{ x: 31, y: 1 }],
      fromMarker: { x: 31.5, y: 1.5 },
      toGoals: [{ x: 19, y: 2 }]
    },
    {
      from: "welcome",
      to: "welcomeInterior",
      label: "Welcome Center door",
      fromGoals: [{ x: 29, y: 13 }],
      fromMarker: { x: 29.5, y: 13.5 },
      toGoals: [{ x: 2, y: 7 }]
    },
    {
      from: "welcomeInterior",
      to: "welcome",
      label: "Welcome Center exit",
      fromGoals: [{ x: 0, y: 8 }],
      fromMarker: { x: 0.5, y: 8.5 },
      toGoals: [{ x: 26, y: 13 }]
    },
    {
      from: "campus",
      to: "buildingB",
      label: "Building B entrance",
      fromGoals: [{ x: 49, y: 21 }],
      fromMarker: { x: 49.5, y: 21.5 },
      toGoals: [{ x: 20, y: 26 }]
    },
    {
      from: "buildingB",
      to: "campus",
      label: "Building B exit",
      fromGoals: [{ x: 20, y: 27 }],
      fromMarker: { x: 20.5, y: 27.5 },
      toGoals: [{ x: 49, y: 21 }]
    },
    {
      from: "buildingB",
      to: "buildingB2",
      label: "Stairs up to Floor 2",
      fromGoals: [{ x: 8, y: 20 }],
      fromMarker: { x: 8, y: 20.5 },
      escapeGoals: [{ x: 8, y: 22 }],
      fromRegion: { x: upperStair.x, y: upperStair.y, width: upperStair.tileWidth, height: upperStair.tileHeight },
      toGoals: [{ x: 8, y: 20 }]
    },
    {
      from: "buildingB2",
      to: "buildingB",
      label: "Stairs down to Floor 1",
      fromGoals: [{ x: 8, y: 20 }],
      fromMarker: { x: 8, y: 20.5 },
      escapeGoals: [{ x: 8, y: 22 }],
      fromRegion: { x: upperStair.x, y: upperStair.y, width: upperStair.tileWidth, height: upperStair.tileHeight },
      toGoals: [{ x: 8, y: 20 }]
    },
    {
      from: "buildingB",
      to: "buildingBMinus1",
      label: "Stairs down to the Canteen",
      fromGoals: [{ x: 15, y: 20 }],
      fromMarker: { x: 15, y: 20.5 },
      escapeGoals: [{ x: 15, y: 22 }],
      fromRegion: { x: lowerStair.x, y: lowerStair.y, width: lowerStair.tileWidth, height: lowerStair.tileHeight },
      toGoals: [{ x: 15, y: 20 }]
    },
    {
      from: "buildingBMinus1",
      to: "buildingB",
      label: "Stairs up to Floor 1",
      fromGoals: [{ x: 15, y: 20 }],
      fromMarker: { x: 15, y: 20.5 },
      escapeGoals: [{ x: 15, y: 22 }],
      fromRegion: { x: lowerStair.x, y: lowerStair.y, width: lowerStair.tileWidth, height: lowerStair.tileHeight },
      toGoals: [{ x: 15, y: 20 }]
    }
  ];
  const guideObjectives = () => {
    if (questComplete) {
      return [];
    }
    if (!gateUnlocked) {
      return [{
        id: "turnstiles",
        scene: "welcome",
        label: "Turnstiles",
        marker: { x: 19.5, y: 8.5 },
        goals: [{ x: 19, y: 9 }, { x: 18, y: 9 }, { x: 20, y: 9 }]
      }];
    }
    if (!buildingBVisited) {
      return [{
        id: "building-b",
        scene: "campus",
        label: "Building B",
        marker: { x: 49.5, y: 21.5 },
        goals: [{ x: 49, y: 21 }, { x: 48, y: 21 }, { x: 50, y: 21 }]
      }];
    }
    const instructor = buildingNpcs.find((npc) => npc.role === "instructor");
    const teacherGoal = {
      id: "instructor",
      scene: "buildingB2",
      label: "Mr. Shahaliyev",
      floor: "Floor 2",
      marker: { x: instructor.x / TILE, y: instructor.y / TILE },
      goals: [{ x: 47, y: 8 }, { x: 46, y: 8 }, { x: 48, y: 8 }]
    };
    if (!teacherQuestStarted || earnedBadges.size >= 3) {
      return [teacherGoal];
    }

    const objectives = [];
    if (!earnedBadges.has("logic")) {
      objectives.push({
        id: "logic-gates",
        scene: "buildingB2",
        label: "Logic Gates workbench",
        floor: "Floor 2",
        marker: { x: 5.5, y: 4.5 },
        goals: [{ x: 5, y: 5 }, { x: 3, y: 4 }, { x: 7, y: 4 }, { x: 5, y: 3 }]
      });
    }
    if (!earnedBadges.has("robotics")) {
      objectives.push({
        id: "robotics",
        scene: "buildingB2",
        label: "Robotics table",
        floor: "Floor 2",
        marker: { x: 15.5, y: 4.5 },
        goals: [{ x: 15, y: 5 }, { x: 13, y: 4 }, { x: 17, y: 4 }, { x: 15, y: 3 }]
      });
    }
    if (!earnedBadges.has("ai")) {
      room101Kids.forEach((kid, index) => {
        objectives.push({
          id: `hour-of-ai-${index}`,
          scene: "buildingB",
          label: "Hour of AI students",
          floor: "Room 101",
          marker: { x: kid.x / TILE, y: kid.y / TILE },
          goals: [{ x: kid.x / TILE, y: kid.y / TILE }]
        });
      });
    }
    return objectives;
  };
  const guide = window.AdaGuide.create({ tileSize: TILE });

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

  const drawCanteenFloorTile = (x, y, tileX, tileY) => {
    const shades = ["#f3f2ed", "#e7e7e2", "#ededeb", "#f7f6f1"];
    context.fillStyle = shades[(tileX * 5 + tileY * 3) % shades.length];
    context.fillRect(x, y, TILE, TILE);
    context.fillStyle = "#d1d2d0";
    context.fillRect(x, y + TILE - 1, TILE, 1);
    context.fillRect(x + TILE - 1, y, 1, TILE);
    if (tileX % 6 === 0) {
      context.fillStyle = "#7b8083";
      context.fillRect(x + 2, y, 2, TILE);
      context.fillStyle = "#aeb2b2";
      context.fillRect(x + 4, y, 1, TILE);
    }
    if ((tileX + tileY) % 4 === 0) {
      context.fillStyle = "#fff";
      context.fillRect(x + 7, y + 4, 3, 1);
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
    fx.glassSheen(context, x + 3, y + 3, 10, 9, x + camera.x, fxNow);
  };

  const drawInteriorGlassTile = (x, y) => {
    context.fillStyle = "#709a9b";
    context.fillRect(x, y, TILE, TILE);
    context.fillStyle = "#a9d2d0";
    context.fillRect(x + 2, y + 2, 12, 11);
    context.fillStyle = "#d9f0e9";
    context.fillRect(x + 4, y + 3, 3, 8);
    context.fillStyle = "#578282";
    context.fillRect(x, y + 14, TILE, 2);
    context.fillRect(x + 8, y + 2, 1, 11);
    fx.glassSheen(context, x + 2, y + 2, 12, 11, x + camera.x, fxNow);
  };

  const drawGameText = (text, x, y, size = 8) => {
    context.font = `${size}px "Press Start 2P", monospace`;
    context.fillText(text, Math.round(x), Math.round(y));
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
        } else if (tile === "glass") {
          drawInteriorGlassTile(x, y);
        } else if (tile === "wall") {
          drawWallTile(x, y);
        } else if (tile === "canteen") {
          drawCanteenFloorTile(x, y, tileX, tileY);
        } else {
          drawFloorTile(x, y, tileX, tileY);
        }
      }
    }
  };

  const drawPlaque = (door) => {
    const textWidth = Math.max(32, door.label.length * 8 + 16);
    const x = door.start * TILE + TILE - textWidth / 2 - camera.x;
    const y = door.signY * TILE + 2 - camera.y;
    context.fillStyle = "#344453";
    context.fillRect(x, y, textWidth, 16);
    context.fillStyle = "#eef3f6";
    context.fillRect(x + 1, y + 1, textWidth - 2, 14);
    context.fillStyle = "#263748";
    context.textAlign = "center";
    context.textBaseline = "middle";
    drawGameText(door.label, x + textWidth / 2, y + 8);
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

  // Logic Gates workbench: breadboard, colored jumper wires, glowing LEDs and a small chip.
  const drawLogicWorkbench = (item, now) => {
    drawDesk(item, "#4e6467");
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    context.fillStyle = "#1d2a2d";
    context.fillRect(x + 3, y, 30, 11);
    context.fillStyle = "#eef0ea";
    context.fillRect(x + 4, y + 1, 28, 9);
    context.fillStyle = "#c9cfc9";
    context.fillRect(x + 4, y + 5, 28, 1);
    context.fillStyle = "#8b9692";
    for (let column = 6; column < 31; column += 3) {
      context.fillRect(x + column, y + 3, 1, 1);
      context.fillRect(x + column, y + 8, 1, 1);
    }
    context.fillStyle = "#272f33";
    context.fillRect(x + 12, y + 2, 9, 4);
    context.fillStyle = "#5c666b";
    context.fillRect(x + 13, y + 2, 1, 1);
    context.fillStyle = "#e0463f";
    context.fillRect(x + 8, y + 3, 1, 5);
    context.fillRect(x + 8, y + 7, 5, 1);
    context.fillStyle = "#2f7de1";
    context.fillRect(x + 21, y + 3, 5, 1);
    context.fillRect(x + 25, y + 3, 1, 5);
    context.fillStyle = "#f0c53a";
    context.fillRect(x + 15, y + 7, 1, 2);
    context.fillRect(x + 15, y + 8, 8, 1);
    const blink = Math.floor(now / 500) % 2 === 0;
    const leds = [["#ff4a4a", "#ffb0a8", 35], ["#58e07a", "#c8ffd5", 39], ["#ffd34a", "#fff1b3", 43]];
    leds.forEach(([color, glow, offset], index) => {
      const lit = blink || index !== 1;
      context.fillStyle = "#1d2a2d";
      context.fillRect(x + offset - 1, y + 3, 5, 6);
      context.fillStyle = lit ? color : "#4c5557";
      context.fillRect(x + offset, y + 4, 3, 4);
      if (lit) {
        context.fillStyle = glow;
        context.fillRect(x + offset, y + 4, 1, 1);
      }
    });
  };

  const drawActivitySign = (item) => {
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    const width = item.tileWidth * TILE;
    const height = item.tileHeight * TILE;
    context.fillStyle = "#324b51";
    context.fillRect(x, y + 1, width, height - 2);
    context.fillStyle = "#d6e0d9";
    context.strokeStyle = "#a9c5bc";
    context.lineWidth = 1;
    context.fillRect(x + 2, y + 3, width - 4, height - 6);
    context.strokeRect(Math.round(x + 1), Math.round(y + 2), width - 2, height - 4);
    context.fillStyle = "#213a40";
    context.textAlign = "center";
    context.textBaseline = "top";
    drawGameText(item.title, x + width / 2, y + 6);
    drawGameText(item.subtitle || "PRESS E TO PLAY", x + width / 2, y + 19);
  };

  const drawRobotTable = (item) => {
    drawDesk(item, "#4e6467");
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    context.fillStyle = "#ecefeb";
    context.fillRect(x + 5, y + 1, 27, 11);
    context.fillStyle = "#202a2d";
    context.fillRect(x + 8, y + 4, 21, 5);
    context.fillStyle = "#e2b735";
    context.fillRect(x + 11, y + 5, 6, 3);
    context.fillStyle = "#5ba2b0";
    context.fillRect(x + 19, y + 5, 6, 3);
    context.fillStyle = "#303a40";
    context.fillRect(x + 15, y + 3, 5, 2);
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
    const width = Math.max(item.width, item.text.length * 8 + 8);
    context.fillStyle = "#78838b";
    context.fillRect(x, y + 1, width, 15);
    context.fillStyle = "#f8fbfc";
    context.fillRect(x + 2, y + 2, width - 4, 11);
    context.fillStyle = "#dce7ed";
    context.fillRect(x + 3, y + 3, width - 6, 1);
    context.fillStyle = "#455c6b";
    context.textAlign = "center";
    context.textBaseline = "middle";
    drawGameText(item.text, x + width / 2, y + 8);
    context.fillStyle = "#a7b3b9";
    context.fillRect(x + 4, y + 15, width - 8, 1);
  };

  const drawWelcome = (item) => {
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    context.fillStyle = "#60717f";
    context.fillRect(x, y + 1, 152, 18);
    context.fillStyle = "#f8f6ef";
    context.fillRect(x + 2, y + 2, 148, 14);
    context.fillStyle = "#354c60";
    context.textAlign = "center";
    context.textBaseline = "middle";
    drawGameText("ADA University", x + 76, y + 9);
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

  const drawInteriorRug = (item) => {
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    const width = item.tileWidth * TILE;
    const height = item.tileHeight * TILE;
    context.fillStyle = "#4d7375";
    context.fillRect(x, y, width, height);
    context.fillStyle = "#82a2a0";
    context.fillRect(x + 4, y + 4, width - 8, height - 8);
    context.fillStyle = "#577f80";
    context.fillRect(x + 8, y + 8, width - 16, height - 16);
    context.fillStyle = "#c2d1c9";
    context.fillRect(x + 10, y + 10, 4, 2);
    context.fillRect(x + width - 14, y + height - 12, 4, 2);
  };

  const drawLectern = (item) => {
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    context.fillStyle = "rgb(30 34 36 / 22%)";
    context.fillRect(x + 2, y + 14, 13, 2);
    context.fillStyle = "#4b3322";
    context.fillRect(x + 3, y + 7, 10, 8);
    context.fillStyle = "#7a5636";
    context.fillRect(x + 4, y + 8, 8, 6);
    context.fillStyle = "#a47b52";
    context.fillRect(x + 2, y + 4, 12, 4);
    context.fillStyle = "#d1ab7c";
    context.fillRect(x + 3, y + 4, 10, 1);
    context.fillStyle = "#f2f0e6";
    context.fillRect(x + 5, y + 5, 6, 2);
  };

  // Shared 3/4-view sofa: backrest, two armrests, seat cushions with seams, shading, legs and shadow.
  const drawRealisticSofa = (x, y, width, height) => {
    const bottom = y + height;
    const cushions = width > 64 ? 3 : 2;
    context.fillStyle = "rgb(30 34 36 / 24%)";
    context.beginPath();
    context.ellipse(x + width / 2, bottom - 1, width / 2 - 1, 3, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#2b1215";
    context.fillRect(x + 3, bottom - 5, 3, 4);
    context.fillRect(x + width - 6, bottom - 5, 3, 4);
    context.fillRect(x + Math.round(width / 2) - 1, bottom - 5, 3, 4);

    // Backrest, taller than the seat, with a lighter top edge.
    context.fillStyle = "#4a1519";
    context.fillRect(x + 2, y + 1, width - 4, 17);
    context.fillStyle = "#862630";
    context.fillRect(x + 3, y + 2, width - 6, 15);
    context.fillStyle = "#a83440";
    context.fillRect(x + 4, y + 3, width - 8, 8);
    context.fillStyle = "#d8636b";
    context.fillRect(x + 5, y + 3, width - 10, 1);
    context.fillStyle = "#6c1d26";
    context.fillRect(x + 4, y + 13, width - 8, 3);

    // Seat base with a darker front skirt.
    context.fillStyle = "#4a1519";
    context.fillRect(x + 4, bottom - 11, width - 8, 8);
    context.fillStyle = "#6c1d26";
    context.fillRect(x + 5, bottom - 10, width - 10, 6);

    // Seat cushions separated by seams, each with a highlight on top.
    const seatWidth = width - 16;
    for (let index = 0; index < cushions; index += 1) {
      const left = x + 8 + Math.round((seatWidth * index) / cushions);
      const right = x + 8 + Math.round((seatWidth * (index + 1)) / cushions);
      const cushionWidth = right - left - (index < cushions - 1 ? 1 : 0);
      context.fillStyle = "#4a1519";
      context.fillRect(left - 1, y + 15, cushionWidth + 2, 11);
      context.fillStyle = "#c13f49";
      context.fillRect(left, y + 16, cushionWidth, 9);
      context.fillStyle = "#e07a80";
      context.fillRect(left + 1, y + 16, cushionWidth - 2, 2);
      context.fillStyle = "#982f39";
      context.fillRect(left, y + 23, cushionWidth, 2);
    }

    // Armrests on both sides with rounded tops and darker outer edges.
    for (const side of [0, 1]) {
      const armX = side === 0 ? x : x + width - 8;
      context.fillStyle = "#4a1519";
      context.fillRect(armX, y + 8, 8, bottom - y - 12);
      context.fillStyle = "#a83440";
      context.fillRect(armX + 1, y + 9, 6, bottom - y - 14);
      context.fillStyle = "#d8636b";
      context.fillRect(armX + 2, y + 9, 4, 2);
      context.fillStyle = "#7a2530";
      context.fillRect(side === 0 ? armX + 1 : armX + 5, y + 12, 2, bottom - y - 18);
    }
  };

  const drawInteriorSofa = (item) => {
    drawRealisticSofa(item.x * TILE - camera.x, item.y * TILE - camera.y, item.tileWidth * TILE, item.tileHeight * TILE);
  };

  const drawInteriorTable = (item) => {
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    const width = item.tileWidth * TILE;
    context.fillStyle = "#51616a";
    context.fillRect(x + 5, y + 5, width - 10, 20);
    context.fillStyle = "#a9815b";
    context.fillRect(x + 2, y + 3, width - 4, 6);
    context.fillStyle = "#d2ad7f";
    context.fillRect(x + 5, y + 4, width - 10, 1);
    context.fillStyle = "#35454b";
    context.fillRect(x + 7, y + 24, 3, 5);
    context.fillRect(x + width - 10, y + 24, 3, 5);
  };

  const drawInteriorChair = (item) => {
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    context.fillStyle = "#34464d";
    context.fillRect(x + 3, y + 2, 10, 8);
    context.fillStyle = "#658186";
    context.fillRect(x + 4, y + 3, 8, 5);
    context.fillStyle = "#43565b";
    context.fillRect(x + 2, y + 9, 12, 4);
    context.fillStyle = "#303b40";
    context.fillRect(x + 4, y + 13, 2, 3);
    context.fillRect(x + 10, y + 13, 2, 3);
  };

  const drawInteriorDesk = (item) => {
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    const width = item.tileWidth * TILE;
    context.fillStyle = "#58666b";
    context.fillRect(x + 2, y + 6, width - 4, 21);
    context.fillStyle = "#edece4";
    context.fillRect(x + 5, y + 9, width - 10, 14);
    context.fillStyle = "#c7d0cd";
    context.fillRect(x + 7, y + 11, width - 14, 1);
    context.fillStyle = "#624b39";
    context.fillRect(x, y + 3, width, 7);
    context.fillStyle = "#bd9871";
    context.fillRect(x + 2, y + 3, width - 4, 2);
    context.fillStyle = "#303940";
    context.fillRect(x + 15, y - 9, 15, 11);
    context.fillStyle = "#8fc7ce";
    context.fillRect(x + 17, y - 7, 11, 7);
    context.fillStyle = "#536168";
    context.fillRect(x + 21, y + 2, 3, 2);
    context.fillStyle = "#36454a";
    context.fillRect(x + 31, y + 5, 15, 3);
    context.fillStyle = "#d4dfe0";
    context.fillRect(x + 33, y + 6, 11, 1);
  };

  const drawInteriorScreen = (item) => {
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    const width = item.tileWidth * TILE;
    context.fillStyle = "#536d72";
    context.fillRect(x, y, width, 19);
    context.fillStyle = "#1c343b";
    context.fillRect(x + 3, y + 3, width - 6, 12);
    context.fillStyle = "#8bd2d0";
    context.textAlign = "center";
    context.textBaseline = "middle";
    drawGameText("ADA University", x + width / 2, y + 10);
  };

  const drawInteriorDoor = (item) => {
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    const slide = Math.round(welcomeDoorOpen * 14);
    context.fillStyle = "#4d7375";
    context.fillRect(x, y, 2, TILE * 2);
    context.fillRect(x + 8, y, 2, TILE * 2);
    context.fillStyle = "rgb(23 62 65 / 35%)";
    context.fillRect(x + 2, y, 6, TILE * 2);
    context.fillStyle = "#9bd5d0";
    context.fillRect(x + 2, y + 1 - slide, 6, 14);
    context.fillRect(x + 2, y + TILE + 1 + slide, 6, 14);
    context.fillStyle = "#d4eeea";
    context.fillRect(x + 3, y + 3 - slide, 2, 9);
    context.fillRect(x + 3, y + TILE + 3 + slide, 2, 9);
  };

  const drawInteriorCooler = (item) => {
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    context.fillStyle = "#63747a";
    context.fillRect(x + 3, y + 3, 12, 25);
    context.fillStyle = "#d4e4e3";
    context.fillRect(x + 5, y + 5, 8, 17);
    context.fillStyle = "#82c5d0";
    context.fillRect(x + 7, y + 1, 5, 6);
    context.fillStyle = "#50636a";
    context.fillRect(x + 6, y + 23, 6, 3);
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

  const drawStairs = (item) => {
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    const width = item.tileWidth * TILE;
    const height = item.tileHeight * TILE;
    context.fillStyle = "#d3d7da";
    context.fillRect(x + 1, y + 1, width - 2, height - 2);
    for (let step = 0; step < 3; step += 1) {
      const stepY = y + step * TILE;
      context.fillStyle = "#fff";
      context.fillRect(x + 3, stepY + 1, width - 6, TILE - 2);
      context.fillStyle = "#d4d8db";
      context.fillRect(x + 3, stepY + TILE - 2, width - 6, 1);
    }
    context.fillStyle = "#d5dadd";
    context.fillRect(x + 1, y + 1, 1, height - 2);
    context.fillRect(x + width - 2, y + 1, 1, height - 2);
    context.fillStyle = "#fff";
    context.fillRect(x + 2, y + 2, 1, height - 4);
    context.fillRect(x + width - 3, y + 2, 1, height - 4);

    const signWidth = item.sign.length * 8 + 12;
    const signX = x + (width - signWidth) / 2;
    context.fillStyle = "#d4d8db";
    context.fillRect(signX, y - 19, signWidth, 16);
    context.fillStyle = "#f8f8f5";
    context.fillRect(signX + 1, y - 18, signWidth - 2, 14);
    context.fillStyle = "#454c51";
    context.textAlign = "center";
    context.textBaseline = "middle";
    drawGameText(item.sign, signX + signWidth / 2, y - 11);
  };

  const drawCanteenPillar = (item) => {
    const x = item.x * TILE - camera.x + 8;
    const y = item.y * TILE - camera.y + 8;
    context.fillStyle = "rgb(43 49 53 / 20%)";
    context.beginPath();
    context.ellipse(x + 1, y + 7, 11, 6, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#bfc4c5";
    context.beginPath();
    context.ellipse(x, y, 9, 12, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#fdfdf9";
    context.beginPath();
    context.ellipse(x - 2, y - 2, 6, 9, 0, 0, Math.PI * 2);
    context.fill();
  };

  const drawCanteenAccentWall = (item) => {
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    const width = item.tileWidth * TILE;
    const height = item.tileHeight * TILE;
    context.fillStyle = "#d76e34";
    context.fillRect(x, y, width, height);
    context.fillStyle = "#ef9a52";
    context.fillRect(x, y, width, 5);
    context.fillStyle = "#b6532c";
    context.fillRect(x, y + height - 5, width, 5);
    context.fillStyle = "#f4b170";
    context.fillRect(x + 8, y + 10, width - 16, 2);
  };

  const drawCanteenPortraits = (item) => {
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    for (let index = 0; index < 5; index += 1) {
      const frameX = x + index * 36;
      context.fillStyle = "#423f3c";
      context.fillRect(frameX, y + 3, 26, 34);
      context.fillStyle = "#f6f5ef";
      context.fillRect(frameX + 2, y + 5, 22, 30);
      context.fillStyle = "#25292d";
      context.fillRect(frameX + 5, y + 8, 16, 23);
      context.fillStyle = "#e8e8e1";
      context.fillRect(frameX + 8, y + 11, 10, 9);
      context.fillStyle = "#353a40";
      context.fillRect(frameX + 6, y + 23, 14, 6);
      context.fillStyle = "#fff";
      context.fillRect(frameX + 10, y + 12, 2, 2);
      context.fillRect(frameX + 15, y + 12, 2, 2);
    }
  };

  const drawCanteenSofa = (item) => {
    drawRealisticSofa(item.x * TILE - camera.x, item.y * TILE - camera.y, item.tileWidth * TILE, item.tileHeight * TILE);
  };

  const drawCanteenCounter = (item, now = 0) => {
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    const width = item.tileWidth * TILE;
    const height = item.tileHeight * TILE;
    const categories = [
      { name: "PLOV", price: "$4", color: "#e9c34e" },
      { name: "SALAD", price: "$3", color: "#72a454" },
      { name: "SOUP", price: "$3", color: "#d47b37" },
      { name: "KEBAB", price: "$5", color: "#a84d35" },
      { name: "BREAD", price: "$1", color: "#c7904d" },
      { name: "FRUIT", price: "$2", color: "#e14d46" },
      { name: "DESSERT", price: "$3", color: "#d68ac1" }
    ];
    context.fillStyle = "rgb(36 41 43 / 28%)";
    context.fillRect(x + 3, y + 3, width - 3, height);
    context.fillStyle = "#47545a";
    context.fillRect(x, y, width, height);
    context.fillStyle = "#e6e9e7";
    context.fillRect(x + 2, y + 2, width - 5, height - 4);
    context.fillStyle = "#909a9b";
    context.fillRect(x + 4, y + 4, width - 9, height - 8);

    const sectionHeight = (height - 8) / categories.length;
    categories.forEach((food, index) => {
      const sectionY = y + 4 + index * sectionHeight;
      context.fillStyle = "#c3c9c8";
      context.fillRect(x + 5, sectionY + sectionHeight - 1, width - 10, 1);
      context.fillStyle = "#27373e";
      context.textAlign = "left";
      context.textBaseline = "top";
      drawGameText(food.name, x + 8, sectionY + 3);
      context.fillStyle = "#f4eedc";
      context.fillRect(x + width - 34, sectionY + 2, 27, 12);
      context.fillStyle = "#3e4544";
      drawGameText(food.price, x + width - 31, sectionY + 4);

      const trayX = x + 7;
      const trayY = sectionY + 18;
      const trayWidth = width - 14;
      const trayHeight = Math.max(34, sectionHeight - 21);
      context.fillStyle = "#bbc3c5";
      context.fillRect(trayX, trayY, trayWidth, trayHeight);
      context.fillStyle = "#f4f4ef";
      context.fillRect(trayX + 2, trayY + 2, trayWidth - 4, trayHeight - 4);
      context.fillStyle = "#7c898c";
      context.fillRect(trayX + 2, trayY + trayHeight - 3, trayWidth - 4, 1);
      context.fillStyle = food.color;
      if (index === 0) {
        context.fillRect(trayX + 8, trayY + 8, 41, 12);
        context.fillStyle = "#f6df72";
        for (let grain = 0; grain < 8; grain += 1) {
          context.fillRect(trayX + 10 + (grain * 17) % 37, trayY + 9 + (grain % 3) * 3, 3, 2);
        }
        context.fillStyle = "#7b9d44";
        context.fillRect(trayX + 24, trayY + 16, 3, 3);
        context.fillRect(trayX + 42, trayY + 12, 3, 3);
      } else if (index === 1) {
        context.fillStyle = "#477a52";
        context.beginPath();
        context.ellipse(trayX + trayWidth / 2, trayY + trayHeight / 2, 20, 10, 0, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = "#6ca85c";
        context.fillRect(trayX + 17, trayY + 10, 28, 8);
        context.fillStyle = "#e65c48";
        context.fillRect(trayX + 23, trayY + 11, 5, 5);
        context.fillRect(trayX + 36, trayY + 14, 5, 4);
        context.fillStyle = "#f1d264";
        context.fillRect(trayX + 30, trayY + 10, 4, 4);
      } else if (index === 2) {
        for (let pot = 0; pot < 3; pot += 1) {
          const potX = trayX + 10 + pot * 25;
          context.fillStyle = "#637074";
          context.fillRect(potX, trayY + 12, 17, 12);
          context.fillStyle = "#c17b38";
          context.fillRect(potX + 2, trayY + 10, 13, 9);
          context.fillStyle = "#e6a84b";
          context.fillRect(potX + 4, trayY + 13, 8, 3);
          const steam = Math.round(Math.sin(now * 0.008 + pot) * 2);
          context.fillStyle = "rgb(255 255 255 / 78%)";
          context.fillRect(potX + 5 + steam, trayY + 5, 2, 4);
          context.fillRect(potX + 10 - steam, trayY + 3, 2, 5);
        }
      } else if (index === 3) {
        for (let skewer = 0; skewer < 3; skewer += 1) {
          const skewerX = trayX + 11 + skewer * 22;
          context.fillStyle = "#765139";
          context.fillRect(skewerX, trayY + 7, 2, 23);
          for (let bite = 0; bite < 3; bite += 1) {
            context.fillStyle = bite % 2 ? "#597b48" : "#9b4936";
            context.fillRect(skewerX - 3, trayY + 9 + bite * 6, 8, 5);
          }
        }
      } else if (index === 4) {
        context.fillStyle = "#99734c";
        context.fillRect(trayX + 11, trayY + 13, 48, 12);
        context.fillStyle = "#d9b36f";
        for (let loaf = 0; loaf < 3; loaf += 1) {
          context.fillRect(trayX + 15 + loaf * 14, trayY + 8, 12, 9);
          context.fillStyle = "#f1d49a";
          context.fillRect(trayX + 18 + loaf * 14, trayY + 10, 5, 1);
          context.fillStyle = "#d9b36f";
        }
      } else if (index === 5) {
        const fruits = ["#d94c43", "#e7b948", "#6ca85a", "#8c5cb0", "#e7893f", "#d94c43"];
        fruits.forEach((color, fruitIndex) => {
          context.fillStyle = color;
          context.beginPath();
          context.arc(trayX + 14 + (fruitIndex % 3) * 17, trayY + 11 + Math.floor(fruitIndex / 3) * 12, 5, 0, Math.PI * 2);
          context.fill();
          context.fillStyle = "#4e8749";
          context.fillRect(trayX + 13 + (fruitIndex % 3) * 17, trayY + 5 + Math.floor(fruitIndex / 3) * 12, 3, 3);
        });
      } else {
        for (let cake = 0; cake < 3; cake += 1) {
          const cakeX = trayX + 10 + cake * 24;
          context.fillStyle = "#c18b64";
          context.fillRect(cakeX, trayY + 12, 17, 11);
          context.fillStyle = ["#d98ac1", "#f0d477", "#b794d4"][cake];
          context.fillRect(cakeX, trayY + 8, 17, 6);
          context.fillStyle = "#fff4df";
          context.fillRect(cakeX + 6, trayY + 9, 4, 2);
        }
      }
    });
    context.fillStyle = "rgb(208 239 238 / 33%)";
    context.fillRect(x + 5, y + 5, 4, height - 10);
    context.fillStyle = "#e8eded";
    context.fillRect(x + width - 4, y + 4, 2, height - 8);
  };

  const drawCanteenVending = (item) => {
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    const width = item.tileWidth * TILE;
    const height = item.tileHeight * TILE;
    context.fillStyle = "#39464d";
    context.fillRect(x + 2, y, width - 4, height);
    context.fillStyle = "#a7c8ca";
    context.fillRect(x + 5, y + 3, width - 10, height - 13);
    if (item.drinks) {
      const bottleColors = ["#d64d46", "#e1b548", "#397db5", "#6da657", "#8c65a8", "#db7642"];
      for (let bottle = 0; bottle < bottleColors.length; bottle += 1) {
        const bottleX = x + 10 + bottle * 12;
        context.fillStyle = bottleColors[bottle];
        context.fillRect(bottleX, y + 8, 7, 14);
        context.fillRect(bottleX + 1, y + 5, 5, 4);
        context.fillStyle = "#e5f1ed";
        context.fillRect(bottleX + 2, y + 12, 3, 4);
      }
      context.fillStyle = "#dfe8e6";
      context.textAlign = "center";
      context.textBaseline = "top";
      drawGameText("DRINKS", x + width / 2, y + height - 15);
    } else {
      for (let row = 0; row < 3; row += 1) {
        for (let column = 0; column < 2; column += 1) {
          context.fillStyle = ["#dfb858", "#db6d59", "#73a9a0", "#decfc0", "#9d83aa", "#d9a85d"][row * 2 + column];
          context.fillRect(x + 7 + column * 10, y + 5 + row * 9, 6, 6);
        }
      }
    }
    context.fillStyle = "#d3d8d6";
    context.fillRect(x + width - 8, y + height - 8, 4, 5);
    context.fillStyle = "#20282d";
    context.fillRect(x + 6, y + height - 7, width - 12, 4);
  };

  const drawCanteenMenu = (item) => {
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    const width = item.tileWidth * TILE;
    context.fillStyle = "#725035";
    context.fillRect(x + 5, y + 30, 4, 18);
    context.fillRect(x + width - 9, y + 30, 4, 18);
    context.fillStyle = "#573e2e";
    context.fillRect(x, y, width, 33);
    context.fillStyle = "#182626";
    context.fillRect(x + 3, y + 3, width - 6, 27);
    context.fillStyle = "#f5ebc7";
    context.textAlign = "center";
    context.textBaseline = "top";
    drawGameText("MENU", x + width / 2, y + 7);
    context.fillRect(x + 13, y + 20, width - 26, 1);
  };

  const drawCanteenTable = (item) => {
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    const width = item.tileWidth * TILE;
    const height = item.tileHeight * TILE;
    context.fillStyle = "rgb(38 43 47 / 18%)";
    context.fillRect(x + 3, y + height - 3, width - 6, 4);
    context.fillStyle = "#81898b";
    context.fillRect(x + 5, y + 10, 3, height - 7);
    context.fillRect(x + width - 8, y + 10, 3, height - 7);
    context.fillStyle = "#f0f0eb";
    context.fillRect(x + 2, y + 3, width - 4, height - 10);
    context.fillStyle = "#fff";
    context.fillRect(x + 4, y + 4, width - 8, height - 14);
    context.fillStyle = "#cbd0cf";
    context.fillRect(x + 4, y + height - 7, width - 8, 2);
  };

  const drawCanteenTrayStack = (item) => {
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    for (let tray = 0; tray < 4; tray += 1) {
      const trayY = y + 30 - tray * 7;
      context.fillStyle = "#626d72";
      context.fillRect(x + 3, trayY + 4, 25, 4);
      context.fillStyle = "#e0e3e1";
      context.fillRect(x + 2, trayY, 27, 4);
      context.fillStyle = "#f6f7f3";
      context.fillRect(x + 4, trayY + 1, 21, 1);
    }
  };

  const drawCanteenRegister = (item) => {
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    context.fillStyle = "#3d484b";
    context.fillRect(x + 8, y + 4, 25, 20);
    context.fillStyle = "#20282d";
    context.fillRect(x + 12, y, 18, 12);
    context.fillStyle = "#a9d8d0";
    context.fillRect(x + 14, y + 2, 14, 7);
    context.fillStyle = "#dfe4df";
    for (let key = 0; key < 3; key += 1) {
      context.fillRect(x + 12 + key * 6, y + 14, 3, 3);
    }
  };

  const drawCanteenChair = (item) => {
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    const color = item.color || "#b64040";
    context.fillStyle = "#575a5c";
    context.fillRect(x + 3, y + 3, 10, 11);
    context.fillStyle = color;
    context.fillRect(x + 2, y + 2, 12, 7);
    context.fillStyle = "#fff";
    context.fillRect(x + 4, y + 4, 8, 1);
    context.fillStyle = "#464b4d";
    context.fillRect(x + 4, y + 14, 2, 2);
    context.fillRect(x + 10, y + 14, 2, 2);
  };

  const decorationDrawers = {
    desk: drawDesk,
    computer: drawComputer,
    workbench: drawWorkbench,
    logicWorkbench: drawLogicWorkbench,
    plant: drawPlant,
    bench: drawBench,
    whiteboard: drawWhiteboard,
    welcome: drawWelcome,
    reception: drawReception,
    mat: drawDoormat,
    teacherDesk: drawTeacherDesk,
    lectern: drawLectern,
    rug: drawInteriorRug,
    welcomeInteriorSofa: drawInteriorSofa,
    welcomeInteriorTable: drawInteriorTable,
    welcomeInteriorChair: drawInteriorChair,
    welcomeInteriorDesk: drawInteriorDesk,
    welcomeInteriorDoor: drawInteriorDoor,
    welcomeInteriorScreen: drawInteriorScreen,
    welcomeInteriorCooler: drawInteriorCooler,
    stairs: drawStairs,
    activitySign: drawActivitySign,
    canteenStairs: drawStairs,
    canteenAccentWall: drawCanteenAccentWall,
    canteenPortraits: drawCanteenPortraits,
    canteenPillar: drawCanteenPillar,
    canteenSofa: drawCanteenSofa,
    canteenCounter: drawCanteenCounter,
    canteenVending: drawCanteenVending,
    canteenTrayStack: drawCanteenTrayStack,
    canteenRegister: drawCanteenRegister,
    canteenMenu: drawCanteenMenu,
    canteenTable: drawCanteenTable,
    canteenChair: drawCanteenChair,
    robotTable: drawRobotTable
  };

  const FLAT_DECORATIONS = new Set(["rug", "mat"]);

  const drawDecorations = (now) => {
    const visible = decorations.filter((decoration) => {
      const screenX = decoration.x * TILE - camera.x;
      const screenY = decoration.y * TILE - camera.y;
      const screenRight = screenX + (decoration.tileWidth || 1) * TILE;
      const screenBottom = screenY + (decoration.tileHeight || 1) * TILE;
      return !(screenRight < -160 || screenX > VIEW_WIDTH + 160 || screenBottom < -48 || screenY > VIEW_HEIGHT + 48);
    });
    visible.filter((decoration) => FLAT_DECORATIONS.has(decoration.type))
      .forEach((decoration) => decorationDrawers[decoration.type](decoration, now));
    visible.forEach((decoration) => fx.decorationShadow(context, decoration, camera));
    visible.filter((decoration) => !FLAT_DECORATIONS.has(decoration.type))
      .forEach((decoration) => decorationDrawers[decoration.type](decoration, now));
    fx.life(context, visible, camera, now, VIEW_WIDTH, VIEW_HEIGHT);
  };

  // Outdoor tiles and landmarks are drawn procedurally at the same 16px scale.
  const drawOutdoorTiles = () => {
    const firstX = Math.max(0, Math.floor(camera.x / TILE));
    const firstY = Math.max(0, Math.floor(camera.y / TILE));
    const lastX = Math.min(MAP_WIDTH, firstX + Math.ceil(VIEW_WIDTH / TILE) + 2);
    const lastY = Math.min(MAP_HEIGHT, firstY + Math.ceil(VIEW_HEIGHT / TILE) + 2);
    for (let tileY = firstY; tileY < lastY; tileY += 1) {
      for (let tileX = firstX; tileX < lastX; tileX += 1) {
        const x = tileX * TILE - camera.x;
        const y = tileY * TILE - camera.y;
        const type = map[tileY][tileX];
        if (type === "grass") {
          context.fillStyle = (tileX + tileY) % 3 === 0 ? "#65955c" : "#6b9b61";
          context.fillRect(x, y, TILE, TILE);
          if ((tileX * 3 + tileY) % 5 === 0) {
            context.fillStyle = "#83ad6e";
            context.fillRect(x + 3, y + 5, 2, 1);
            context.fillRect(x + 11, y + 12, 2, 1);
          }
        } else if (type === "road") {
          context.fillStyle = "#777d80";
          context.fillRect(x, y, TILE, TILE);
          context.fillStyle = "#686e71";
          context.fillRect(x, y + 15, TILE, 1);
          if (tileX === 8) {
            context.fillStyle = "#e8e9df";
            context.fillRect(x + 14, y, 1, TILE);
          }
          if (tileX === 5 && tileY % 4 < 2) {
            context.fillStyle = "#e7c84a";
            context.fillRect(x + 7, y + 3, 2, 8);
          }
        } else if (type === "border") {
          context.fillStyle = (tileY % 2 === 0) ? "#727775" : "#7c817e";
          context.fillRect(x, y, TILE, TILE);
          context.fillStyle = "#969a94";
          context.fillRect(x + 2, y + 2, 12, 1);
          context.fillStyle = "#626966";
          context.fillRect(x, y + 14, TILE, 2);
        } else {
          const stone = ["#c9c8bd", "#d0cfc4", "#c3c4ba", "#d5d3c8"][(tileX * 5 + tileY * 3) % 4];
          context.fillStyle = type === "buildingFloor" ? "#b9d0ca" : stone;
          context.fillRect(x, y, TILE, TILE);
          context.fillStyle = type === "buildingFloor" ? "#a3bbb5" : "#b7b7ad";
          context.fillRect(x, y + TILE - 1, TILE, 1);
          context.fillRect(x + TILE - 1, y, 1, TILE);
          if (activeScene === "welcome" && tileX === 17) {
            context.fillStyle = "#747975";
            context.fillRect(x, y, 2, TILE);
          } else if (activeScene === "welcome" && tileX === 21) {
            context.fillStyle = "#747975";
            context.fillRect(x + TILE - 2, y, 2, TILE);
          }
          if (type === "stone" && (tileX * 7 + tileY * 3) % 11 === 0) {
            context.fillStyle = "#a9aaa2";
            context.fillRect(x + 4, y + 7, 3, 1);
            context.fillRect(x + 7, y + 8, 2, 1);
          }
        }
      }
    }
  };

  const drawPineTree = (tree, canopyLayer) => {
    const swayOffset = canopyLayer ? fx.sway(fxNow, tree.x * 1.7 + tree.y * 0.9) : 0;
    const x = tree.x * TILE - camera.x + swayOffset;
    const y = tree.y * TILE - camera.y;
    if (canopyLayer) {
      context.fillStyle = "#173b30";
      context.fillRect(x - 5, y + 1, 32, 18);
      context.fillRect(x, y - 5, 22, 28);
      context.fillRect(x + 4, y - 8, 14, 4);
      context.fillStyle = "#20533d";
      context.fillRect(x - 2, y - 2, 25, 16);
      context.fillRect(x + 2, y + 11, 18, 8);
      context.fillStyle = "#2f6b49";
      context.fillRect(x + 1, y, 16, 8);
      context.fillRect(x - 2, y + 5, 8, 5);
      context.fillStyle = "#4a8051";
      context.fillRect(x + 4, y + 1, 6, 3);
      context.fillRect(x + 15, y + 7, 4, 3);
      return;
    }

    context.fillStyle = "rgb(24 43 34 / 13%)";
    context.fillRect(x - 11, y + 22, 43, 16);
    context.fillStyle = "rgb(24 43 34 / 22%)";
    context.fillRect(x - 5, y + 24, 33, 12);
    context.fillStyle = "#684a31";
    context.fillRect(x + 9, y + 7, 8, 29);
    context.fillStyle = "#8b6340";
    context.fillRect(x + 10, y + 10, 2, 24);
  };

  const drawPineTreeTrunkFront = (tree) => {
    const x = tree.x * TILE - camera.x;
    const y = tree.y * TILE - camera.y;
    context.fillStyle = "#684a31";
    context.fillRect(x + 9, y + 18, 8, 18);
    context.fillStyle = "#8b6340";
    context.fillRect(x + 10, y + 19, 2, 15);
  };

  const drawHedge = (hedge) => {
    const x = hedge.x * TILE - camera.x;
    const y = hedge.y * TILE - camera.y;
    context.fillStyle = "rgb(30 55 38 / 28%)";
    context.fillRect(x - 1, y + 12, 19, 5);
    context.fillStyle = "#315d3b";
    context.fillRect(x - 1, y + 5, 18, 9);
    const hedgeSway = fx.sway(fxNow, hedge.x * 2.3 + hedge.y, 0.8);
    context.fillStyle = "#4d8050";
    context.fillRect(x + hedgeSway, y + 3, 16, 8);
    context.fillStyle = "#70a35c";
    context.fillRect(x + 2 + hedgeSway, y + 4, 5, 2);
    context.fillRect(x + 10 + hedgeSway, y + 8, 4, 2);
  };

  const drawFlowers = (flowers) => {
    flowers.forEach((flower) => {
      const x = flower.x * TILE - camera.x;
      const y = flower.y * TILE - camera.y;
      context.fillStyle = "#356342";
      context.fillRect(x + 7, y + 8, 2, 5);
      context.fillStyle = flower.color;
      context.fillRect(x + 5, y + 5, 3, 3);
      context.fillRect(x + 8, y + 4, 3, 3);
      context.fillStyle = "#f4d45f";
      context.fillRect(x + 7, y + 6, 2, 2);
    });
  };

  const drawLamp = (lamp) => {
    const x = lamp.x * TILE - camera.x;
    const y = lamp.y * TILE - camera.y;
    context.fillStyle = "#4a5050";
    context.fillRect(x + 7, y + 6, 3, 10);
    context.fillRect(x + 4, y + 14, 9, 2);
    context.fillStyle = "#596360";
    context.fillRect(x + 4, y + 3, 9, 5);
    context.fillStyle = "#f4e3a0";
    context.fillRect(x + 6, y + 4, 5, 3);
  };

  const drawOutdoorBench = (bench) => {
    const x = bench.x * TILE - camera.x;
    const y = bench.y * TILE - camera.y;
    const width = (bench.tileWidth || 2) * TILE;
    if (bench.style === "metal") {
      context.fillStyle = "rgb(32 42 46 / 24%)";
      context.fillRect(x + 2, y + 13, width - 4, 4);
      context.fillStyle = "#68777b";
      context.fillRect(x + 5, y + 8, 3, 8);
      context.fillRect(x + width - 8, y + 8, 3, 8);
      context.fillStyle = "#aeb9ba";
      context.fillRect(x + 1, y + 4, width - 2, 5);
      context.fillStyle = "#e0e5e2";
      context.fillRect(x + 3, y + 4, width - 6, 1);
      context.fillStyle = "#839195";
      context.fillRect(x + 3, y + 9, width - 6, 2);
      return;
    }
    context.fillStyle = "#554632";
    context.fillRect(x + 2, y + 5, 27, 8);
    context.fillStyle = "#a47d4f";
    context.fillRect(x + 1, y + 3, 29, 4);
    context.fillStyle = "#d0ae7d";
    context.fillRect(x + 3, y + 4, 25, 1);
    context.fillStyle = "#3e4543";
    context.fillRect(x + 5, y + 13, 2, 3);
    context.fillRect(x + 24, y + 13, 2, 3);
  };

  const drawCampusPlaza = () => {
    const centerX = (campusWorld.plaza.x + 0.5) * TILE - camera.x;
    const centerY = (campusWorld.plaza.y + 0.5) * TILE - camera.y;
    const radius = campusWorld.plaza.radius;
    context.fillStyle = "#70797b";
    context.beginPath();
    context.arc(centerX, centerY, radius + 5, 0, Math.PI * 2);
    context.fill();
    context.save();
    context.beginPath();
    context.arc(centerX, centerY, radius, 0, Math.PI * 2);
    context.clip();
    context.fillStyle = "#bdc0b9";
    context.fillRect(centerX - radius, centerY - radius, radius * 2, radius * 2);
    for (let row = -radius; row < radius; row += 15) {
      const offset = Math.floor((row + radius) / 15) % 2 ? 8 : 0;
      for (let column = -radius - 8; column < radius; column += 20) {
        const stoneTone = Math.abs(Math.floor((column + radius) / 20) * 3 + Math.floor((row + radius) / 15) * 5) % 4;
        context.fillStyle = ["#c9cbc4", "#b8bdb9", "#d0d0c8", "#c1c4be"][stoneTone];
        context.fillRect(centerX + column + offset, centerY + row, 18, 13);
        context.fillStyle = "#a2a9a7";
        context.fillRect(centerX + column + offset, centerY + row + 13, 18, 1);
      }
    }
    context.strokeStyle = "#929b99";
    context.lineWidth = 2;
    for (const ringRadius of [27, 52, 77]) {
      context.beginPath();
      context.arc(centerX, centerY, ringRadius, 0, Math.PI * 2);
      context.stroke();
    }
    context.strokeStyle = "rgb(112 124 123 / 70%)";
    context.lineWidth = 1;
    for (let spoke = 0; spoke < 12; spoke += 1) {
      const angle = (spoke / 12) * Math.PI * 2;
      context.beginPath();
      context.moveTo(centerX + Math.cos(angle) * 29, centerY + Math.sin(angle) * 29);
      context.lineTo(centerX + Math.cos(angle) * 76, centerY + Math.sin(angle) * 76);
      context.stroke();
    }
    context.restore();
    context.strokeStyle = "#e1e2db";
    context.lineWidth = 2;
    context.beginPath();
    context.arc(centerX, centerY, radius - 1, 0, Math.PI * 2);
    context.stroke();
  };

  const drawPlazaBollard = (bollard) => {
    const x = bollard.x * TILE - camera.x;
    const y = bollard.y * TILE - camera.y;
    context.fillStyle = "rgb(37 45 45 / 24%)";
    context.fillRect(x + 2, y + 12, 13, 3);
    context.fillStyle = "#727c7e";
    context.fillRect(x + 5, y + 7, 7, 7);
    context.fillStyle = "#f0f1eb";
    context.fillRect(x + 4, y + 4, 9, 5);
    context.fillStyle = "#fff";
    context.fillRect(x + 6, y + 5, 4, 2);
  };

  // The logo (ADA letters and lines, without the curved caption) is shrunk in halving steps
  // once and cached, which keeps small sizes sharp instead of aliased.
  const flagLogoCache = new Map();
  const getFlagLogo = (targetWidth) => {
    if (!adaFlagLogo.complete || adaFlagLogo.naturalWidth === 0) {
      return null;
    }
    if (flagLogoCache.has(targetWidth)) {
      return flagLogoCache.get(targetWidth);
    }
    const sourceY = Math.round(adaFlagLogo.naturalHeight * 0.26);
    const sourceHeight = adaFlagLogo.naturalHeight - sourceY;
    let current = document.createElement("canvas");
    current.width = adaFlagLogo.naturalWidth;
    current.height = sourceHeight;
    current.getContext("2d").drawImage(adaFlagLogo, 0, sourceY, current.width, sourceHeight, 0, 0, current.width, sourceHeight);
    const targetHeight = Math.round((targetWidth * sourceHeight) / adaFlagLogo.naturalWidth);
    while (current.width > targetWidth * 2) {
      const next = document.createElement("canvas");
      next.width = Math.ceil(current.width / 2);
      next.height = Math.ceil(current.height / 2);
      const nextContext = next.getContext("2d");
      nextContext.imageSmoothingQuality = "high";
      nextContext.drawImage(current, 0, 0, next.width, next.height);
      current = next;
    }
    const result = document.createElement("canvas");
    result.width = targetWidth;
    result.height = targetHeight;
    const resultContext = result.getContext("2d");
    resultContext.imageSmoothingQuality = "high";
    resultContext.drawImage(current, 0, 0, targetWidth, targetHeight);
    flagLogoCache.set(targetWidth, result);
    return result;
  };

  const drawWavingFlag = (flag, x, y, width, height, now) => {
    const wave = reducedMotion ? 0 : Math.sin(now / 520) * 1.6;
    const outline = () => {
      context.beginPath();
      context.moveTo(x, y);
      context.quadraticCurveTo(x + width * 0.55, y + wave * 0.3, x + width, y + wave);
      context.lineTo(x + width, y + height + wave);
      context.quadraticCurveTo(x + width * 0.55, y + height - wave * 0.35, x, y + height);
      context.closePath();
    };
    context.save();
    outline();
    context.clip();
    if (flag === "azerbaijan") {
      const stripeHeight = height / 3;
      context.fillStyle = "#00a3dd";
      context.fillRect(x, y - 2, width + 2, stripeHeight + 2);
      context.fillStyle = "#ef3340";
      context.fillRect(x, y + stripeHeight, width + 2, stripeHeight + 1);
      context.fillStyle = "#00b45a";
      context.fillRect(x, y + stripeHeight * 2, width + 2, stripeHeight + 2);
      const centerY = y + stripeHeight * 1.5;
      const crescentX = x + width * 0.39;
      context.fillStyle = "#fff";
      context.beginPath();
      context.arc(crescentX, centerY, 5, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "#ef3340";
      context.beginPath();
      context.arc(crescentX + 2.5, centerY - 1, 4, 0, Math.PI * 2);
      context.fill();
      const starX = x + width * 0.62;
      context.beginPath();
      for (let point = 0; point < 16; point += 1) {
        const angle = (point / 16) * Math.PI * 2 - Math.PI / 2;
        const starRadius = point % 2 === 0 ? 4.5 : 2;
        const starY = centerY + Math.sin(angle) * starRadius;
        const starPositionX = starX + Math.cos(angle) * starRadius;
        if (point === 0) {
          context.moveTo(starPositionX, starY);
        } else {
          context.lineTo(starPositionX, starY);
        }
      }
      context.closePath();
      context.fillStyle = "#fff";
      context.fill();
    } else {
      context.fillStyle = "#fff";
      context.fillRect(x, y - 2, width + 2, height + 4);
      context.fillStyle = "#8b1e3f";
      context.fillRect(x, y - 2, width * 0.2, height + 4);
      context.fillStyle = "#28548a";
      context.fillRect(x + width * 0.8, y - 2, width * 0.2 + 2, height + 4);
      const logo = getFlagLogo(Math.round(width * 0.58));
      if (logo) {
        context.save();
        context.imageSmoothingEnabled = true;
        context.imageSmoothingQuality = "high";
        context.drawImage(logo, Math.round(x + width / 2 - logo.width / 2), Math.round(y + (height - logo.height) / 2));
        context.restore();
      }
    }
    if (!reducedMotion) {
      for (let column = 0; column < width; column += 4) {
        const shade = Math.sin(column * 0.16 - now / 380);
        context.fillStyle = shade > 0 ? `rgb(255 255 255 / ${Math.round(shade * 9)}%)` : `rgb(10 20 40 / ${Math.round(-shade * 12)}%)`;
        context.fillRect(x + column, y - 2, 4, height + 4);
      }
    }
    context.restore();
    outline();
    context.strokeStyle = "#34484b";
    context.lineWidth = 1;
    context.stroke();
  };

  const drawFlagpole = (flagpole, now) => {
    const x = flagpole.x * TILE - camera.x + TILE / 2;
    const groundY = (flagpole.y + 1) * TILE - camera.y - 1;
    const topY = groundY - 76;
    context.fillStyle = "rgb(32 43 45 / 25%)";
    context.fillRect(x - 6, groundY - 1, 14, 4);
    context.fillStyle = "#68777b";
    context.fillRect(x - 1, topY, 3, groundY - topY);
    context.fillStyle = "#f1f2ed";
    context.fillRect(x, topY + 2, 1, groundY - topY - 5);
    context.fillStyle = "#d6d9d4";
    context.fillRect(x - 4, groundY - 2, 9, 3);
    drawWavingFlag(flagpole.flag, x + 2, topY + 6, 72, 48, now);
  };

  const drawStoneWindow = (x, y, width, height) => {
    context.fillStyle = "#303d43";
    context.fillRect(x, y, width, height);
    context.fillStyle = "#6b9ba0";
    context.fillRect(x + 3, y + 3, width - 6, height - 6);
    context.fillStyle = "#c5e1dc";
    context.fillRect(x + 5, y + 5, Math.max(3, Math.floor(width / 5)), height - 10);
    context.fillStyle = "#405c61";
    context.fillRect(x + width / 2, y + 2, 2, height - 4);
    context.fillRect(x + 2, y + height - 4, width - 4, 2);
    fx.glassSheen(context, x + 3, y + 3, width - 6, height - 7, x + camera.x, fxNow);
  };

  const drawAcademicBuilding = (building, x, y, width, height) => {
    const roofDepth = 19;
    const facadeTop = y + roofDepth;
    const facadeBottom = y + height - 2;
    const facadeHeight = facadeBottom - facadeTop;
    const floorHeight = facadeHeight / 3;
    context.fillStyle = "rgb(27 37 37 / 25%)";
    context.fillRect(x - 3, facadeBottom - 1, width + 6, 8);
    context.fillStyle = "#d0c9b8";
    context.beginPath();
    context.moveTo(x + 2, facadeTop);
    context.lineTo(x + width - 2, facadeTop);
    context.lineTo(x + width - 9, y + 4);
    context.lineTo(x + 10, y + 1);
    context.closePath();
    context.fill();
    context.fillStyle = "#eee7d6";
    context.fillRect(x + 2, facadeTop, width - 4, facadeHeight);
    context.fillStyle = "#d8d0be";
    context.fillRect(x + 2, facadeTop, 5, facadeHeight);
    for (let floor = 1; floor < 3; floor += 1) {
      const lineY = Math.round(facadeTop + floor * floorHeight);
      context.fillStyle = "#c6bead";
      context.fillRect(x + 3, lineY, width - 6, 2);
      context.fillStyle = "#f6f1e4";
      context.fillRect(x + 3, lineY + 2, width - 6, 2);
    }

    const topStripY = facadeTop + 6;
    context.fillStyle = "#405b5b";
    context.fillRect(x + 11, topStripY, width - 22, 16);
    context.fillStyle = "#9dc9bc";
    context.fillRect(x + 13, topStripY + 2, width - 26, 11);
    for (let divider = x + 13; divider < x + width - 13; divider += 22) {
      context.fillStyle = "#456b68";
      context.fillRect(divider, topStripY + 2, 2, 11);
    }

    for (let floor = 1; floor < 3; floor += 1) {
      const windowY = Math.round(facadeTop + floor * floorHeight + 7);
      for (const tileOffset of [2, 6, 10]) {
        const windowX = x + tileOffset * TILE;
        drawStoneWindow(windowX, windowY, 19, 17);
      }
      const bayX = x + (building.id === "a" ? 7 : 9) * TILE;
      context.fillStyle = "#315c56";
      context.fillRect(bayX - 2, windowY - 2, 25, 22);
      context.fillStyle = "#8bc1b2";
      context.fillRect(bayX + 1, windowY + 1, 19, 16);
      context.fillStyle = "#d4eee2";
      context.fillRect(bayX + 3, windowY + 3, 4, 11);
      context.fillStyle = "#3e675e";
      context.fillRect(bayX + 10, windowY + 1, 2, 16);
      context.fillRect(bayX + 1, windowY + 15, 19, 3);
      context.fillStyle = "#eee7d6";
      context.fillRect(bayX - 4, windowY + 19, 29, 3);
    }

    if (building.id === "a") {
      const pergolaX = x + 2 * TILE;
      const pergolaY = facadeTop - 8;
      context.fillStyle = "#765535";
      context.fillRect(pergolaX, pergolaY, 5 * TILE, 3);
      for (let slat = 0; slat < 6; slat += 1) {
        context.fillRect(pergolaX + 3 + slat * 12, pergolaY - 5, 4, 12);
      }
      context.fillStyle = "#4b3929";
      context.fillRect(pergolaX + 2, pergolaY - 1, 3, 14);
      context.fillRect(pergolaX + 5 * TILE - 5, pergolaY - 1, 3, 14);
    }

    const signY = facadeTop + 25;
    context.fillStyle = "#4b514c";
    context.fillRect(x + width / 2 - 52, signY, 104, 15);
    context.fillStyle = "#f6f1e4";
    context.textAlign = "center";
    context.textBaseline = "middle";
    drawGameText(building.name, x + width / 2, signY + 8);

    const doorX = x + width / 2 - 11;
    const doorY = facadeBottom - 20;
    context.fillStyle = "#394a4c";
    context.fillRect(doorX - 2, doorY - 2, 26, 22);
    context.fillStyle = "#719f97";
    context.fillRect(doorX, doorY, 22, 18);
    context.fillStyle = "#d7e8d9";
    context.fillRect(doorX + 3, doorY + 2, 5, 12);
    context.fillStyle = "#384e4c";
    context.fillRect(doorX + 10, doorY, 2, 18);
    context.fillStyle = "#f4d184";
    context.fillRect(doorX + 18, doorY + 9, 2, 2);
    context.fillStyle = "#b8b49f";
    context.fillRect(x + 4, facadeBottom - 3, width - 8, 3);
  };

  const drawMainBuilding = (building, x, y, width, height) => {
    const roofDepth = 22;
    const facadeTop = y + roofDepth;
    const facadeBottom = y + height - 3;
    const facadeHeight = facadeBottom - facadeTop;
    const floorHeight = facadeHeight / 3;
    context.fillStyle = "rgb(24 37 38 / 30%)";
    context.fillRect(x - 4, facadeBottom - 1, width + 8, 9);
    context.fillStyle = "#647274";
    context.beginPath();
    context.moveTo(x + 8, facadeTop);
    context.lineTo(x + width, facadeTop);
    context.lineTo(x + width - 10, y + 5);
    context.lineTo(x + 19, y);
    context.closePath();
    context.fill();
    context.fillStyle = "#d6d9d6";
    context.fillRect(x + 2, facadeTop, width - 4, facadeHeight);

    const stoneWidth = 4 * TILE;
    context.fillStyle = "#efefeb";
    context.fillRect(x + 3, facadeTop, stoneWidth - 5, facadeHeight);
    for (let row = 0; row < facadeHeight; row += 16) {
      const offset = Math.floor(row / 16) % 2 ? 8 : 0;
      context.fillStyle = "#d8dcd9";
      context.fillRect(x + 3, facadeTop + row, stoneWidth - 5, 1);
      for (let column = offset; column < stoneWidth - 5; column += 16) {
        context.fillRect(x + 3 + column, facadeTop + row, 1, Math.min(16, facadeHeight - row));
      }
    }
    for (let floor = 0; floor < 3; floor += 1) {
      drawStoneWindow(
        x + 13,
        Math.round(facadeTop + floor * floorHeight + 10),
        39,
        Math.max(22, Math.floor(floorHeight - 18))
      );
    }

    const towerX = x + 4 * TILE - 5;
    const towerWidth = 3 * TILE + 10;
    context.fillStyle = "#147c80";
    for (let row = 0; row < facadeHeight; row += 8) {
      const relative = Math.abs((row + 4) / facadeHeight - 0.5) * 2;
      const inset = Math.round(relative * 6);
      context.fillStyle = Math.floor(row / 8) % 2 ? "#258f91" : "#31a2a1";
      context.fillRect(towerX + inset, facadeTop + row, towerWidth - inset * 2, Math.min(8, facadeHeight - row));
      context.fillStyle = "rgb(194 241 229 / 28%)";
      context.fillRect(towerX + inset + 5, facadeTop + row + 1, 3, 2);
      context.fillStyle = "rgb(15 76 80 / 30%)";
      context.fillRect(towerX + inset, facadeTop + row + 7, towerWidth - inset * 2, 1);
    }
    context.fillStyle = "#146a70";
    context.fillRect(towerX, facadeTop, 2, facadeHeight);
    context.fillRect(towerX + towerWidth - 2, facadeTop, 2, facadeHeight);

    const narrowX = x + 7 * TILE + 2;
    context.fillStyle = "#f5f2e9";
    context.fillRect(narrowX, facadeTop, 2 * TILE - 3, facadeHeight);
    for (let floor = 0; floor < 2; floor += 1) {
      const windowY = Math.round(facadeTop + floor * floorHeight + 12);
      const windowX = narrowX + 7;
      context.fillStyle = "#987848";
      context.fillRect(windowX, windowY, 17, 18);
      context.fillStyle = "#bd9b62";
      context.fillRect(windowX + 2, windowY + 2, 13, 14);
      context.fillStyle = "#9bc8c9";
      context.fillRect(windowX + 4, windowY + 4, 9, 10);
      context.fillStyle = "#ead6aa";
      context.fillRect(windowX + 3, windowY + 3, 2, 8);
    }

    const glassX = x + 9 * TILE;
    const glassWidth = width - 9 * TILE;
    context.save();
    context.beginPath();
    context.moveTo(glassX, facadeTop);
    context.lineTo(glassX + glassWidth - 17, facadeTop);
    context.quadraticCurveTo(glassX + glassWidth + 3, facadeTop + facadeHeight * 0.52, glassX + glassWidth - 5, facadeBottom);
    context.lineTo(glassX, facadeBottom);
    context.closePath();
    context.clip();
    context.fillStyle = "#4a858b";
    context.fillRect(glassX, facadeTop, glassWidth, facadeHeight);
    for (let floor = 1; floor < 3; floor += 1) {
      const lineY = Math.round(facadeTop + floor * floorHeight);
      context.fillStyle = "#244b54";
      context.fillRect(glassX, lineY, glassWidth, 3);
      context.fillStyle = "#83b5b4";
      context.fillRect(glassX, lineY + 3, glassWidth, 2);
    }
    for (let column = 0; column <= glassWidth; column += 23) {
      context.fillStyle = "#284f57";
      context.fillRect(glassX + column, facadeTop, 3, facadeHeight);
      context.fillStyle = "rgb(188 226 216 / 54%)";
      context.fillRect(glassX + column + 3, facadeTop + 5, 2, facadeHeight - 10);
    }
    context.fillStyle = "rgb(199 238 228 / 34%)";
    context.fillRect(glassX + 10, facadeTop + 8, 5, facadeHeight - 20);
    context.fillRect(glassX + glassWidth - 35, facadeTop + 10, 4, floorHeight - 18);
    context.restore();

    const doorWidth = 48;
    const doorHeight = 43;
    const doorX = x + 11 * TILE;
    const doorY = facadeBottom - doorHeight;
    context.fillStyle = "#1f464e";
    context.fillRect(doorX - 3, doorY - 3, doorWidth + 6, doorHeight + 3);
    context.fillStyle = "#8fc4c1";
    context.fillRect(doorX, doorY, doorWidth, doorHeight);
    context.fillStyle = "#427b82";
    context.fillRect(doorX + 3, doorY + 3, doorWidth - 6, doorHeight - 3);
    context.fillStyle = "#244c53";
    context.fillRect(doorX + doorWidth / 2 - 1, doorY, 2, doorHeight);
    context.fillStyle = "#c5e8dc";
    context.fillRect(doorX + 6, doorY + 5, 4, doorHeight - 11);
    context.fillRect(doorX + doorWidth - 10, doorY + 5, 4, doorHeight - 11);
    context.fillStyle = "#303f43";
    context.fillRect(doorX - 2, doorY - 15, doorWidth + 4, 12);
    context.fillStyle = "#fff";
    context.textAlign = "center";
    context.textBaseline = "middle";
    drawGameText("BUILDING B", doorX + doorWidth / 2, doorY - 9);
    context.fillStyle = "#d5d9d3";
    context.fillRect(x + 3, facadeBottom - 2, width - 6, 2);
  };

  const drawBuilding = (building) => {
    const x = building.x * TILE - camera.x;
    const y = building.y * TILE - camera.y;
    const width = building.width * TILE;
    const height = building.height * TILE;
    const isWelcome = building.id === "welcome";
    if (isWelcome) {
      context.fillStyle = "rgb(26 39 36 / 28%)";
      context.fillRect(x - 2, y + height - 2, width + 5, 7);
      context.fillStyle = "#2e5656";
      context.fillRect(x, y, width, height);
      context.fillStyle = "#79aaa4";
      context.fillRect(x + 3, y + 3, width - 6, height - 7);
      context.fillStyle = "#9ccbc4";
      for (let windowX = x + 7; windowX < x + width - 10; windowX += 25) {
        context.fillRect(windowX, y + 10, 17, Math.min(37, height - 20));
        context.fillStyle = "#d4ece8";
        context.fillRect(windowX + 2, y + 12, 4, Math.min(23, height - 24));
        context.fillStyle = "#9ccbc4";
        context.fillRect(windowX + 8, y + 10, 1, Math.min(37, height - 20));
        fx.glassSheen(context, windowX, y + 10, 17, Math.min(37, height - 20), windowX + camera.x, fxNow);
        context.fillStyle = "#9ccbc4";
      }
      context.fillStyle = "#167c7d";
      context.fillRect(x + 5, y + 4, 5, height - 8);
      const doorX = x + TILE;
      const doorY = y + 7 * TILE;
      const slide = Math.round(welcomeDoorOpen * 28);
      context.fillStyle = "#244f50";
      context.fillRect(doorX - 2, doorY - 1, 9, 4 * TILE + 2);
      context.fillStyle = "rgb(23 62 65 / 35%)";
      context.fillRect(doorX + 1, doorY + 1, 3, 4 * TILE - 2);
      context.fillStyle = "#9bd5d0";
      context.fillRect(doorX + 1, doorY + 3 - slide, 3, 29);
      context.fillRect(doorX + 1, doorY + 34 + slide, 3, 29);
      context.fillStyle = "#d4eeea";
      context.fillRect(doorX + 1, doorY + 5 - slide, 1, 22);
      context.fillRect(doorX + 1, doorY + 37 + slide, 1, 22);

      context.fillStyle = "#063d3c";
      context.fillRect(x + TILE, y + 5 * TILE, 10 * TILE, 18);
      context.strokeStyle = "#9bd5d0";
      context.lineWidth = 1;
      context.strokeRect(Math.round(x + TILE), Math.round(y + 5 * TILE), 10 * TILE, 18);
      context.fillStyle = "#d8f2ed";
      context.textAlign = "center";
      context.textBaseline = "middle";
      drawGameText("WELCOME CENTER", x + 6 * TILE, y + 5 * TILE + 10);
    } else if (building.id === "b") {
      drawMainBuilding(building, x, y, width, height);
    } else {
      drawAcademicBuilding(building, x, y, width, height);
    }
  };

  const drawTurnstiles = (now) => {
    const opening = gateUnlocked ? Math.min(1, (now - gateOpenedAt) / 550) : 0;
    const eased = 1 - Math.pow(1 - opening, 3);
    const lightFlash = gateUnlocked && now - gateOpenedAt < 1000;
    const lightPulse = (Math.sin((now - gateOpenedAt) * 0.02) + 1) / 2;
    let gateLightColor = "#b64c4c";
    if (gateUnlocked) {
      gateLightColor = "#57d99b";
      if (lightFlash) {
        gateLightColor = lightPulse < 0.4 ? "#2b805f" : "#b9ffd9";
      }
    }
    for (const tileX of welcomeWorld.turnstiles) {
      const x = tileX * TILE - camera.x;
      const y = 8 * TILE - camera.y;
      context.fillStyle = "#4e595e";
      context.fillRect(x + 2, y + 1, 12, 13);
      context.fillStyle = gateLightColor;
      context.fillRect(x + 5, y + 2, 6, 2);
      context.fillStyle = "#c8d1d2";
      context.fillRect(x + 4, y + 5, 8, 6);
      context.fillStyle = "#788588";
      context.fillRect(x + 3, y + 11, 10, 2);
      context.save();
      context.translate(x + 8, y + 7);
      context.rotate((1 - eased) * Math.PI / 2);
      context.fillStyle = "#e5e9e6";
      context.fillRect(-1, -8, 2, 8);
      context.restore();
    }
    context.fillStyle = "#737e7f";
    const fenceXPositions = [16, 22, ...welcomeWorld.turnstiles.slice(0, -1).map((tileX) => tileX + 1)];
    for (const x of fenceXPositions) {
      context.fillRect(x * TILE - camera.x - 1, 8 * TILE - camera.y + 1, 2, 13);
      context.fillStyle = "#c3c9c8";
      context.fillRect(x * TILE - camera.x - 2, 8 * TILE - camera.y + 1, 4, 2);
      context.fillStyle = "#737e7f";
    }
  };

  const drawTurnstileSign = () => {
    const x = 10 * TILE - camera.x;
    const y = 6 * TILE - camera.y;
    context.fillStyle = "#454b49";
    context.fillRect(x + 5, y + 34, 3, 13);
    context.fillRect(x - 1, y + 45, 15, 3);
    context.fillStyle = "#164c49";
    context.fillRect(x - 2, y, 6 * TILE, 36);
    context.fillStyle = "#80b9a9";
    context.fillRect(x - 2, y, 6 * TILE, 2);
    context.strokeStyle = "#a8d7c9";
    context.lineWidth = 1;
    context.strokeRect(Math.round(x - 1), Math.round(y + 1), 6 * TILE - 2, 34);
    context.fillStyle = "#fff";
    context.textAlign = "center";
    context.textBaseline = "top";
    drawGameText("Scan your", x + 3 * TILE - 2, y + 5);
    drawGameText("student", x + 3 * TILE - 2, y + 15);
    drawGameText("card", x + 2 * TILE, y + 25);
    context.fillRect(x + 4 * TILE + 1, y + 28, 8, 1);
    context.fillRect(x + 4 * TILE + 6, y + 25, 1, 7);
    context.fillRect(x + 4 * TILE + 4, y + 26, 2, 2);
    context.fillRect(x + 4 * TILE + 4, y + 30, 2, 2);
  };

  const drawOutdoorScene = (now, canopyLayer = false) => {
    if (canopyLayer) {
      activeWorld.trees.forEach((tree) => drawPineTree(tree, true));
      activeWorld.trees.forEach(drawPineTreeTrunkFront);
      return;
    }
    drawOutdoorTiles();
    fx.drawDetail(context, map, camera, VIEW_WIDTH, VIEW_HEIGHT);
    fx.outdoorShadows(context, activeWorld, camera);
    if (activeScene === "campus") {
      drawCampusPlaza();
    }
    activeWorld.buildings.forEach(drawBuilding);
    activeWorld.trees.forEach((tree) => drawPineTree(tree, false));
    activeWorld.hedges.forEach(drawHedge);
    if (activeScene === "campus") {
      activeWorld.bollards.forEach(drawPlazaBollard);
    }
    activeWorld.lamps.forEach(drawLamp);
    activeWorld.benches.forEach(drawOutdoorBench);
    drawFlowers(activeWorld.flowers);
    if (activeScene === "campus") {
      activeWorld.flagpoles.forEach((flagpole) => drawFlagpole(flagpole, now));
    }
    if (activeScene === "welcome") {
      drawTurnstiles(now);
    }
  };

  const adjustColor = (color, amount) => {
    const match = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(color || "");
    if (!match) {
      return color || "#ffffff";
    }
    const channels = match.slice(1).map((channel) => Number.parseInt(channel, 16));
    const adjusted = channels.map((channel) => Math.round(
      amount > 0 ? channel + (255 - channel) * amount : channel * (1 + amount)
    ));
    return `#${adjusted.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
  };

  // The player sprite and its skins live in js/player-sprite.js.
  const drawKamalSprite = (x, y, character, now) => {
    window.AdaPlayerSprite.draw(context, x, y, character, now, window.AdaTitle.getSkin());
  };

  const drawNpcSprite = (x, y, character, now) => {
    window.AdaNpcSprites.draw(context, x, y, character, now);
  };

  const drawTalkBubble = (screenX, screenY) => {
    const bubbleX = screenX + 1;
    const bubbleY = screenY - 15;
    context.fillStyle = "#18232b";
    context.fillRect(bubbleX, bubbleY, 18, 14);
    context.fillStyle = "#fff";
    context.fillRect(bubbleX + 1, bubbleY + 1, 16, 12);
    context.fillRect(bubbleX + 7, bubbleY + 14, 4, 2);
    context.fillStyle = "#1b2b39";
    context.textAlign = "center";
    context.textBaseline = "middle";
    drawGameText("E", bubbleX + 9, bubbleY + 7);
  };

  const drawCharacter = (character, now, showTalkPrompt = false) => {
    const screenX = Math.round(character.x - camera.x - 8);
    const screenY = Math.round(character.y - camera.y - (character.seated ? 20 : 24));
    if (screenX < -20 || screenX > VIEW_WIDTH + 20 || screenY < -28 || screenY > VIEW_HEIGHT + 28) {
      return;
    }

    context.fillStyle = "rgb(31 39 42 / 12%)";
    context.beginPath();
    context.ellipse(screenX + 8, screenY + 23, 9, 3, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "rgb(31 39 42 / 25%)";
    context.beginPath();
    context.ellipse(screenX + 8, screenY + 23, 6, 2, 0, 0, Math.PI * 2);
    context.fill();

    if (character === player) {
      drawKamalSprite(screenX, screenY, character, now);
    } else {
      drawNpcSprite(screenX, screenY, character, now);
    }

    if (showTalkPrompt) {
      drawTalkBubble(screenX, screenY);
    }
  };

  const getNearbyActivity = () => decorations
    .filter((decoration) => decoration.activity)
    .map((decoration) => ({
      decoration,
      distance: Math.hypot(
        player.x - (decoration.x + (decoration.tileWidth || 1) / 2) * TILE,
        player.y - (decoration.y + (decoration.tileHeight || 1) / 2) * TILE
      )
    }))
    .filter(({ distance }) => distance < TILE * 3.6)
    .sort((first, second) => first.distance - second.distance)[0]?.decoration || null;

  const isNearTurnstile = () => activeScene === "welcome" && welcomeWorld.turnstiles.some((tileX) =>
    Math.hypot(player.x - (tileX + 0.5) * TILE, player.y - 8.5 * TILE) < TILE * 2.5
  );

  const drawCharacters = (now) => {
    const nearbyNpc = activeDialogue ? null : getNearbyNpc();
    [...getNpcs(), player]
      .sort((first, second) => first.y - second.y)
      .forEach((character) => drawCharacter(character, now, character === nearbyNpc));
    if (!nearbyNpc && !activeDialogue) {
      const nearbyActivity = getNearbyActivity();
      if (nearbyActivity) {
        const x = (nearbyActivity.x + (nearbyActivity.tileWidth || 1) / 2) * TILE - camera.x;
        const y = nearbyActivity.y * TILE - camera.y;
        drawTalkBubble(x - 9, y + 1);
      }
    }
  };

  const draw = (now) => {
    context.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    fxNow = now;
    if (isBuildingScene() || activeScene === "welcomeInterior") {
      drawMap();
      fx.drawDetail(context, map, camera, VIEW_WIDTH, VIEW_HEIGHT);
      if (isBuildingScene()) {
        doorways.forEach(drawDoorway);
      }
      drawDecorations(now);
    } else {
      drawOutdoorScene(now);
    }
    if (!window.AdaTitle.isActive()) {
      guide.drawPath(context, camera, player, now);
    }
    drawCharacters(now);
    if (activeScene === "welcome" || activeScene === "campus") {
      drawOutdoorScene(now, true);
      if (activeScene === "welcome") {
        drawTurnstileSign();
      }
    }
    fx.lighting(context, {
      indoor: isBuildingScene() || activeScene === "welcomeInterior",
      camera,
      map,
      world: activeWorld || {},
      now,
      viewWidth: VIEW_WIDTH,
      viewHeight: VIEW_HEIGHT
    });
    const showGuideTalkPrompt = !activeDialogue && !studentCardShown && !sceneTransition &&
      !getNearbyNpc() && !getNearbyActivity() && !isNearTurnstile();
    if (window.AdaTitle.isActive()) {
      context.fillStyle = "rgb(0 0 0 / 50%)";
      context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    } else {
      guide.drawRobot(context, camera, now, showGuideTalkPrompt);
    }
    if (sceneTransition) {
      const progress = sceneTransition.elapsed / sceneTransition.duration;
      const alpha = progress < 0.5 ? progress * 2 : (1 - progress) * 2;
      context.fillStyle = `rgb(0 0 0 / ${Math.max(0, Math.min(1, alpha))})`;
      context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    }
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
      const tile = map[tileY]?.[tileX];
      if (isBuildingScene() || activeScene === "welcomeInterior") {
        return (tile !== "floor" && tile !== "canteen") || solidTiles.has(tileKey(tileX, tileY));
      }
      if (activeScene === "welcome" && !gateUnlocked && tileX >= 16 && tileX <= 22 && tileY === 8) {
        return true;
      }
      return tile === undefined || solidTiles.has(tileKey(tileX, tileY));
    });
  };

  const showMessage = (message, duration = 2600) => {
    gameMessage.textContent = message;
    gameMessage.hidden = false;
    window.clearTimeout(currentMessageTimer);
    currentMessageTimer = window.setTimeout(() => {
      gameMessage.hidden = true;
    }, duration);
  };

  const playDialogueBlip = () => {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
      return;
    }
    if (!dialogueAudio) {
      dialogueAudio = new AudioContextConstructor();
    }
    if (dialogueAudio.state === "suspended") {
      dialogueAudio.resume();
    }
    const oscillator = dialogueAudio.createOscillator();
    const gain = dialogueAudio.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(640, dialogueAudio.currentTime);
    gain.gain.setValueAtTime(0.012, dialogueAudio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, dialogueAudio.currentTime + 0.035);
    oscillator.connect(gain);
    gain.connect(dialogueAudio.destination);
    oscillator.start();
    oscillator.stop(dialogueAudio.currentTime + 0.04);
  };

  const showDialogueLine = () => {
    const line = activeDialogue.lines[activeDialogue.lineIndex];
    activeDialogue.shown = 0;
    dialogueText.textContent = "";
    dialogueTimer = window.setInterval(() => {
      if (!activeDialogue || activeDialogue.shown >= line.length) {
        window.clearInterval(dialogueTimer);
        dialogueTimer = 0;
        return;
      }
      activeDialogue.shown += 1;
      dialogueText.textContent = line.slice(0, activeDialogue.shown);
      if (line[activeDialogue.shown - 1] !== " " && activeDialogue.shown % 2 === 0) {
        playDialogueBlip();
      }
    }, 30);
  };

  const completeFinalExam = () => {
    questComplete = true;
    updateQuestGoal();
    const elapsed = Math.max(0, performance.now() - questStartedAt);
    const totalSeconds = Math.floor(elapsed / 1000);
    const duration = `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, "0")}`;
    window.AdaMiniGames.openEnding({
      duration,
      onReplay: () => window.location.reload()
    });
  };

  const beginDialogue = (npc) => {
    const deltaX = player.x - npc.x;
    const deltaY = player.y - npc.y;
    npc.facing = Math.abs(deltaX) > Math.abs(deltaY)
      ? deltaX < 0 ? "left" : "right"
      : deltaY < 0 ? "up" : "down";
    pressedKeys.clear();
    runHeld = false;
    let lines = npc.dialogueLines?.length ? npc.dialogueLines : ["Hello! Welcome to campus."];
    let onComplete = null;
    if (npc.role === "instructor") {
      if (!teacherQuestStarted) {
        teacherQuestStarted = true;
        questStartedAt = performance.now();
        badgeSlots.hidden = false;
        lines = [
          "Ah, Kamal! You found Building B. I was starting to think you got lost in the canteen.",
          "It's deadline day. I can't approve your portfolio yet.",
          "Earn 3 project badges in this building, then come back for your final exam."
        ];
        updateQuestGoal();
      } else if (earnedBadges.size < 3) {
        lines = [`Badges first, exam later! You have ${earnedBadges.size} / 3.`];
      } else {
        lines = ["Impressive. All three badges! Time for your final exam."];
        onComplete = () => window.AdaMiniGames.openExam(completeFinalExam);
      }
    } else if (npc.role === "aiKid") {
      if (!teacherQuestStarted) {
        onComplete = () => showMessage("Talk to Mr. Shahaliyev to start your project quest.");
      } else if (!earnedBadges.has("ai")) {
        onComplete = () => window.AdaMiniGames.openHourAI((badge) => awardBadge(badge));
      } else {
        lines = ["Thank you, teacher!"];
      }
    }
    activeDialogue = {
      npc,
      lines,
      lineIndex: 0,
      shown: 0,
      onComplete
    };
    dialogueName.textContent = npc.name;
    dialogueBox.hidden = false;
    showDialogueLine();
  };

  const closeDialogue = () => {
    const onComplete = activeDialogue?.onComplete;
    window.clearInterval(dialogueTimer);
    dialogueTimer = 0;
    activeDialogue = null;
    dialogueBox.hidden = true;
    pressedKeys.clear();
    runHeld = false;
    onComplete?.();
  };

  const advanceDialogue = () => {
    if (!activeDialogue) {
      return;
    }
    const line = activeDialogue.lines[activeDialogue.lineIndex];
    if (activeDialogue.shown < line.length) {
      activeDialogue.shown = line.length;
      dialogueText.textContent = line;
      window.clearInterval(dialogueTimer);
      dialogueTimer = 0;
      return;
    }
    activeDialogue.lineIndex += 1;
    if (activeDialogue.lineIndex >= activeDialogue.lines.length) {
      closeDialogue();
      return;
    }
    showDialogueLine();
  };

  const playScanBeep = () => {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
      return;
    }
    const audio = new AudioContextConstructor();
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(880, audio.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(1320, audio.currentTime + 0.09);
    gain.gain.setValueAtTime(0.11, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.14);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start();
    oscillator.stop(audio.currentTime + 0.15);
    oscillator.addEventListener("ended", () => audio.close(), { once: true });
  };

  // Renders the ID photo from the selected skin: head and shoulders, front view, on light grey.
  const portraitSource = document.createElement("canvas");
  portraitSource.width = 16;
  portraitSource.height = 26;
  const portraitSourceContext = portraitSource.getContext("2d");
  const drawStudentCardPortrait = () => {
    const portraitCanvas = document.querySelector("#card-portrait-canvas");
    const portraitContext = portraitCanvas.getContext("2d");
    portraitSourceContext.clearRect(0, 0, 16, 26);
    window.AdaPlayerSprite.draw(
      portraitSourceContext, 0, 0, { facing: "down", moving: false, walkTime: 0 }, 0, window.AdaTitle.getSkin()
    );
    portraitContext.imageSmoothingEnabled = false;
    portraitContext.fillStyle = "#d9dde0";
    portraitContext.fillRect(0, 0, portraitCanvas.width, portraitCanvas.height);
    portraitContext.drawImage(portraitSource, 0, 0, 16, 18, 0, 0, portraitCanvas.width, portraitCanvas.height);
  };

  const showStudentCard = () => {
    drawStudentCardPortrait();
    studentCardShown = true;
    window.clearTimeout(studentCardTimer);
    studentCardModal.classList.remove("is-leaving");
    studentCardModal.hidden = false;
    studentCardTimer = window.setTimeout(hideStudentCard, 3200);
    studentCardClose.focus();
  };

  const hideStudentCard = () => {
    if (!studentCardShown || studentCardModal.classList.contains("is-leaving")) {
      return;
    }
    window.clearTimeout(studentCardTimer);
    studentCardModal.classList.add("is-leaving");
    studentCardTimer = window.setTimeout(() => {
      studentCardShown = false;
      studentCardModal.hidden = true;
      studentCardModal.classList.remove("is-leaving");
      studentCardTimer = 0;
      canvas.focus();
    }, reducedMotion ? 0 : 420);
  };

  const activateWorld = (sceneName, x, y, facing) => {
    activeScene = sceneName;
    if (isBuildingScene()) {
      buildingBVisited = true;
      roomVisitPanel.hidden = false;
      activeWorld = sceneName === "buildingB"
        ? buildingB
        : sceneName === "buildingB2"
          ? floor2
          : canteen;
      map = activeWorld.map;
      solidTiles = activeWorld.solidTiles;
      decorations = activeWorld.decorations;
      rooms = activeWorld.rooms;
      doorways = activeWorld.doorways;
      MAP_WIDTH = activeWorld.width;
      MAP_HEIGHT = activeWorld.height;
      floorIndicator.textContent = activeWorld.floorLabel;
      floorIndicator.hidden = false;
      if (teacherQuestStarted) badgeSlots.hidden = false;
    } else {
      activeWorld = sceneWorlds[sceneName];
      map = activeWorld.map;
      solidTiles = activeWorld.solidTiles;
      decorations = activeWorld.decorations || [];
      rooms = [];
      doorways = [];
      floorIndicator.hidden = true;
      MAP_WIDTH = activeWorld.width;
      MAP_HEIGHT = activeWorld.height;
      if (questComplete || teacherQuestStarted) badgeSlots.hidden = false;
    }
    updateQuestGoal();
    player.x = x;
    player.y = y;
    player.facing = facing;
    player.moving = false;
    player.walkTime = 0;
    pressedKeys.clear();
    runHeld = false;
    camera.x = clamp(player.x - VIEW_WIDTH / 2, 0, MAP_WIDTH * TILE - VIEW_WIDTH);
    camera.y = clamp(player.y - VIEW_HEIGHT / 2, 0, MAP_HEIGHT * TILE - VIEW_HEIGHT);
  };

  const beginTransition = (sceneName, x, y, facing) => {
    if (sceneTransition) {
      return;
    }
    pressedKeys.clear();
    runHeld = false;
    sceneTransition = {
      elapsed: 0,
      duration: reducedMotion ? 0.24 : 0.55,
      switched: false,
      switchScene: () => activateWorld(sceneName, x, y, facing)
    };
  };

  const updateSceneTransition = (deltaTime) => {
    if (!sceneTransition) {
      return;
    }
    sceneTransition.elapsed += deltaTime;
    if (!sceneTransition.switched && sceneTransition.elapsed >= sceneTransition.duration / 2) {
      sceneTransition.switched = true;
      sceneTransition.switchScene();
    }
    if (sceneTransition.elapsed >= sceneTransition.duration) {
      sceneTransition = null;
    }
  };

  const updateWelcomeDoor = (deltaTime) => {
    const nearExteriorDoor = activeScene === "welcome" &&
      player.x >= 25 * TILE && player.x <= 31 * TILE &&
      player.y >= 10 * TILE && player.y <= 16 * TILE;
    const nearInteriorDoor = activeScene === "welcomeInterior" &&
      player.x <= 5 * TILE && player.y >= 6 * TILE && player.y <= 10 * TILE;
    const target = nearExteriorDoor || nearInteriorDoor ? 1 : 0;
    const amount = 1 - Math.exp(-deltaTime * 12);
    welcomeDoorOpen += (target - welcomeDoorOpen) * amount;
    if (Math.abs(target - welcomeDoorOpen) < 0.01) {
      welcomeDoorOpen = target;
    }
  };

  const containsStair = (x, y, stair) =>
    x >= stair.x * TILE &&
    x < (stair.x + stair.tileWidth) * TILE &&
    y >= stair.y * TILE &&
    y < (stair.y + stair.tileHeight) * TILE;
  const enteredStair = (stair, previousX, previousY) =>
    containsStair(player.x, player.y, stair) && !containsStair(previousX, previousY, stair);
  const stairLanding = (stair) => ({
    x: (stair.x + stair.tileWidth / 2) * TILE,
    y: (stair.y + stair.tileHeight / 2) * TILE
  });

  const updateSceneDoors = (previousX, previousY) => {
    if (activeScene === "welcome") {
      if (player.y < 2 * TILE && gateUnlocked) {
        beginTransition("campus", 31 * TILE + 8, 2 * TILE + 8, "down");
      } else if (player.x >= 28 * TILE && player.x <= 30 * TILE && player.y >= 11 * TILE && player.y <= 15 * TILE) {
        beginTransition("welcomeInterior", 2 * TILE + 8, 7 * TILE + 8, "right");
      }
    } else if (activeScene === "campus") {
      if (player.y < 22 * TILE && player.x >= 46 * TILE && player.x <= 52 * TILE) {
        beginTransition("buildingB", 20 * TILE + 8, 26 * TILE + 8, "up");
      } else if (player.y < 2 * TILE) {
        beginTransition("welcome", 19 * TILE + 8, 2 * TILE + 8, "down");
      }
    } else if (activeScene === "welcomeInterior" && player.x < 1.5 * TILE && player.y >= 6 * TILE && player.y <= 10 * TILE) {
      beginTransition("welcome", 26 * TILE + 8, 13 * TILE + 8, "right");
    } else if (isBuildingScene()) {
      if (activeScene === "buildingB" && enteredStair(upperStair, previousX, previousY)) {
        const landing = stairLanding(upperStair);
        beginTransition("buildingB2", landing.x, landing.y, "down");
      } else if (activeScene === "buildingB" && enteredStair(lowerStair, previousX, previousY)) {
        const landing = stairLanding(lowerStair);
        beginTransition("buildingBMinus1", landing.x, landing.y, "up");
      } else if (activeScene === "buildingB2" && enteredStair(upperStair, previousX, previousY)) {
        const landing = stairLanding(upperStair);
        beginTransition("buildingB", landing.x, landing.y, "down");
      } else if (activeScene === "buildingBMinus1" && enteredStair(lowerStair, previousX, previousY)) {
        const landing = stairLanding(lowerStair);
        beginTransition("buildingB", landing.x, landing.y, "up");
      } else if (activeScene === "buildingB" && player.y > (MAP_HEIGHT - 1.5) * TILE && player.x >= 18 * TILE && player.x <= 22 * TILE) {
        beginTransition("campus", 44 * TILE + 8, 23 * TILE + 8, "down");
      }
    }
  };

  const updateRoomChecklist = () => {
    if (!isBuildingScene()) {
      return;
    }
    const tileX = Math.floor(player.x / TILE);
    const tileY = Math.floor(player.y / TILE);
    rooms.forEach((room) => {
      if (tileX < room.x1 || tileX > room.x2 || tileY < room.y1 || tileY > room.y2) {
        return;
      }
      if (!visitedRooms.has(room.id)) {
        visitedRooms.add(room.id);
        const item = roomChecklist.querySelector(`[data-room="${room.id}"]`);
        if (item) {
          item.classList.add("is-visited");
          item.querySelector(".room-check").textContent = "✓";
        }
      }
    });

  };

  const updateNPCs = (deltaTime) => {
    getNpcs().forEach((npc) => {
      if (npc.role === "walker") {
        npc.y += npc.direction * npc.speed * deltaTime;
        npc.walkTime += deltaTime;
        if (npc.y <= npc.minY || npc.y >= npc.maxY) {
          npc.y = clamp(npc.y, npc.minY, npc.maxY);
          npc.direction *= -1;
        }
        npc.facing = npc.direction > 0 ? "down" : "up";
        npc.moving = true;
        return;
      }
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
    if (window.AdaTitle.isActive() || window.AdaSwipe.isOpen() || studentCardShown || sceneTransition || activeDialogue || window.AdaMiniGames.isOpen()) {
      player.moving = false;
      return;
    }
    const previousX = player.x;
    const previousY = player.y;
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
      const step = PLAYER_SPEED * (runHeld ? RUN_MULTIPLIER : 1) * deltaTime;
      const nextX = player.x + moveX * step;
      const nextY = player.y + moveY * step;
      if (!collides(nextX, player.y)) {
        player.x = nextX;
      }
      if (!collides(player.x, nextY)) {
        player.y = nextY;
      } else if (activeScene === "welcome" && !gateUnlocked && moveY < 0 &&
        player.y > 8 * TILE && player.y < 11 * TILE &&
        player.x >= 16 * TILE && player.x <= 23 * TILE) {
        showMessage("Scan your student card first.", 1800);
      }
    }

    updateRoomChecklist();
    updateNPCs(deltaTime);
    updateSceneDoors(previousX, previousY);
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
    if (window.AdaTitle.isActive()) {
      return;
    }
    if (window.AdaMiniGames.isOpen() || window.AdaSwipe.isOpen()) {
      if (event.code.startsWith("Arrow") || event.code === "Space") {
        event.preventDefault();
      }
      return;
    }
    if (event.code === "KeyC" && !event.ctrlKey && !event.metaKey && !event.altKey) {
      if (!studentCardShown && !sceneTransition && !activeDialogue) {
        window.AdaTitle.cycleSkin();
        showMessage(`Skin: ${window.AdaTitle.skinName()}`, 1600);
      }
      return;
    }
    if (event.code === "ShiftLeft" || event.code === "ShiftRight") {
      if (!studentCardShown && !sceneTransition && !activeDialogue) {
        runHeld = true;
      }
      return;
    }
    if (event.code === "KeyG") {
      event.preventDefault();
      guide.showPath(performance.now());
      return;
    }
    const direction = keyDirections[event.code];
    if (direction) {
      event.preventDefault();
      if (!studentCardShown && !sceneTransition && !activeDialogue) {
        pressedKeys.add(direction);
      }
    } else if (["Space", "Enter", "KeyJ", "KeyE"].includes(event.code)) {
      if (event.repeat) {
        return;
      }
      if (event.target instanceof HTMLButtonElement) {
        return;
      }
      event.preventDefault();
      triggerAction();
    } else if (event.code === "Escape" && studentCardShown) {
      hideStudentCard();
    }
  });

  window.addEventListener("keyup", (event) => {
    if (event.code === "ShiftLeft" || event.code === "ShiftRight") {
      runHeld = false;
      return;
    }
    const direction = keyDirections[event.code];
    if (direction) {
      pressedKeys.delete(direction);
    }
  });

  window.addEventListener("blur", () => {
    pressedKeys.clear();
    runHeld = false;
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      pressedKeys.clear();
      runHeld = false;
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

  runButton.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    runButton.setPointerCapture(event.pointerId);
    runHeld = true;
  });
  const releaseRun = () => {
    runHeld = false;
  };
  runButton.addEventListener("pointerup", releaseRun);
  runButton.addEventListener("pointercancel", releaseRun);
  runButton.addEventListener("lostpointercapture", releaseRun);

  const triggerAction = () => {
    if (window.AdaTitle.isActive() || window.AdaSwipe.isOpen() || window.AdaMiniGames.isOpen()) {
      return;
    }
    if (activeDialogue) {
      advanceDialogue();
      return;
    }
    if (studentCardShown || sceneTransition) {
      return;
    }

    const nearest = getNearbyNpc();
    if (nearest) {
      beginDialogue(nearest);
      return;
    }

    const nearbyActivity = getNearbyActivity();
    if (nearbyActivity) {
      const badge = nearbyActivity.activity === "logic" ? "logic" : "robotics";
      if (!teacherQuestStarted) {
        showMessage("Talk to Mr. Shahaliyev to start your project quest.");
      } else if (earnedBadges.has(badge)) {
        showMessage(`You already earned the ${badge === "logic" ? "Logic Gates" : "Robotics"} badge.`);
      } else {
        pressedKeys.clear();
        runHeld = false;
        if (badge === "logic") {
          window.AdaMiniGames.openLogic((earnedBadge) => awardBadge(earnedBadge));
        } else {
          window.AdaMiniGames.openRobotics((earnedBadge) => awardBadge(earnedBadge));
        }
      }
      return;
    }

    if (isNearTurnstile()) {
      if (!gateUnlocked) {
        pressedKeys.clear();
        runHeld = false;
        window.AdaSwipe.open({
          skin: window.AdaTitle.getSkin(),
          onBeep: playScanBeep,
          onSuccess: () => {
            gateUnlocked = true;
            gateOpenedAt = performance.now();
            for (let x = 16; x <= 22; x += 1) {
              welcomeWorld.solidTiles.delete(tileKey(x, 8));
            }
            updateQuestGoal();
            showStudentCard();
          }
        });
      } else {
        showMessage("Your student card is already accepted. Go on through!");
      }
      return;
    }

    if (guide.isNearRobot(player)) {
      showMessage(guide.getHint(), 3000);
    }
  };

  actionButton.addEventListener("click", triggerAction);
  guideButton.addEventListener("click", () => {
    if (!window.AdaTitle.isActive()) {
      guide.showPath(performance.now());
    }
  });
  studentCardClose.addEventListener("click", hideStudentCard);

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

  window.AdaTitle.init({
    onStart: () => {
      pressedKeys.clear();
      runHeld = false;
      player.facing = "up";
      canvas.focus();
    },
    onSkip: () => skipButton.click()
  });
  player.facing = "down";

  let previousTime = 0;
  const renderFrame = (time) => {
    const deltaTime = previousTime ? Math.min((time - previousTime) / 1000, 0.1) : 0;
    previousTime = time;

    if (!gameSection.hidden) {
      const titleActive = window.AdaTitle.isActive();
      window.AdaTitle.update(time);
      updateSceneTransition(deltaTime);
      updatePlayer(deltaTime);
      updateWelcomeDoor(deltaTime);
      const follow = reducedMotion ? 1 : 1 - Math.exp(-deltaTime * 10);
      const cameraLead = titleActive ? 0 : activeScene === "campus"
        ? TILE * 4
        : activeScene === "welcome"
          ? (player.y > TILE * 20 ? -TILE * 2 : TILE * 5)
          : 0;
      const targetX = clamp(player.x - VIEW_WIDTH / 2 + cameraLead, 0, MAP_WIDTH * TILE - VIEW_WIDTH);
      const targetY = clamp(player.y - VIEW_HEIGHT / 2, 0, MAP_HEIGHT * TILE - VIEW_HEIGHT);
      camera.x = Math.round(camera.x + (targetX - camera.x) * follow);
      camera.y = Math.round(camera.y + (targetY - camera.y) * follow);
      if (!titleActive) {
        guide.update({
          scene: activeScene,
          world: activeWorld,
          worlds: guideWorlds,
          links: guideLinks(),
          player,
          objectives: guideObjectives(),
          deltaTime
        });
      }
      draw(time);
    }

    window.requestAnimationFrame(renderFrame);
  };

  // Draw only to the 320x192 logical canvas; image rendering stays nearest-neighbor.
  context.imageSmoothingEnabled = false;
  window.requestAnimationFrame(renderFrame);
})();
