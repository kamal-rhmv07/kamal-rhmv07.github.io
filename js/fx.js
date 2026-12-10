// Visual polish for "A Day at ADA": baked tile detail, soft shadows, lighting and ambient life.
// Static decoration is pre-rendered once per map; per-frame work is kept to a few cheap draws.
(() => {
  const TILE = 16;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const hash = (x, y, seed = 0) => {
    let h = (x * 374761393 + y * 668265263 + seed * 982451653) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const isWall = (tile) => tile === "wall" || tile === "window" || tile === "glass";
  const isIndoorFloor = (tile) => tile === "floor" || tile === "canteen";

  // ---------- Baked tile detail ----------
  const detailCache = new WeakMap();

  const bakeDetail = (map) => {
    const rows = map.length;
    const columns = map[0].length;
    const surface = document.createElement("canvas");
    surface.width = columns * TILE;
    surface.height = rows * TILE;
    const g = surface.getContext("2d");

    for (let ty = 0; ty < rows; ty += 1) {
      for (let tx = 0; tx < columns; tx += 1) {
        const tile = map[ty][tx];
        const ox = tx * TILE;
        const oy = ty * TILE;
        const r = (seed) => hash(tx, ty, seed);
        const rect = (color, x, y, w, h) => {
          const width = Math.min(w, TILE - x);
          const height = Math.min(h, TILE - y);
          if (width > 0 && height > 0) {
            g.fillStyle = color;
            g.fillRect(ox + x, oy + y, width, height);
          }
        };
        const patch = (dark, light) => {
          const x = Math.floor(r(1) * 8);
          const y = Math.floor(r(2) * 8);
          const w = 5 + Math.floor(r(3) * 8);
          const h = 4 + Math.floor(r(4) * 8);
          rect(r(5) < 0.55 ? dark : light, x, y, w, h);
        };
        const crack = (color) => {
          let x = Math.floor(r(6) * 6);
          let y = Math.floor(r(7) * 6);
          for (let step = 0; step < 7; step += 1) {
            rect(color, x, y, 2, 1);
            x += 2;
            y += step % 2 === 0 ? 1 : 0;
          }
          if (r(8) < 0.5) {
            rect(color, x - 5, y + 1, 1, 3);
          }
        };

        if (tile === "grass") {
          patch("rgba(28 74 44 / 11%)", "rgba(200 236 130 / 9%)");
          if (r(9) < 0.4) {
            const x = 2 + Math.floor(r(10) * 11);
            const y = 5 + Math.floor(r(11) * 8);
            rect("#3f7a4d", x, y, 1, 3);
            rect("#8cc069", x + 1, y + 1, 1, 2);
            rect("#3f7a4d", x - 1, y + 1, 1, 2);
          }
          if (r(12) < 0.075) {
            const petals = ["#fff2ee", "#ffc9d6", "#ffe27a", "#cdbcff"][Math.floor(r(13) * 4)];
            const x = 3 + Math.floor(r(14) * 9);
            const y = 3 + Math.floor(r(15) * 9);
            rect("#3f7a4d", x, y + 2, 1, 2);
            rect(petals, x - 1, y, 1, 1);
            rect(petals, x + 1, y, 1, 1);
            rect(petals, x, y - 1, 1, 1);
            rect(petals, x, y + 1, 1, 1);
            rect("#f6c943", x, y, 1, 1);
          } else if (r(16) < 0.06) {
            const leaf = ["#c9803a", "#b5612f", "#d9a441"][Math.floor(r(17) * 3)];
            const x = 2 + Math.floor(r(18) * 11);
            const y = 2 + Math.floor(r(19) * 11);
            rect(leaf, x, y, 2, 1);
            rect("rgba(60 40 20 / 45%)", x + 1, y + 1, 1, 1);
          }
        } else if (tile === "road") {
          patch("rgba(30 34 40 / 10%)", "rgba(220 225 230 / 7%)");
          if (r(20) < 0.12) {
            crack("rgba(35 40 45 / 55%)");
          }
          if (r(21) < 0.06) {
            rect("rgba(25 28 36 / 14%)", 3 + Math.floor(r(22) * 6), 4 + Math.floor(r(23) * 6), 7, 4);
          }
          if (r(24) < 0.2) {
            rect("rgba(210 214 218 / 35%)", Math.floor(r(25) * 14), Math.floor(r(26) * 14), 1, 1);
          }
        } else if (isIndoorFloor(tile)) {
          const shiny = tile === "canteen";
          patch("rgba(70 60 45 / 5%)", "rgba(255 255 255 / 8%)");
          if (r(27) < (shiny ? 0.24 : 0.16)) {
            const x = 2 + Math.floor(r(28) * 6);
            const y = 3 + Math.floor(r(29) * 5);
            for (let i = 0; i < (shiny ? 7 : 5); i += 1) {
              rect(`rgba(255 255 255 / ${shiny ? 40 : 28}%)`, x + i, y + 6 - i, 1, 1);
            }
          }
          if (!shiny && r(30) < 0.045) {
            crack("rgba(120 105 90 / 45%)");
          }
          if (r(31) < 0.06) {
            rect("rgba(90 80 70 / 12%)", 3 + Math.floor(r(32) * 6), 9 + Math.floor(r(33) * 4), 5, 1);
          }
        } else if (tile !== "wall" && tile !== "window" && tile !== "glass") {
          // stone, border and building-floor paving
          const paved = tile === "buildingFloor";
          patch(paved ? "rgba(40 70 70 / 7%)" : "rgba(70 60 40 / 7%)", "rgba(255 255 255 / 9%)");
          if (r(34) < 0.1) {
            crack(paved ? "rgba(70 100 100 / 45%)" : "rgba(110 105 92 / 50%)");
          }
          if (r(35) < 0.05) {
            const leaf = ["#c9803a", "#b5612f", "#d9a441"][Math.floor(r(36) * 3)];
            rect(leaf, 3 + Math.floor(r(37) * 10), 3 + Math.floor(r(38) * 10), 2, 1);
          }
          if (tile === "stone" && r(39) < 0.04) {
            rect("rgba(88 130 70 / 55%)", 11, 12, 2, 1);
            rect("rgba(88 130 70 / 35%)", 10, 13, 3, 1);
          }
        }

        // Ambient occlusion where walls meet the floor.
        if (isIndoorFloor(tile)) {
          const ao = (x0, y0, x1, y1, depth) => {
            const gradient = g.createLinearGradient(ox + x0, oy + y0, ox + x1, oy + y1);
            gradient.addColorStop(0, `rgba(34 42 62 / ${depth}%)`);
            gradient.addColorStop(1, "rgba(34 42 62 / 0%)");
            g.fillStyle = gradient;
            g.fillRect(ox, oy, TILE, TILE);
          };
          if (ty > 0 && isWall(map[ty - 1][tx])) {
            ao(0, 0, 0, 8, 38);
          }
          if (tx > 0 && isWall(map[ty][tx - 1])) {
            ao(0, 0, 5, 0, 22);
          }
          if (tx < columns - 1 && isWall(map[ty][tx + 1])) {
            ao(TILE, 0, TILE - 5, 0, 22);
          }
          if (ty < rows - 1 && isWall(map[ty + 1][tx])) {
            ao(0, TILE, 0, TILE - 4, 16);
          }
        }
      }
    }
    return surface;
  };

  const drawDetail = (ctx, map, camera, viewWidth, viewHeight) => {
    let surface = detailCache.get(map);
    if (!surface) {
      surface = bakeDetail(map);
      detailCache.set(map, surface);
    }
    const sx = Math.max(0, Math.floor(camera.x));
    const sy = Math.max(0, Math.floor(camera.y));
    const sw = Math.min(surface.width - sx, viewWidth + 2);
    const sh = Math.min(surface.height - sy, viewHeight + 2);
    if (sw > 0 && sh > 0) {
      ctx.drawImage(surface, sx, sy, sw, sh, sx - camera.x, sy - camera.y, sw, sh);
    }
  };

  // ---------- Shadows ----------
  const SHADOW_TYPES = new Set([
    "desk", "computer", "workbench", "logicWorkbench", "robotTable", "teacherDesk", "lectern", "reception",
    "bench", "plant", "welcomeInteriorSofa", "welcomeInteriorTable", "welcomeInteriorChair",
    "welcomeInteriorDesk", "welcomeInteriorCooler", "canteenSofa", "canteenTable", "canteenChair",
    "canteenCounter", "canteenVending", "canteenTrayStack", "canteenPillar", "canteenRegister"
  ]);

  const softRect = (ctx, x, y, w, h) => {
    ctx.fillStyle = "rgb(24 28 44 / 7%)";
    ctx.fillRect(x - 1, y + 1, w + 4, h + 3);
    ctx.fillStyle = "rgb(24 28 44 / 8%)";
    ctx.fillRect(x, y + 2, w + 3, h + 2);
    ctx.fillStyle = "rgb(24 28 44 / 11%)";
    ctx.fillRect(x + 1, y + 3, w + 1, h);
  };

  const softEllipse = (ctx, cx, cy, rx, ry) => {
    ctx.fillStyle = "rgb(24 28 44 / 10%)";
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx + 2, ry + 1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgb(24 28 44 / 16%)";
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  const castShadow = (ctx, x, y, length, drop) => {
    ctx.fillStyle = "rgb(24 34 40 / 15%)";
    ctx.beginPath();
    ctx.moveTo(x - 1, y);
    ctx.lineTo(x + 2, y);
    ctx.lineTo(x + length + 3, y + drop);
    ctx.lineTo(x + length, y + drop);
    ctx.closePath();
    ctx.fill();
  };

  const decorationShadow = (ctx, item, camera) => {
    if (!SHADOW_TYPES.has(item.type)) {
      return;
    }
    const w = (item.tileWidth || 1) * TILE;
    const h = (item.tileHeight || 1) * TILE;
    const x = item.x * TILE - camera.x;
    const y = item.y * TILE - camera.y;
    if (item.type === "plant" || item.type === "canteenPillar") {
      softEllipse(ctx, x + w / 2 + 1, y + h - 2, w / 2 - 1, 3);
    } else {
      softRect(ctx, x, y, w, h);
    }
  };

  const outdoorShadows = (ctx, world, camera) => {
    (world.buildings || []).forEach((building) => {
      const x = building.x * TILE - camera.x;
      const bottom = (building.y + building.height) * TILE - camera.y;
      const width = building.width * TILE;
      ctx.fillStyle = "rgb(20 30 34 / 10%)";
      ctx.fillRect(x - 2, bottom - 1, width + 8, 11);
      ctx.fillStyle = "rgb(20 30 34 / 12%)";
      ctx.fillRect(x, bottom - 1, width + 6, 7);
      ctx.fillRect(x + width - 1, bottom - 60, 5, 60);
    });
    (world.lamps || []).forEach((lamp) => {
      const x = lamp.x * TILE - camera.x;
      const y = lamp.y * TILE - camera.y;
      softEllipse(ctx, x + 9, y + 15, 5, 2);
      castShadow(ctx, x + 8, y + 15, 18, 5);
    });
    (world.benches || []).forEach((bench) => {
      const x = bench.x * TILE - camera.x;
      const y = bench.y * TILE - camera.y;
      softRect(ctx, x + 1, y + 9, (bench.tileWidth || 2) * TILE - 2, 6);
    });
    (world.flagpoles || []).forEach((pole) => {
      const x = pole.x * TILE - camera.x + TILE / 2;
      const groundY = (pole.y + 1) * TILE - camera.y - 1;
      castShadow(ctx, x, groundY, 46, 15);
    });
    (world.hedges || []).forEach((hedge) => {
      softRect(ctx, hedge.x * TILE - camera.x - 1, hedge.y * TILE - camera.y + 11, 18, 4);
    });
  };

  // ---------- Glass reflections ----------
  const glassSheen = (ctx, x, y, w, h, worldX, now) => {
    const t = reducedMotion ? 0 : now * 0.02;
    for (let row = 0; row < h; row += 2) {
      const raw = (t - worldX - row * 0.7) % 150;
      const start = raw < 0 ? raw + 150 : raw;
      if (start >= w) {
        continue;
      }
      const from = Math.max(0, start);
      const to = Math.min(w, start + 13);
      if (to > from) {
        ctx.fillStyle = "rgb(255 255 255 / 13%)";
        ctx.fillRect(x + from, y + row, to - from, 2);
        const innerFrom = Math.max(0, start + 4);
        const innerTo = Math.min(w, start + 9);
        if (innerTo > innerFrom) {
          ctx.fillStyle = "rgb(255 255 255 / 14%)";
          ctx.fillRect(x + innerFrom, y + row, innerTo - innerFrom, 2);
        }
      }
    }
  };

  // ---------- Ambient life ----------
  const sway = (now, seed, amount = 1.2) =>
    reducedMotion ? 0 : Math.round(Math.sin(now / 1300 + seed) * amount);

  const life = (ctx, decorations, camera, now, viewWidth, viewHeight) => {
    for (const item of decorations) {
      const w = (item.tileWidth || 1) * TILE;
      const h = (item.tileHeight || 1) * TILE;
      const x = item.x * TILE - camera.x;
      const y = item.y * TILE - camera.y;
      if (x + w < -8 || x > viewWidth + 8 || y + h < -16 || y > viewHeight + 8) {
        continue;
      }

      if (item.type === "computer") {
        const seed = item.x * 7 + item.y * 13;
        const slot = Math.floor(now / (900 + (seed % 5) * 260));
        const state = Math.floor(hash(slot, seed, 3) * 4);
        const colors = ["#a7d8ee", "#7fc9a8", "#274454", "#a7d8ee"];
        ctx.fillStyle = colors[reducedMotion ? 0 : state];
        ctx.fillRect(x + 6, y - 1, 8, 6);
        if (state !== 2) {
          ctx.fillStyle = state === 1 ? "#d9fbe8" : "#e8f7fc";
          ctx.fillRect(x + 7, y, 4, 1);
          ctx.fillRect(x + 7, y + 2, 6, 1);
          ctx.fillStyle = "#5f8fa6";
          ctx.fillRect(x + 7, y + 4, 3, 1);
        } else if (Math.floor(now / 450) % 2 === 0) {
          ctx.fillStyle = "#c8f1ff";
          ctx.fillRect(x + 7, y, 2, 1);
        }
        ctx.fillStyle = "rgb(150 220 255 / 10%)";
        ctx.fillRect(x + 4, y + 7, 12, 4);
      } else if (item.type === "logicWorkbench" && !reducedMotion) {
        for (let index = 0; index < 5; index += 1) {
          const cycle = (now / 1100 + index * 0.37) % 1;
          const slot = Math.floor(now / 1100 + index * 0.37);
          const px = x + 5 + Math.floor(hash(slot, index, 11) * 27);
          const py = y + Math.floor(hash(slot, index, 12) * 10) - 1;
          const strength = Math.sin(cycle * Math.PI);
          if (strength < 0.15) {
            continue;
          }
          ctx.fillStyle = `rgb(255 244 190 / ${Math.round(strength * 90)}%)`;
          ctx.fillRect(px, py - 1, 1, 3);
          ctx.fillRect(px - 1, py, 3, 1);
          ctx.fillStyle = "#fffdf0";
          ctx.fillRect(px, py, 1, 1);
        }
      } else if (item.type === "canteenCounter" && !reducedMotion) {
        const sectionHeight = (h - 8) / 7;
        [0, 2, 3].forEach((section, sectionIndex) => {
          const baseY = y + 4 + section * sectionHeight + 26;
          const baseX = x + w / 2 - 8 + sectionIndex * 6;
          if (baseY < -20 || baseY > viewHeight + 20) {
            return;
          }
          for (let wisp = 0; wisp < 3; wisp += 1) {
            const t = (now / 1500 + wisp / 3 + section * 0.21) % 1;
            const wx = baseX + wisp * 9 + Math.round(Math.sin(t * 7 + wisp + section) * 2);
            const wy = baseY - Math.round(t * 16);
            ctx.fillStyle = `rgb(255 255 255 / ${Math.round(46 * Math.sin(t * Math.PI))}%)`;
            ctx.fillRect(wx, wy, 2, 2);
            ctx.fillRect(wx + 1, wy - 1, 1, 1);
          }
        });
      }
    }
  };

  // ---------- Birds ----------
  const birds = [];
  let nextBirdAt = 0;
  let lastBirdTick = 0;

  const drawBirds = (ctx, now, viewWidth) => {
    if (reducedMotion) {
      return;
    }
    const dt = Math.min(0.05, Math.max(0, (now - lastBirdTick) / 1000));
    lastBirdTick = now;
    if (!nextBirdAt) {
      nextBirdAt = now + 3500;
    }
    if (now >= nextBirdAt && birds.length === 0) {
      const direction = Math.random() < 0.5 ? 1 : -1;
      const count = 1 + Math.floor(Math.random() * 3);
      const baseY = 22 + Math.random() * 90;
      for (let index = 0; index < count; index += 1) {
        birds.push({
          x: direction > 0 ? -10 - index * 15 : viewWidth + 10 + index * 15,
          y: baseY + index * 8 + Math.random() * 5,
          vx: direction * (32 + Math.random() * 10),
          phase: Math.random() * 6
        });
      }
      nextBirdAt = now + 11000 + Math.random() * 9000;
    }
    for (let index = birds.length - 1; index >= 0; index -= 1) {
      const bird = birds[index];
      bird.x += bird.vx * dt;
      if (bird.x < -40 || bird.x > viewWidth + 40) {
        birds.splice(index, 1);
        continue;
      }
      const x = Math.round(bird.x);
      const y = Math.round(bird.y + Math.sin(now / 500 + bird.phase) * 1.5);
      const up = Math.sin(now / 95 + bird.phase) > 0;
      ctx.fillStyle = "rgb(20 30 36 / 12%)";
      ctx.fillRect(x - 1, y + 44, 4, 1);
      ctx.fillStyle = "#26323d";
      ctx.fillRect(x, y, 2, 1);
      ctx.fillRect(x + (bird.vx > 0 ? 2 : -1), y, 1, 1);
      const wingY = up ? y - 1 : y + 1;
      ctx.fillRect(x - 2, wingY, 2, 1);
      ctx.fillRect(x + 2, wingY, 2, 1);
      ctx.fillRect(x - 1, up ? y : y, 1, 1);
    }
  };

  // ---------- Lighting ----------
  const makeGlow = (size, inner, outer) => {
    const glow = document.createElement("canvas");
    glow.width = size;
    glow.height = size;
    const g = glow.getContext("2d");
    const gradient = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, inner);
    gradient.addColorStop(0.55, outer);
    gradient.addColorStop(1, "rgb(0 0 0 / 0%)");
    g.fillStyle = gradient;
    g.fillRect(0, 0, size, size);
    return glow;
  };
  const warmGlow = makeGlow(64, "rgb(255 226 150 / 55%)", "rgb(255 200 110 / 18%)");
  const coolGlow = makeGlow(64, "rgb(225 240 255 / 42%)", "rgb(190 220 255 / 13%)");

  let vignette = null;
  const getVignette = (width, height) => {
    if (!vignette || vignette.width !== width || vignette.height !== height) {
      vignette = document.createElement("canvas");
      vignette.width = width;
      vignette.height = height;
      const g = vignette.getContext("2d");
      const gradient = g.createRadialGradient(width / 2, height / 2, height * 0.42, width / 2, height / 2, width * 0.62);
      gradient.addColorStop(0, "rgb(12 16 30 / 0%)");
      gradient.addColorStop(1, "rgb(12 16 30 / 30%)");
      g.fillStyle = gradient;
      g.fillRect(0, 0, width, height);
    }
    return vignette;
  };

  const lighting = (ctx, options) => {
    const { indoor, camera, map, world, now, viewWidth, viewHeight } = options;

    if (!indoor) {
      drawBirds(ctx, now, viewWidth);
    }

    ctx.save();
    ctx.globalCompositeOperation = "soft-light";
    ctx.fillStyle = indoor ? "rgb(160 205 255 / 26%)" : "rgb(255 188 100 / 34%)";
    ctx.fillRect(0, 0, viewWidth, viewHeight);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = indoor ? "rgb(232 244 255 / 4%)" : "rgb(255 214 150 / 5%)";
    ctx.fillRect(0, 0, viewWidth, viewHeight);

    ctx.globalCompositeOperation = "lighter";
    if (indoor) {
      // Ceiling-lamp pools on a loose grid, only where there is open floor.
      const firstColumn = Math.floor((camera.x - 80) / (TILE * 10));
      const lastColumn = Math.ceil((camera.x + viewWidth + 80) / (TILE * 10));
      const firstRow = Math.floor((camera.y - 80) / (TILE * 8));
      const lastRow = Math.ceil((camera.y + viewHeight + 80) / (TILE * 8));
      ctx.globalAlpha = 0.24;
      for (let row = firstRow; row <= lastRow; row += 1) {
        for (let column = firstColumn; column <= lastColumn; column += 1) {
          const tileX = column * 10 + 5;
          const tileY = row * 8 + 4;
          const tile = map[tileY]?.[tileX];
          if (isIndoorFloor(tile)) {
            ctx.drawImage(coolGlow, tileX * TILE + 8 - camera.x - 46, tileY * TILE + 8 - camera.y - 34, 92, 68);
          }
        }
      }
    } else {
      (world.lamps || []).forEach((lamp) => {
        const flicker = reducedMotion ? 0 : Math.sin(now / 700 + lamp.x) * 0.04;
        ctx.globalAlpha = 0.6 + flicker;
        ctx.drawImage(warmGlow, lamp.x * TILE + 9 - camera.x - 40, lamp.y * TILE + 12 - camera.y - 26, 80, 52);
      });
    }
    ctx.restore();

    ctx.drawImage(getVignette(viewWidth, viewHeight), 0, 0);
  };

  window.AdaFx = {
    drawDetail,
    decorationShadow,
    outdoorShadows,
    glassSheen,
    sway,
    life,
    lighting
  };
})();
