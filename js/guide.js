(() => {
  const directions = [
    { x: 0, y: -1 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: -1, y: 0 }
  ];
  const keyFor = (x, y) => `${x},${y}`;
  const distanceBetween = (first, second) => Math.hypot(first.x - second.x, first.y - second.y);

  const isWalkable = (world, x, y) => {
    if (x < 0 || y < 0 || x >= world.width || y >= world.height) {
      return false;
    }
    const tile = world.map[y]?.[x];
    return tile !== undefined &&
      tile !== "wall" &&
      tile !== "glass" &&
      tile !== "window" &&
      !world.solidTiles?.has(keyFor(x, y));
  };

  const findPath = (world, start, goals) => {
    const startCell = { x: Math.floor(start.x), y: Math.floor(start.y) };
    const goalMap = new Map();
    goals.forEach((goal) => {
      const cell = { x: Math.floor(goal.x), y: Math.floor(goal.y) };
      if (isWalkable(world, cell.x, cell.y) || (cell.x === startCell.x && cell.y === startCell.y)) {
        goalMap.set(keyFor(cell.x, cell.y), cell);
      }
    });
    const startKey = keyFor(startCell.x, startCell.y);
    if (goalMap.has(startKey)) {
      return { cells: [startCell], distance: 0, goal: startCell };
    }
    if (goalMap.size === 0) {
      return null;
    }

    const queue = [startCell];
    const parents = new Map([[startKey, null]]);
    let found = null;
    for (let cursor = 0; cursor < queue.length && !found; cursor += 1) {
      const current = queue[cursor];
      for (const direction of directions) {
        const next = { x: current.x + direction.x, y: current.y + direction.y };
        const nextKey = keyFor(next.x, next.y);
        if (parents.has(nextKey) || !isWalkable(world, next.x, next.y)) {
          continue;
        }
        parents.set(nextKey, keyFor(current.x, current.y));
        if (goalMap.has(nextKey)) {
          found = nextKey;
          break;
        }
        queue.push(next);
      }
    }
    if (!found) {
      return null;
    }

    const cells = [];
    for (let key = found; key; key = parents.get(key)) {
      const [x, y] = key.split(",").map(Number);
      cells.push({ x, y });
    }
    cells.reverse();
    return { cells, distance: cells.length - 1, goal: cells[cells.length - 1] };
  };

  const findSceneRoute = (from, to, links) => {
    if (from === to) {
      return [];
    }
    const queue = [from];
    const previous = new Map([[from, null]]);
    const previousLink = new Map();
    for (let cursor = 0; cursor < queue.length; cursor += 1) {
      const scene = queue[cursor];
      for (const link of links) {
        if (link.from !== scene || previous.has(link.to)) {
          continue;
        }
        previous.set(link.to, scene);
        previousLink.set(link.to, link);
        if (link.to === to) {
          const route = [];
          for (let current = to; current !== from; current = previous.get(current)) {
            route.push(previousLink.get(current));
          }
          return route.reverse();
        }
        queue.push(link.to);
      }
    }
    return null;
  };

  const create = ({ tileSize }) => {
    let scene = null;
    let trail = [];
    let robot = { x: 0, y: 0 };
    let plan = null;
    let planKey = "";
    let arrowAngle = -Math.PI / 2;
    let arrowReady = false;
    let pathVisibleUntil = 0;

    const robotSpawn = (world, player) => {
      const facing = {
        up: { x: 0, y: -1 },
        down: { x: 0, y: 1 },
        left: { x: -1, y: 0 },
        right: { x: 1, y: 0 }
      }[player.facing] || { x: 0, y: -1 };
      const candidates = [
        { x: player.x - facing.x * tileSize * 1.5, y: player.y - facing.y * tileSize * 1.5 },
        { x: player.x + facing.y * tileSize * 1.5, y: player.y - facing.x * tileSize * 1.5 },
        { x: player.x - facing.y * tileSize * 1.5, y: player.y + facing.x * tileSize * 1.5 },
        { x: player.x - facing.x * tileSize, y: player.y - facing.y * tileSize }
      ];
      return candidates.find((candidate) =>
        isWalkable(world, Math.floor(candidate.x / tileSize), Math.floor(candidate.y / tileSize))
      ) || candidates[0];
    };

    const resetTrail = (nextScene, world, player) => {
      scene = nextScene;
      robot = robotSpawn(world, player);
      trail = [{ x: player.x, y: player.y }, { ...robot }];
    };

    const sampleTrail = (distance) => {
      let remaining = distance;
      for (let index = 0; index < trail.length - 1; index += 1) {
        const newer = trail[index];
        const older = trail[index + 1];
        const segmentLength = distanceBetween(newer, older);
        if (segmentLength >= remaining) {
          const progress = segmentLength === 0 ? 0 : remaining / segmentLength;
          return {
            x: newer.x + (older.x - newer.x) * progress,
            y: newer.y + (older.y - newer.y) * progress
          };
        }
        remaining -= segmentLength;
      }
      return trail[trail.length - 1] || robot;
    };

    const updateTrail = (nextScene, world, player) => {
      const latest = trail[0];
      if (!latest || nextScene !== scene || distanceBetween(latest, player) > tileSize * 8) {
        resetTrail(nextScene, world, player);
        return;
      }

      if (distanceBetween(latest, player) > 1) {
        trail.unshift({ x: player.x, y: player.y });
      }
      let length = 0;
      for (let index = 0; index < trail.length - 1; index += 1) {
        length += distanceBetween(trail[index], trail[index + 1]);
        if (length > tileSize * 8) {
          trail.length = index + 2;
          break;
        }
      }

      const target = sampleTrail(tileSize * 1.5);
      if (distanceBetween(robot, player) > tileSize * 6) {
        resetTrail(nextScene, world, player);
        return;
      }
      robot = target;
    };

    const routeCost = (currentScene, world, player, objective, worlds, links) => {
      if (!worlds[objective.scene]) {
        return Infinity;
      }
      if (currentScene === objective.scene) {
        const path = findPath(world, { x: player.x / tileSize, y: player.y / tileSize }, objective.goals);
        return path ? path.distance : Infinity;
      }

      const route = findSceneRoute(currentScene, objective.scene, links);
      if (!route) {
        return Infinity;
      }
      let total = 0;
      let routeWorld = world;
      let start = { x: player.x / tileSize, y: player.y / tileSize };
      for (const link of route) {
        const path = findPath(routeWorld, start, link.fromGoals);
        if (!path) {
          return Infinity;
        }
        total += path.distance + 1;
        routeWorld = worlds[link.to];
        start = link.toGoals[0];
      }
      const finalPath = findPath(routeWorld, start, objective.goals);
      return finalPath ? total + finalPath.distance : Infinity;
    };

    const choosePlan = (currentScene, world, player, objectives, worlds, links) => {
      const orderedObjectives = objectives
        .map((objective) => ({
          objective,
          cost: routeCost(currentScene, world, player, objective, worlds, links)
        }))
        .filter((candidate) => Number.isFinite(candidate.cost))
        .sort((first, second) => first.cost - second.cost);
      if (orderedObjectives.length === 0) {
        return null;
      }

      const objective = orderedObjectives[0].objective;
      if (currentScene === objective.scene) {
        const path = findPath(world, { x: player.x / tileSize, y: player.y / tileSize }, objective.goals);
        return path ? {
          objective,
          cells: path.cells,
          steps: path.distance,
          marker: objective.marker,
          waypointLabel: objective.label,
          final: true,
          stage: "objective"
        } : null;
      }

      const route = findSceneRoute(currentScene, objective.scene, links);
      const link = route?.[0];
      if (!link) {
        return null;
      }
      const currentX = player.x / tileSize;
      const currentY = player.y / tileSize;
      const region = link.fromRegion;
      const standingOnExit = region &&
        currentX >= region.x && currentX < region.x + region.width &&
        currentY >= region.y && currentY < region.y + region.height;
      const goals = standingOnExit ? link.escapeGoals : link.fromGoals;
      const path = goals && findPath(world, { x: currentX, y: currentY }, goals);
      if (!path) {
        return null;
      }
      const marker = standingOnExit
        ? { x: path.goal.x + 0.5, y: path.goal.y + 0.5 }
        : link.fromMarker;
      return {
        objective,
        cells: path.cells,
        steps: path.distance,
        marker,
        waypointLabel: standingOnExit ? `Step away from ${link.label}` : link.label,
        final: false,
        stage: standingOnExit ? "step-away" : "exit",
        exitLabel: link.label
      };
    };

    const updateArrow = (player, deltaTime) => {
      if (!plan) {
        arrowReady = false;
        return;
      }
      const nextCell = plan.cells[1];
      const target = nextCell
        ? { x: (nextCell.x + 0.5) * tileSize, y: (nextCell.y + 0.5) * tileSize }
        : { x: plan.marker.x * tileSize, y: plan.marker.y * tileSize };
      const dx = target.x - player.x;
      const dy = target.y - player.y;
      if (Math.hypot(dx, dy) < 1) {
        return;
      }
      const targetAngle = Math.atan2(dy, dx);
      if (!arrowReady) {
        arrowAngle = targetAngle;
        arrowReady = true;
        return;
      }
      const difference = Math.atan2(
        Math.sin(targetAngle - arrowAngle),
        Math.cos(targetAngle - arrowAngle)
      );
      arrowAngle += difference * (1 - Math.exp(-deltaTime * 12));
    };

    const update = ({ scene: nextScene, world, worlds, links, player, objectives, deltaTime }) => {
      updateTrail(nextScene, world, player);
      const playerTileX = Math.floor(player.x / tileSize);
      const playerTileY = Math.floor(player.y / tileSize);
      const nextPlanKey = [
        nextScene,
        playerTileX,
        playerTileY,
        objectives.map((objective) => objective.id).join(","),
        links.map((link) => `${link.from}>${link.to}`).join(",")
      ].join("|");
      if (nextPlanKey !== planKey) {
        plan = choosePlan(nextScene, world, player, objectives, worlds, links);
        planKey = nextPlanKey;
      }
      updateArrow(player, deltaTime);
      return plan;
    };

    const drawPath = (context, camera, player, now) => {
      if (!plan || now >= pathVisibleUntil || plan.cells.length === 0) {
        return;
      }
      context.save();
      context.beginPath();
      context.moveTo(player.x - camera.x, player.y - camera.y);
      plan.cells.slice(1).forEach((cell) => {
        context.lineTo(
          (cell.x + 0.5) * tileSize - camera.x,
          (cell.y + 0.5) * tileSize - camera.y
        );
      });
      context.strokeStyle = "rgb(80 184 255 / 62%)";
      context.lineWidth = 2;
      context.setLineDash([2, 5]);
      context.shadowColor = "#48aeff";
      context.shadowBlur = 4;
      context.stroke();
      context.restore();
    };

    const drawRobot = (context, camera, now, showTalkPrompt) => {
      const bob = Math.sin(now * 0.006) * 2;
      const x = Math.round(robot.x - camera.x);
      const y = Math.round(robot.y - camera.y - bob);
      context.fillStyle = "rgb(24 37 47 / 25%)";
      context.beginPath();
      context.ellipse(x, y - 1, 7, 2.5, 0, 0, Math.PI * 2);
      context.fill();

      context.fillStyle = "#273640";
      context.fillRect(x - 7, y - 18, 14, 13);
      context.fillStyle = "#f4f6f2";
      context.fillRect(x - 6, y - 17, 12, 10);
      context.fillStyle = "#c8d1d2";
      context.fillRect(x + 4, y - 16, 2, 8);
      context.fillStyle = "#e7ece9";
      context.fillRect(x - 9, y - 14, 3, 5);
      context.fillRect(x + 6, y - 14, 3, 5);
      context.fillStyle = "#9caeb3";
      context.fillRect(x - 8, y - 13, 1, 3);
      context.fillRect(x + 7, y - 13, 1, 3);
      context.fillStyle = "#7de0ff";
      context.fillRect(x - 4, y - 13, 3, 3);
      context.fillRect(x + 1, y - 13, 3, 3);
      context.fillStyle = "#fff";
      context.fillRect(x - 4, y - 13, 1, 1);
      context.fillRect(x + 1, y - 13, 1, 1);
      context.fillStyle = "#7db6c6";
      context.fillRect(x - 2, y - 7, 4, 2);
      context.fillStyle = "#d6dfdc";
      context.fillRect(x - 5, y - 5, 4, 3);
      context.fillRect(x + 1, y - 5, 4, 3);
      context.fillStyle = "#293943";
      context.fillRect(x - 5, y - 3, 4, 1);
      context.fillRect(x + 1, y - 3, 4, 1);
      context.fillStyle = "#9baeb3";
      context.fillRect(x - 1, y - 23, 2, 5);
      context.fillStyle = "#52baff";
      context.fillRect(x - 2, y - 25, 4, 3);
      context.fillStyle = "#d9f6ff";
      context.fillRect(x - 1, y - 24, 2, 1);

      const nearObjective = plan && plan.steps <= 2;
      if (plan && !nearObjective) {
        context.save();
        context.translate(x, y - 30);
        context.rotate(arrowAngle + Math.PI / 2);
        context.shadowColor = "#49b8ff";
        context.shadowBlur = 7;
        context.fillStyle = "#55c1ff";
        context.beginPath();
        context.moveTo(0, -7);
        context.lineTo(5, 3);
        context.lineTo(0, 1);
        context.lineTo(-5, 3);
        context.closePath();
        context.fill();
        context.restore();
      }
      if (showTalkPrompt) {
        context.fillStyle = "#17232b";
        context.fillRect(x - 18, y - 22, 14, 12);
        context.fillStyle = "#fff";
        context.fillRect(x - 17, y - 21, 12, 10);
        context.fillRect(x - 13, y - 9, 3, 2);
        context.fillStyle = "#19313f";
        context.font = '8px "Press Start 2P", monospace';
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillText("E", x - 11, y - 16);
      }
      if (nearObjective) {
        const markerX = plan.marker.x * tileSize - camera.x;
        const markerY = plan.marker.y * tileSize - camera.y - 17 - Math.abs(Math.sin(now * 0.008)) * 3;
        context.fillStyle = "rgb(26 128 199 / 35%)";
        context.beginPath();
        context.arc(markerX, markerY + 5, 7, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = "#d8f3ff";
        context.fillRect(markerX - 1, markerY - 2, 2, 8);
        context.fillRect(markerX - 1, markerY + 8, 2, 2);
        context.fillStyle = "#3cafff";
        context.fillRect(markerX, markerY - 1, 1, 7);
      }
    };

    return {
      update,
      drawPath,
      drawRobot,
      showPath: (now) => {
        pathVisibleUntil = now + 3000;
      },
      isNearRobot: (player) => distanceBetween(robot, player) < tileSize * 3,
      getHint: () => {
        if (!plan) {
          return "Beep! You're all set. Keep exploring!";
        }
        if (plan.stage === "step-away") {
          return `Beep! Step away, then re-enter: ${plan.exitLabel}.`;
        }
        if (!plan.final) {
          return `Beep! Next stop: ${plan.waypointLabel}.`;
        }
        const floor = plan.objective.floor ? `, ${plan.objective.floor}` : "";
        return `Beep! Next stop: ${plan.objective.label}${floor}.`;
      }
    };
  };

  window.AdaGuide = { create };
})();
