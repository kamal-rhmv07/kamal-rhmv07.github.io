// Cable-management step: drag (or tap) each PSU cable end to its connector.
window.BuildCables = (() => {
  const NS = "http://www.w3.org/2000/svg";
  const SNAP_DISTANCE = 42;

  const CABLES = {
    atx: {
      name: "24-pin ATX",
      pins: "24",
      port: { x: 90, y: 346 },
      hang: { x: 70, y: 306 },
      target: { x: 466, y: 120, rot: 90 },
      approach: { x: 1, y: 0 },
      recept: { x: 452, y: 120, w: 22, h: 50 }
    },
    eps: {
      name: "8-pin CPU (EPS)",
      pins: "8",
      port: { x: 160, y: 346 },
      hang: { x: 142, y: 308 },
      target: { x: 215, y: 42, rot: 0 },
      approach: { x: 0, y: -1 },
      recept: { x: 215, y: 58, w: 48, h: 14 }
    },
    gpu: {
      name: "GPU power",
      pins: "6+2",
      port: { x: 230, y: 346 },
      hang: { x: 214, y: 306 },
      target: { x: 462, y: 240, rot: 90 },
      approach: { x: 1, y: 0 },
      recept: { x: 448, y: 240, w: 14, h: 34 }
    }
  };

  const el = (name, attrs = {}) => {
    const node = document.createElementNS(NS, name);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    return node;
  };

  const fan = (cx, cy, r) => {
    let blades = "";
    for (let i = 0; i < 9; i += 1) {
      blades += `<path d="M0 0C${r * 0.25} ${-r * 0.2} ${r * 0.8} ${-r * 0.35} ${r * 0.88} ${-r * 0.05}C${r * 0.6} ${r * 0.05} ${r * 0.3} ${r * 0.12} 0 0Z" transform="rotate(${i * 40})" fill="#f2f4f6" stroke="#b5bcc5" stroke-width=".6"/>`;
    }
    return `<g transform="translate(${cx} ${cy})"><circle r="${r}" fill="#dde2e7" stroke="#aab2bc"/>${blades}<circle r="${r * 0.22}" fill="url(#g-silver)" stroke="#8f98a3"/></g>`;
  };

  const scene = () => `
    <rect x="6" y="6" width="628" height="428" rx="16" fill="#e9ecef" stroke="#b8bfc7" stroke-width="2"/>
    <rect x="24" y="24" width="592" height="392" rx="8" fill="#f6f7f9" stroke="#d3d8de"/>
    <g fill="#d3d8de"><circle cx="40" cy="40" r="3"/><circle cx="600" cy="40" r="3"/><circle cx="40" cy="304" r="3"/><circle cx="600" cy="304" r="3"/></g>
    <rect x="24" y="322" width="592" height="94" rx="8" fill="#e1e5ea" stroke="#c0c7cf"/>
    <text x="600" y="378" text-anchor="end" font-family="Arial,sans-serif" font-size="30" font-weight="700" fill="#cdd3da">1200 W</text>
    <g id="cable-ports"></g>
    <g id="cables-behind"></g>
    <rect x="150" y="50" width="320" height="240" rx="5" fill="#f2f4f6" stroke="#b4bcc5" stroke-width="1.5"/>
    <rect x="150" y="50" width="34" height="120" rx="3" fill="url(#g-silver)" stroke="#8f98a3"/>
    <rect x="190" y="68" width="200" height="14" rx="2" fill="url(#p-fins)" stroke="#8f98a3"/>
    <rect x="260" y="22" width="200" height="18" rx="4" fill="url(#p-fins)" stroke="#8f98a3"/>
    <path d="M285 40V100M315 40V100" stroke="#cfd5dc" stroke-width="9" stroke-linecap="round"/>
    <circle cx="300" cy="150" r="50" fill="url(#g-white)" stroke="#aab2bc" stroke-width="1.5"/>
    <circle cx="300" cy="150" r="38" fill="#16191e" stroke="url(#g-led)" stroke-width="3"/>
    <text x="300" y="157" text-anchor="middle" font-size="18" font-weight="700" fill="#fff" font-family="Arial,sans-serif">KR</text>
    <g fill="url(#g-silver)" stroke="#8f98a3"><rect x="382" y="72" width="8" height="110" rx="2"/><rect x="394" y="72" width="8" height="110" rx="2"/><rect x="406" y="72" width="8" height="110" rx="2"/><rect x="418" y="72" width="8" height="110" rx="2"/></g>
    <rect x="160" y="204" width="292" height="72" rx="7" fill="url(#g-white)" stroke="#aab2bc"/>
    ${fan(205, 240, 27)}${fan(300, 240, 27)}${fan(395, 240, 27)}
    <g id="recepts"></g>
    <g id="cables-front"></g>
    <g id="plugs"></g>`;

  const create = (container, hooks) => {
    container.innerHTML = `<svg class="cable-svg" viewBox="0 0 640 440" role="group" aria-label="Side view of the white PC case with three loose PSU cables">${scene()}</svg>`;
    const svg = container.querySelector("svg");
    const layers = {
      ports: svg.querySelector("#cable-ports"),
      behind: svg.querySelector("#cables-behind"),
      front: svg.querySelector("#cables-front"),
      recepts: svg.querySelector("#recepts"),
      plugs: svg.querySelector("#plugs")
    };
    const items = {};
    let selected = null;
    let drag = null;
    let locked = false;

    const toSvgPoint = (event) => {
      const point = svg.createSVGPoint();
      point.x = event.clientX;
      point.y = event.clientY;
      return point.matrixTransform(svg.getScreenCTM().inverse());
    };

    // Smooth curve from the PSU port, leaving the plug along its approach direction.
    const cablePath = (cable, end, approach) => {
      const { port } = cable;
      return `M${port.x} ${port.y} C${port.x} ${port.y - 70} ${end.x + approach.x * 90} ${end.y + approach.y * 90} ${end.x} ${end.y}`;
    };

    const place = (id, x, y, rot, approach) => {
      const item = items[id];
      item.pos = { x, y };
      item.plug.setAttribute("transform", `translate(${x} ${y}) rotate(${rot})`);
      const d = cablePath(CABLES[id], { x, y }, approach);
      item.outline.setAttribute("d", d);
      item.line.setAttribute("d", d);
    };

    const home = (id) => place(id, CABLES[id].hang.x, CABLES[id].hang.y, 0, { x: 0, y: 1 });

    const setSelected = (id) => {
      selected = id;
      Object.entries(items).forEach(([key, item]) => {
        item.plug.classList.toggle("is-selected", key === id);
      });
      svg.classList.toggle("has-selection", Boolean(id));
    };

    const flash = (node, className) => {
      node.classList.remove(className);
      void node.getBoundingClientRect();
      node.classList.add(className);
      window.setTimeout(() => node.classList.remove(className), 500);
    };

    const connect = (id) => {
      const cable = CABLES[id];
      const item = items[id];
      item.connected = true;
      place(id, cable.target.x, cable.target.y, cable.target.rot, cable.approach);
      layers.behind.appendChild(item.cable);
      item.plug.classList.add("is-connected");
      item.plug.removeAttribute("tabindex");
      item.recept.classList.add("is-connected");
      item.recept.removeAttribute("tabindex");
      flash(item.plug, "is-snapping");
      setSelected(null);
      const count = Object.values(items).filter((entry) => entry.connected).length;
      hooks.onConnect(count, cable.name, id);
      if (count === Object.keys(CABLES).length) {
        hooks.onComplete();
      }
    };

    const attempt = (cableId, connectorId) => {
      if (locked || !cableId || items[cableId].connected) {
        return;
      }
      if (cableId === connectorId) {
        connect(cableId);
        return;
      }
      hooks.onWrong();
      flash(items[cableId].plug, "is-shaking");
      home(cableId);
      setSelected(null);
    };

    const nearestConnector = (point) => {
      let best = null;
      let bestDistance = SNAP_DISTANCE;
      Object.entries(CABLES).forEach(([id, cable]) => {
        if (items[id].connected) {
          return;
        }
        const distance = Math.hypot(point.x - cable.recept.x, point.y - cable.recept.y);
        if (distance < bestDistance) {
          best = id;
          bestDistance = distance;
        }
      });
      return best;
    };

    Object.entries(CABLES).forEach(([id, cable]) => {
      const port = el("g", {});
      port.innerHTML = `<rect x="${cable.port.x - 22}" y="${cable.port.y}" width="44" height="22" rx="4" fill="#1d2026"/>
        <text x="${cable.port.x}" y="${cable.port.y + 42}" text-anchor="middle" font-family="Consolas,'Courier New',monospace" font-size="10" fill="#5d6874">${cable.name.toUpperCase()}</text>`;
      layers.ports.appendChild(port);

      const recept = el("g", { class: "recept", "data-conn": id, tabindex: "0", role: "button", "aria-label": `${cable.name} connector on the motherboard` });
      let pinMarkup = "";
      const horizontal = cable.recept.w > cable.recept.h;
      for (let i = 0; i < 6; i += 1) {
        pinMarkup += horizontal
          ? `<rect x="${cable.recept.x - cable.recept.w / 2 + 4 + i * ((cable.recept.w - 12) / 6)}" y="${cable.recept.y - 3}" width="4" height="6" fill="#0e1013"/>`
          : `<rect x="${cable.recept.x - 3}" y="${cable.recept.y - cable.recept.h / 2 + 4 + i * ((cable.recept.h - 12) / 6)}" width="6" height="4" fill="#0e1013"/>`;
      }
      recept.innerHTML = `<rect class="recept-glow" x="${cable.recept.x - cable.recept.w / 2 - 8}" y="${cable.recept.y - cable.recept.h / 2 - 8}" width="${cable.recept.w + 16}" height="${cable.recept.h + 16}" rx="6"/>
        <rect x="${cable.recept.x - cable.recept.w / 2}" y="${cable.recept.y - cable.recept.h / 2}" width="${cable.recept.w}" height="${cable.recept.h}" rx="2" fill="#2a2f36"/>${pinMarkup}`;
      layers.recepts.appendChild(recept);

      const outline = el("path", { class: "cable-outline", fill: "none" });
      const line = el("path", { class: "cable-line", fill: "none" });
      const cableGroup = el("g", { class: "cable" });
      cableGroup.append(outline, line);
      layers.front.appendChild(cableGroup);

      const plug = el("g", { class: "plug", "data-cable": id, tabindex: "0", role: "button", "aria-label": `${cable.name} cable end` });
      plug.innerHTML = `<rect class="plug-hit" x="-30" y="-24" width="60" height="48" fill="transparent"/>
        <rect class="plug-body" x="-18" y="-11" width="36" height="22" rx="4"/>
        <path d="M-12 -6V6M-8 -6V6" stroke="#8a929c" stroke-width="1.2"/>
        <text x="6" y="3.5" text-anchor="middle" font-size="9" font-weight="700" fill="#fff" font-family="Arial,sans-serif">${cable.pins}</text>`;
      layers.plugs.appendChild(plug);

      items[id] = { plug, recept, cable: cableGroup, outline, line, pos: null, connected: false };
      home(id);

      recept.addEventListener("click", () => attempt(selected, id));
      recept.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          attempt(selected, id);
        }
      });

      plug.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          setSelected(selected === id ? null : id);
          if (selected) {
            hooks.onMessage(`${cable.name} cable selected. Choose its connector on the board.`);
          }
        }
      });
    });

    svg.addEventListener("pointerdown", (event) => {
      const plug = event.target.closest(".plug");
      if (!plug || locked) {
        return;
      }
      const id = plug.dataset.cable;
      if (items[id].connected) {
        return;
      }
      event.preventDefault();
      svg.setPointerCapture(event.pointerId);
      const point = toSvgPoint(event);
      drag = { id, startX: event.clientX, startY: event.clientY, moved: false, offsetX: point.x - items[id].pos.x, offsetY: point.y - items[id].pos.y };
      layers.front.appendChild(items[id].cable);
    });

    svg.addEventListener("pointermove", (event) => {
      if (!drag) {
        return;
      }
      if (!drag.moved && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 6) {
        drag.moved = true;
        setSelected(drag.id);
        items[drag.id].plug.classList.add("is-dragging");
      }
      if (drag.moved) {
        const point = toSvgPoint(event);
        place(drag.id, point.x - drag.offsetX, point.y - drag.offsetY, 0, { x: 0, y: 1 });
      }
    });

    const endDrag = (event) => {
      if (!drag) {
        return;
      }
      const current = drag;
      drag = null;
      items[current.id].plug.classList.remove("is-dragging");
      if (svg.hasPointerCapture(event.pointerId)) {
        svg.releasePointerCapture(event.pointerId);
      }
      if (current.moved) {
        const target = nearestConnector(items[current.id].pos);
        if (target) {
          attempt(current.id, target);
        } else {
          setSelected(null);
          home(current.id);
          hooks.onMessage("Drag the cable end onto a connector on the motherboard.");
        }
      } else {
        const wasSelected = selected === current.id;
        setSelected(wasSelected ? null : current.id);
        if (!wasSelected) {
          hooks.onMessage(`${CABLES[current.id].name} cable selected. Tap its connector on the board.`);
        }
      }
    };

    svg.addEventListener("pointerup", endDrag);
    svg.addEventListener("pointercancel", endDrag);

    return {
      total: Object.keys(CABLES).length,
      lock(value) {
        locked = value;
      },
      reset() {
        locked = false;
        drag = null;
        setSelected(null);
        Object.entries(items).forEach(([id, item]) => {
          item.connected = false;
          item.plug.classList.remove("is-connected", "is-selected");
          item.plug.setAttribute("tabindex", "0");
          item.recept.classList.remove("is-connected");
          item.recept.setAttribute("tabindex", "0");
          layers.front.appendChild(item.cable);
          home(id);
        });
      }
    };
  };

  return { create };
})();
