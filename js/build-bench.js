// "KR BENCH": a short original benchmark animation with FPS counter and score bars.
window.BuildBench = (() => {
  const BASE = { gpu: 31800, cpu: 14200 };
  const STAGE_MS = 3000;
  let frameId = 0;

  const stop = () => {
    window.cancelAnimationFrame(frameId);
    frameId = 0;
  };

  const scores = (expo) => {
    const multiplier = expo ? 1.1 : 1;
    const gpu = Math.round(BASE.gpu * multiplier);
    const cpu = Math.round(BASE.cpu * multiplier);
    return { gpu, cpu, total: gpu + cpu };
  };

  const cubeVertices = [
    [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
    [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]
  ];
  const cubeEdges = [
    [0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]
  ];

  const drawGpuScene = (ctx, w, h, t) => {
    const horizon = h * 0.46;
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, "#02040a");
    sky.addColorStop(1, "#0b1a33");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, horizon);
    ctx.fillStyle = "#03060c";
    ctx.fillRect(0, horizon, w, h - horizon);

    ctx.strokeStyle = "rgba(77,163,255,0.55)";
    ctx.lineWidth = 1;
    for (let i = -12; i <= 12; i += 1) {
      ctx.beginPath();
      ctx.moveTo(w / 2, horizon);
      ctx.lineTo(w / 2 + i * w * 0.18, h);
      ctx.stroke();
    }
    const offset = (t / 700) % 1;
    for (let i = 0; i < 10; i += 1) {
      const z = (i + offset) / 10;
      const y = horizon + (h - horizon) * z * z;
      ctx.globalAlpha = 0.2 + z * 0.6;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    ctx.strokeStyle = "#e8f2ff";
    ctx.lineWidth = 1.4;
    for (let c = 0; c < 4; c += 1) {
      const cx = w * (0.2 + c * 0.2) + Math.sin(t / 900 + c) * 16;
      const cy = h * 0.32 + Math.cos(t / 700 + c * 2) * 14;
      const size = 26 + (c % 2) * 8;
      const ax = t / 600 + c;
      const ay = t / 800 + c * 0.7;
      const projected = cubeVertices.map(([x, y, z]) => {
        const x1 = x * Math.cos(ay) - z * Math.sin(ay);
        const z1 = x * Math.sin(ay) + z * Math.cos(ay);
        const y1 = y * Math.cos(ax) - z1 * Math.sin(ax);
        const z2 = y * Math.sin(ax) + z1 * Math.cos(ax);
        const scale = size / (1 + z2 * 0.18);
        return [cx + x1 * scale, cy + y1 * scale];
      });
      ctx.beginPath();
      cubeEdges.forEach(([a, b]) => {
        ctx.moveTo(projected[a][0], projected[a][1]);
        ctx.lineTo(projected[b][0], projected[b][1]);
      });
      ctx.stroke();
    }
  };

  const balls = Array.from({ length: 70 }, (_, i) => ({
    x: (i * 53) % 640,
    y: (i * 97) % 320,
    vx: ((i % 7) - 3) * 0.7 || 1,
    vy: ((i % 5) - 2) * 0.8 || 1
  }));

  const drawCpuScene = (ctx, w, h) => {
    ctx.fillStyle = "#04070d";
    ctx.fillRect(0, 0, w, h);
    balls.forEach((ball) => {
      ball.x += ball.vx;
      ball.y += ball.vy;
      if (ball.x < 0 || ball.x > w) ball.vx *= -1;
      if (ball.y < 0 || ball.y > h) ball.vy *= -1;
    });
    ctx.lineWidth = 1;
    for (let i = 0; i < balls.length; i += 1) {
      for (let j = i + 1; j < balls.length; j += 1) {
        const d = Math.hypot(balls[i].x - balls[j].x, balls[i].y - balls[j].y);
        if (d < 56) {
          ctx.strokeStyle = `rgba(77,163,255,${1 - d / 56})`;
          ctx.beginPath();
          ctx.moveTo(balls[i].x, balls[i].y);
          ctx.lineTo(balls[j].x, balls[j].y);
          ctx.stroke();
        }
      }
    }
    ctx.fillStyle = "#e8f2ff";
    balls.forEach((ball) => ctx.fillRect(ball.x - 1.5, ball.y - 1.5, 3, 3));
  };

  const run = ({ canvas, els, expo, reducedMotion }) => new Promise((resolve) => {
    stop();
    const ctx = canvas.getContext("2d");
    const result = scores(expo);
    const duration = reducedMotion ? 1200 : STAGE_MS * 2;
    const stageMs = duration / 2;
    const multiplier = expo ? 1.1 : 1;
    const start = performance.now();
    let lastFps = 0;

    const frame = (now) => {
      const t = now - start;
      const done = t >= duration;
      const elapsed = Math.min(t, duration);
      const inGpu = elapsed < stageMs;

      if (inGpu) {
        drawGpuScene(ctx, canvas.width, canvas.height, elapsed);
      } else {
        drawCpuScene(ctx, canvas.width, canvas.height);
      }

      const gpuProgress = Math.min(elapsed / stageMs, 1);
      const cpuProgress = Math.min(Math.max((elapsed - stageMs) / stageMs, 0), 1);
      els.progress.value = Math.round((elapsed / duration) * 100);
      els.stage.textContent = inGpu ? "Stage 1/2 · GPU render test" : "Stage 2/2 · CPU physics test";
      els.gpuBar.style.width = `${gpuProgress * (result.gpu / (BASE.gpu * 1.2)) * 100}%`;
      els.cpuBar.style.width = `${cpuProgress * (result.cpu / (BASE.cpu * 1.2)) * 100}%`;
      els.gpuScore.textContent = Math.round(result.gpu * gpuProgress).toLocaleString("en-US");
      els.cpuScore.textContent = Math.round(result.cpu * cpuProgress).toLocaleString("en-US");

      if (now - lastFps > 110) {
        lastFps = now;
        const base = inGpu ? 238 : 412;
        els.fps.textContent = `${Math.round(base * multiplier + Math.sin(now / 130) * 7)} FPS`;
      }

      if (done) {
        frameId = 0;
        resolve(result);
        return;
      }
      frameId = window.requestAnimationFrame(frame);
    };

    frameId = window.requestAnimationFrame(frame);
  });

  return { run, stop, scores };
})();
