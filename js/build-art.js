// Inline SVG illustrations for the PC builder: parts, motherboard and shared gradients.
window.BuildArt = (() => {
  const svg = (viewBox, body, extra = "") =>
    `<svg viewBox="${viewBox}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" ${extra}>${body}</svg>`;

  const defs = `<svg class="art-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>
    <linearGradient id="g-silver" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6f8fa"/><stop offset=".55" stop-color="#c9cfd6"/><stop offset="1" stop-color="#9ea7b1"/></linearGradient>
    <linearGradient id="g-white" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d3d8de"/></linearGradient>
    <linearGradient id="g-dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#454b54"/><stop offset="1" stop-color="#1a1d22"/></linearGradient>
    <linearGradient id="g-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0d27c"/><stop offset="1" stop-color="#a8801f"/></linearGradient>
    <linearGradient id="g-led" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4da3ff"/><stop offset=".5" stop-color="#b58cff"/><stop offset="1" stop-color="#4da3ff"/></linearGradient>
    <linearGradient id="g-pcb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3f5f7"/><stop offset="1" stop-color="#d1d7de"/></linearGradient>
    <linearGradient id="g-bluegrey" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b4c0ce"/><stop offset="1" stop-color="#7c8a9b"/></linearGradient>
    <pattern id="p-pads" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#262b32"/><circle cx="3" cy="3" r="1.4" fill="#d9b44a"/></pattern>
    <pattern id="p-fins" width="8" height="6" patternUnits="userSpaceOnUse"><rect width="8" height="6" fill="#d3d9df"/><rect y="4" width="8" height="2" fill="#8f98a3"/></pattern>
    <pattern id="p-fins-diag" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#d3d9df"/><rect y="5" width="8" height="3" fill="#8f98a3"/></pattern>
  </defs></svg>`;

  const fan = (cx, cy, r) => {
    let blades = "";
    for (let i = 0; i < 9; i += 1) {
      blades += `<path d="M0 0C${r * 0.25} ${-r * 0.2} ${r * 0.8} ${-r * 0.35} ${r * 0.88} ${-r * 0.05}C${r * 0.6} ${r * 0.05} ${r * 0.3} ${r * 0.12} 0 0Z" transform="rotate(${i * 40})" fill="#f2f4f6" stroke="#b5bcc5" stroke-width=".6"/>`;
    }
    return `<g transform="translate(${cx} ${cy})"><circle r="${r}" fill="#dde2e7" stroke="#aab2bc"/>${blades}<circle r="${r * 0.22}" fill="url(#g-silver)" stroke="#8f98a3"/></g>`;
  };

  const parts = {
    cpu: svg("0 0 100 100", `
      <rect x="6" y="6" width="88" height="88" rx="6" fill="url(#g-dark)"/>
      <path d="M27 16h46a6 6 0 0 1 6 6v6h6v44h-6v6a6 6 0 0 1-6 6H27a6 6 0 0 1-6-6v-6h-6V28h6v-6a6 6 0 0 1 6-6z" fill="url(#g-silver)" stroke="#8d96a0"/>
      <rect x="30" y="30" width="40" height="40" rx="3" fill="#e9edf1" stroke="#a9b1ba" stroke-width=".8"/>
      <text x="50" y="47" text-anchor="middle" font-size="7.5" font-weight="700" fill="#39424d" font-family="Arial,sans-serif">RYZEN 7</text>
      <text x="50" y="58" text-anchor="middle" font-size="6" fill="#59636f" font-family="Arial,sans-serif">9850X3D</text>
      <path d="M10 10h9l-9 9z" fill="url(#g-gold)"/>`),

    intel: svg("0 0 100 100", `
      <rect x="8" y="18" width="84" height="64" rx="4" fill="#566475"/>
      <rect x="20" y="26" width="60" height="48" rx="3" fill="url(#g-bluegrey)" stroke="#6b7889"/>
      <text x="50" y="47" text-anchor="middle" font-size="9" font-weight="700" fill="#27313d" font-family="Arial,sans-serif">CORE i9</text>
      <text x="50" y="60" text-anchor="middle" font-size="6.5" fill="#3a4654" font-family="Arial,sans-serif">14900K</text>
      <path d="M11 21h8l-8 8z" fill="url(#g-gold)"/>`),

    ram: svg("0 0 140 36", `
      <rect x="1" y="22" width="138" height="10" fill="#23272d"/>
      <rect x="4" y="31" width="132" height="4" fill="url(#g-gold)"/>
      <rect x="0" y="0" width="140" height="25" rx="3" fill="url(#g-silver)" stroke="#8f98a3"/>
      <rect x="8" y="9" width="124" height="5" rx="2.5" fill="url(#g-led)"/>
      <path d="M8 4h124M8 20h124" stroke="#e3e7eb" stroke-width=".8"/>
      <text x="70" y="23" text-anchor="middle" font-size="4.6" fill="#46505b" letter-spacing="1" font-family="Arial,sans-serif">TRIDENT Z5 ROYAL NEO</text>`),

    ramTop: svg("0 0 16 150", `
      <rect x="1" y="1" width="14" height="148" rx="3" fill="url(#g-silver)" stroke="#8f98a3"/>
      <rect x="6" y="8" width="4" height="134" rx="2" fill="url(#g-led)"/>`, 'preserveAspectRatio="none"'),

    gpu: svg("0 0 220 72", `
      <rect x="0" y="8" width="5" height="58" fill="url(#g-silver)" stroke="#8f98a3"/>
      <rect x="168" y="0" width="22" height="5" rx="1" fill="#2a2f36"/>
      <rect x="5" y="3" width="213" height="68" rx="7" fill="url(#g-white)" stroke="#aab2bc"/>
      <rect x="14" y="3" width="196" height="3" fill="url(#g-led)"/>
      ${fan(42, 38, 27)}${fan(111, 38, 27)}${fan(180, 38, 27)}`),

    ssd: svg("0 0 160 36", `
      <rect x="0" y="4" width="150" height="28" rx="2" fill="#23272d"/>
      <rect x="8" y="8" width="70" height="20" rx="1.5" fill="#f1f3f5"/>
      <text x="43" y="21" text-anchor="middle" font-size="7" font-weight="700" fill="#14171b" font-family="Arial,sans-serif">9100 PRO</text>
      <rect x="84" y="9" width="14" height="18" rx="1" fill="#0d0f12"/>
      <rect x="104" y="9" width="14" height="18" rx="1" fill="#0d0f12"/>
      <rect x="124" y="9" width="14" height="18" rx="1" fill="#0d0f12"/>
      <rect x="150" y="6" width="10" height="24" fill="url(#g-gold)"/>
      <rect x="150" y="16" width="4" height="4" fill="#23272d"/>
      <circle cx="5" cy="18" r="2.6" fill="#0d0f12"/>`),

    cooler: svg("0 0 120 150", `
      <rect x="34" y="0" width="14" height="48" rx="7" fill="#f4f6f8" stroke="#aab2bc"/>
      <rect x="72" y="0" width="14" height="48" rx="7" fill="#f4f6f8" stroke="#aab2bc"/>
      <rect x="4" y="30" width="112" height="116" rx="22" fill="url(#g-white)" stroke="#aab2bc" stroke-width="1.5"/>
      <circle cx="60" cy="88" r="44" fill="#16191e" stroke="url(#g-led)" stroke-width="3"/>
      <circle cx="60" cy="88" r="34" fill="none" stroke="#2c3138"/>
      <path d="M30 70A34 34 0 0 1 60 54" fill="none" stroke="#ffffff" stroke-opacity=".35" stroke-width="2"/>
      <text x="60" y="95" text-anchor="middle" font-size="20" font-weight="700" fill="#ffffff" font-family="Arial,sans-serif">KR</text>
      <circle cx="14" cy="40" r="3" fill="url(#g-silver)"/><circle cx="106" cy="40" r="3" fill="url(#g-silver)"/>
      <circle cx="14" cy="136" r="3" fill="url(#g-silver)"/><circle cx="106" cy="136" r="3" fill="url(#g-silver)"/>`),

    psu: svg("0 0 160 90", `
      <rect x="2" y="2" width="156" height="86" rx="6" fill="url(#g-white)" stroke="#aab2bc"/>
      <circle cx="52" cy="45" r="34" fill="#e6eaee" stroke="#aab2bc"/>
      <circle cx="52" cy="45" r="27" fill="none" stroke="#b9c0c8"/>
      <circle cx="52" cy="45" r="19" fill="none" stroke="#b9c0c8"/>
      <circle cx="52" cy="45" r="11" fill="none" stroke="#b9c0c8"/>
      <circle cx="52" cy="45" r="4" fill="url(#g-silver)" stroke="#8f98a3"/>
      <path d="M52 11v68M18 45h68" stroke="#b9c0c8"/>
      <text x="112" y="30" text-anchor="middle" font-size="13" font-weight="700" fill="#39424d" font-family="Arial,sans-serif">1200W</text>
      <text x="112" y="40" text-anchor="middle" font-size="5.5" fill="#59636f" font-family="Arial,sans-serif">80+ PLATINUM</text>
      <rect x="100" y="50" width="16" height="8" rx="1" fill="#1d2026"/><rect x="120" y="50" width="16" height="8" rx="1" fill="#1d2026"/>
      <rect x="100" y="62" width="16" height="8" rx="1" fill="#1d2026"/><rect x="120" y="62" width="16" height="8" rx="1" fill="#1d2026"/>
      <rect x="100" y="74" width="36" height="7" rx="1" fill="#1d2026"/>`)
  };

  const label = (x, y, text, extra = "") =>
    `<text x="${x}" y="${y}" font-family="Consolas,'Courier New',monospace" font-size="10" fill="#5d6874" letter-spacing=".5" ${extra}>${text}</text>`;

  const dimmSlots = () => {
    let out = "";
    ["DIMM_A1", "DIMM_A2", "DIMM_B1", "DIMM_B2"].forEach((name, index) => {
      const x = 380 + index * 32;
      out += `<rect x="${x}" y="36" width="22" height="248" rx="3" fill="#d5dae0" stroke="#95a0ab"/>
        <rect x="${x + 7}" y="46" width="8" height="228" fill="#1f2329"/>
        <rect x="${x - 1}" y="30" width="24" height="8" rx="2" fill="#b5bcc5" stroke="#8f98a3"/>
        <rect x="${x - 1}" y="282" width="24" height="8" rx="2" fill="#b5bcc5" stroke="#8f98a3"/>
        <text transform="translate(${x + 15} 296) rotate(90)" font-family="Consolas,'Courier New',monospace" font-size="9" fill="#5d6874">${name}</text>`;
    });
    return out;
  };

  const pins24 = () => {
    let out = "";
    for (let i = 0; i < 12; i += 1) {
      out += `<rect x="594" y="${72 + i * 15.4}" width="7" height="10" fill="#0e1013"/><rect x="606" y="${72 + i * 15.4}" width="7" height="10" fill="#0e1013"/>`;
    }
    return out;
  };

  const eps = () => {
    let out = "";
    for (let i = 0; i < 4; i += 1) {
      out += `<rect x="${155 + i * 14}" y="15" width="10" height="7" fill="#0e1013"/><rect x="${155 + i * 14}" y="27" width="10" height="7" fill="#0e1013"/>`;
    }
    return out;
  };

  const board = () => svg("0 0 640 560", `
    <rect x="3" y="3" width="634" height="554" rx="8" fill="url(#g-pcb)" stroke="#a5adb7" stroke-width="2"/>
    <g fill="none" stroke="#c4cbd3" stroke-width="1.4">
      <path d="M136 40H142V76"/><path d="M190 120H196"/><path d="M356 120H378"/><path d="M356 150H376V300H520"/>
      <path d="M356 180H370V320H540"/><path d="M200 258V262"/><path d="M60 300H140V330"/><path d="M510 296V370"/>
      <path d="M526 296V370"/><path d="M60 470H460"/><path d="M60 486H520"/><path d="M60 500H300V530"/>
      <path d="M500 40V20H580V60"/><path d="M522 40V28H574V66"/>
    </g>
    <g fill="#fff" stroke="#98a1ab" stroke-width="1.2">
      <circle cx="14" cy="300" r="5"/><circle cx="14" cy="545" r="5"/><circle cx="626" cy="300" r="5"/>
      <circle cx="626" cy="545" r="5"/><circle cx="130" cy="545" r="5"/><circle cx="470" cy="300" r="5"/>
    </g>
    <rect x="14" y="14" width="118" height="258" rx="5" fill="url(#g-silver)" stroke="#8f98a3"/>
    <g fill="#2a2f36"><rect x="22" y="30" width="26" height="14" rx="2"/><rect x="22" y="52" width="26" height="14" rx="2"/><rect x="22" y="74" width="26" height="14" rx="2"/><rect x="22" y="96" width="26" height="14" rx="2"/><rect x="58" y="30" width="26" height="14" rx="2"/><rect x="58" y="52" width="26" height="14" rx="2"/><rect x="94" y="30" width="30" height="30" rx="2"/><rect x="94" y="70" width="30" height="30" rx="2"/></g>
    ${label(24, 262, "I/O", 'font-size="9"')}
    <rect x="220" y="14" width="252" height="56" rx="4" fill="url(#p-fins)" stroke="#8f98a3"/>
    <rect x="140" y="76" width="46" height="198" rx="4" fill="url(#p-fins)" stroke="#8f98a3"/>
    <rect x="150" y="12" width="64" height="26" rx="2" fill="#2a2f36"/>${eps()}
    ${label(152, 54, "EATX12V", 'font-size="8"')}
    <rect x="196" y="96" width="158" height="158" rx="4" fill="#cfd5db" stroke="#8f98a3"/>
    <rect x="202" y="102" width="146" height="146" fill="none" stroke="#bfc6ce" stroke-width="7"/>
    <rect x="214" y="114" width="122" height="122" fill="url(#p-pads)"/>
    <rect x="188" y="104" width="9" height="72" rx="3" fill="url(#g-silver)" stroke="#8f98a3"/>
    <path d="M216 116h12l-12 12z" fill="url(#g-gold)"/>
    ${label(262, 88, "CPU")}
    ${dimmSlots()}
    <rect x="588" y="66" width="30" height="196" rx="3" fill="#2a2f36"/>${pins24()}
    <text transform="translate(580 164) rotate(-90)" text-anchor="middle" font-family="Consolas,'Courier New',monospace" font-size="10" fill="#5d6874">ATX_24PIN</text>
    <rect x="190" y="262" width="180" height="44" rx="4" fill="url(#p-fins)" stroke="#8f98a3"/>
    <circle cx="198" cy="284" r="3.5" fill="#fff" stroke="#8f98a3"/><circle cx="362" cy="284" r="3.5" fill="#fff" stroke="#8f98a3"/>
    ${label(194, 320, "M.2_1")}
    <g fill="#d8b64d"><circle cx="30" cy="292" r="4"/><circle cx="44" cy="292" r="4"/><circle cx="58" cy="292" r="4"/><circle cx="72" cy="292" r="4"/></g>
    <rect x="28" y="336" width="418" height="22" rx="3" fill="url(#g-silver)" stroke="#7f8994"/>
    <rect x="36" y="342" width="402" height="10" rx="2" fill="#1f2329"/>
    ${label(30, 330, "PCIEX16_1")}
    <rect x="28" y="436" width="418" height="22" rx="3" fill="url(#g-silver)" stroke="#7f8994"/>
    <rect x="36" y="442" width="402" height="10" rx="2" fill="#1f2329"/>
    ${label(30, 430, "PCIEX16_2")}
    <rect x="28" y="512" width="150" height="16" rx="3" fill="url(#g-silver)" stroke="#7f8994"/>
    <rect x="34" y="516" width="138" height="8" rx="2" fill="#1f2329"/>
    ${label(30, 506, "PCIEX1_1", 'font-size="9"')}
    <rect x="470" y="372" width="112" height="96" rx="5" fill="url(#p-fins-diag)" stroke="#8f98a3"/>
    <rect x="496" y="404" width="60" height="22" rx="3" fill="#f3f5f7" stroke="#8f98a3"/>
    ${label(504, 419, "X870E", 'font-size="10" fill="#39424d"')}
    <g fill="#1f2329"><rect x="480" y="500" width="24" height="10" rx="1"/><rect x="508" y="500" width="24" height="10" rx="1"/><rect x="536" y="500" width="24" height="10" rx="1"/></g>
    <circle cx="598" cy="508" r="13" fill="url(#g-silver)" stroke="#8f98a3"/>
    ${label(190, 548, "F_PANEL", 'font-size="8"')}
    <g fill="#2a2f36"><rect x="240" y="538" width="60" height="14"/><rect x="310" y="538" width="40" height="14"/></g>`, 'class="board-svg"');

  return { defs, parts, board };
})();
