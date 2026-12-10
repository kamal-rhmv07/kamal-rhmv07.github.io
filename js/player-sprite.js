// Kamal's player sprite: 16x24 pixel art with an outline, 4 directions,
// a 4-frame walk cycle, idle breathing and three selectable outfits (skins).
// Everything is drawn from rectangles so no image assets are needed.
(() => {
  const OUTLINE = "#14100e";
  const BASE = {
    skin: "#dcab7a",
    skinShade: "#bf8a5c",
    skinLight: "#ecc698",
    hair: "#3b2519",
    hairMid: "#4f3322",
    hairLight: "#85593b",
    brow: "#21140e",
    eye: "#2a1a12",
    mouth: "#8f4f3d",
    nose: "#b3794f",
    shoe: "#f5f5f2",
    shoeShade: "#b9bec6"
  };

  const SKINS = [
    {
      id: "newyork",
      name: "New York",
      top: "#1f3558",
      topShade: "#162844",
      topLight: "#34568a",
      pants: "#eceae2",
      pantsShade: "#cbc8bd",
      cuff: "#3b5d94",
      collar: "#f2f4f8",
      shorts: false,
      newyork: true
    },
    {
      id: "boston",
      name: "Boston",
      top: "#f4f4f1",
      topShade: "#cfd1d4",
      topLight: "#ffffff",
      pants: "#1a1b20",
      pantsShade: "#101114",
      stripe: "#ff8a1f",
      shorts: true,
      boston: true
    },
    {
      id: "campus",
      name: "Campus",
      top: "#18253f",
      topShade: "#101a2e",
      topLight: "#2a3d62",
      pants: "#2b3652",
      pantsShade: "#1d263d",
      shorts: false,
      campus: true
    }
  ];

  const clampSkin = (index) => {
    const number = Number.isInteger(index) ? index : 0;
    return ((number % SKINS.length) + SKINS.length) % SKINS.length;
  };

  const drawLegs = (p, k, liftLeft, liftRight) => {
    p(3, 18, 10, 6, OUTLINE);
    [[4, liftLeft, 7], [8, liftRight, 8]].forEach(([lx, lift, seam]) => {
      const bottom = 22 - lift;
      const pantsEnd = k.shorts ? 21 : bottom;
      p(lx, 19, 4, pantsEnd - 19, k.pants);
      p(seam, 19, 1, pantsEnd - 19, k.pantsShade);
      if (k.shorts) {
        p(lx, pantsEnd, 4, bottom - pantsEnd, BASE.skin);
        p(seam, pantsEnd, 1, bottom - pantsEnd, BASE.skinShade);
        p(lx === 4 ? 4 : 11, 19, 1, 2, k.stripe);
      }
      p(lx, bottom, 4, 2, BASE.shoe);
      p(lx, bottom + 1, 4, 1, BASE.shoeShade);
    });
  };

  // Straight-on body for facing down (front) and up (back).
  const drawFacing = (p, k, back, opts) => {
    const { upper, hairLag, armLeft, armRight, legLeft, legRight } = opts;
    // p2 mirrors an x position across the sprite for the back view.
    const mx = (px, w) => (back ? 16 - px - w : px);
    const q = (px, py, w, h, color) => p(mx(px, w), py + upper, w, h, color);

    drawLegs(p, k, legLeft, legRight);

    // Arms (outline first so the torso outline joins them).
    [[0, armLeft, 1], [12, armRight, 13]].forEach(([ox, dy, fx]) => {
      p(ox, 12 + upper + dy, 4, 7, OUTLINE);
      p(fx, 13 + upper + dy, 2, 2, k.top);
      if (k.cuff) {
        p(fx, 13 + upper + dy, 2, 1, k.cuff);
      }
      p(fx, 15 + upper + dy, 2, 3, BASE.skin);
      p(fx, 17 + upper + dy, 2, 1, BASE.skinShade);
    });

    // Torso.
    q(3, 12, 10, 7, OUTLINE);
    q(4, 13, 8, 6, k.top);
    q(4, 13, 1, 6, k.topShade);
    q(11, 13, 1, 6, k.topShade);
    q(5, 13, 6, 1, k.topLight);

    if (k.newyork) {
      // Crossbody strap, then the bag on the hip.
      [[4, 13], [5, 14], [6, 14], [7, 15], [8, 16], [9, 16], [10, 17], [11, 17]]
        .forEach(([sx, sy]) => q(sx, sy, 1, 1, "#8a9099"));
      if (!back) {
        q(8, 14, 1, 1, "#ffffff");
        q(8, 18, 1, 1, "#ffffff");
        q(6, 13, 1, 2, "#3d8bff");
        q(9, 13, 1, 2, "#3d8bff");
        q(7, 15, 2, 1, "#3d8bff");
        q(7, 16, 2, 2, "#ffffff");
        q(7, 16, 2, 1, "#9ec3ff");
      } else {
        q(7, 13, 2, 1, "#3d8bff");
      }
      q(11, 16, 4, 4, OUTLINE);
      q(12, 17, 2, 2, "#9aa0a9");
      q(12, 17, 2, 1, "#bcc1c8");
    } else if (k.boston && !back) {
      // Big black "K" on the chest.
      [[6, 14], [9, 14], [6, 15], [8, 15], [6, 16], [7, 16], [6, 17], [8, 17], [6, 18], [9, 18]]
        .forEach(([kx, ky]) => q(kx, ky, 1, 1, "#111"));
    } else if (k.campus && !back) {
      q(5, 15, 2, 2, "#e8eef7");
      q(5, 15, 1, 1, "#ffffff");
    }

    // Head outline, face and neck.
    q(3, 3, 10, 10, OUTLINE);
    q(4, 4, 8, 8, BASE.skin);
    q(7, 12, 2, 1, BASE.skinShade);
    if (!back) {
      q(4, 9, 1, 3, BASE.skinShade);
      q(11, 9, 1, 3, BASE.skinShade);
      q(4, 6, 3, 1, BASE.brow);
      q(9, 6, 3, 1, BASE.brow);
      q(5, 7, 2, 2, BASE.eye);
      q(9, 7, 2, 2, BASE.eye);
      q(5, 7, 1, 1, "#ffffff");
      q(9, 7, 1, 1, "#ffffff");
      q(7, 10, 2, 1, BASE.nose);
      q(7, 11, 2, 1, BASE.mouth);
    }

    // Hair: voluminous and swept to one side, lighter highlights, loose strands.
    const h = (px, py, w, hh, color) => p(mx(px, w), py + upper + hairLag, w, hh, color);
    h(4, 0, 8, 1, OUTLINE);
    h(2, 1, 12, 6, OUTLINE);
    h(5, 1, 6, 1, BASE.hair);
    h(3, 2, 10, 4, BASE.hair);
    if (back) {
      h(3, 7, 10, 3, OUTLINE);
      h(4, 7, 8, 4, BASE.hair);
      h(4, 10, 8, 1, BASE.hairMid);
      h(6, 3, 4, 1, BASE.hairLight);
      h(4, 5, 3, 1, BASE.hairMid);
      h(9, 6, 3, 1, BASE.hairLight);
      h(7, 8, 2, 1, BASE.hairMid);
    } else {
      h(4, 7, 1, 2, BASE.hair);
      h(11, 7, 1, 2, BASE.hair);
      h(4, 4, 8, 2, BASE.hair);
      h(4, 5, 3, 1, BASE.hairMid);
      h(9, 5, 3, 1, BASE.hair);
      h(10, 6, 1, 1, BASE.hair);
      h(7, 5, 1, 1, BASE.hair);
      h(6, 6, 1, 1, BASE.hairMid);
      h(5, 2, 3, 1, BASE.hairLight);
      h(9, 3, 2, 1, BASE.hairLight);
      h(3, 4, 1, 2, BASE.hairMid);
      h(12, 2, 2, 1, BASE.hairLight);
    }
  };

  // Side view facing left; the right-facing view is this one mirrored.
  const drawSide = (p, k, opts) => {
    const { upper, hairLag, armLeft, armRight, legLeft, legRight, swing } = opts;
    const u = (px, py, w, h, color) => p(px, py + upper, w, h, color);

    // Back leg then front leg, each with its own outline.
    [[8 - swing, legRight], [5 + swing, legLeft]].forEach(([lx, lift]) => {
      const bottom = 22 - lift;
      const pantsEnd = k.shorts ? 21 : bottom;
      p(lx - 1, 18, 5, 6 - lift, OUTLINE);
      p(lx, 19, 3, pantsEnd - 19, k.pants);
      if (k.shorts) {
        p(lx, pantsEnd, 3, bottom - pantsEnd, BASE.skin);
        p(lx, 19, 1, 2, k.stripe);
      }
      p(lx - 1, bottom, 4, 2, BASE.shoe);
      p(lx - 1, bottom + 1, 4, 1, BASE.shoeShade);
    });

    // Torso.
    u(4, 12, 9, 7, OUTLINE);
    u(5, 13, 7, 6, k.top);
    u(10, 13, 2, 6, k.topShade);
    u(5, 13, 5, 1, k.topLight);
    if (k.newyork) {
      [[6, 13], [7, 14], [8, 15], [9, 16], [10, 17]].forEach(([sx, sy]) => u(sx, sy, 1, 1, "#8a9099"));
      u(5, 13, 1, 3, "#3d8bff");
      u(10, 16, 4, 4, OUTLINE);
      u(11, 17, 2, 2, "#9aa0a9");
    }

    // Near arm swinging across the torso.
    const armShift = armLeft;
    u(6, 12 + armShift, 4, 7, OUTLINE);
    u(7, 13 + armShift, 2, 2, k.top);
    if (k.cuff) {
      u(7, 13 + armShift, 2, 1, k.cuff);
    }
    u(7, 15 + armShift, 2, 3, BASE.skin);
    u(7, 17 + armShift, 2, 1, BASE.skinShade);
    void armRight;

    // Head: nose pointing left.
    u(4, 3, 9, 10, OUTLINE);
    u(5, 4, 7, 8, BASE.skin);
    u(3, 8, 2, 3, OUTLINE);
    u(4, 9, 1, 2, BASE.skin);
    u(7, 12, 2, 1, BASE.skinShade);
    u(5, 6, 3, 1, BASE.brow);
    u(6, 7, 2, 2, BASE.eye);
    u(6, 7, 1, 1, "#ffffff");
    u(5, 11, 1, 1, BASE.mouth);
    u(4, 10, 1, 1, BASE.nose);
    u(9, 8, 2, 2, BASE.skinShade);

    const h = (px, py, w, hh, color) => p(px, py + upper + hairLag, w, hh, color);
    h(4, 0, 8, 1, OUTLINE);
    h(3, 1, 10, 6, OUTLINE);
    h(5, 1, 6, 1, BASE.hair);
    h(4, 2, 9, 5, BASE.hair);
    h(5, 4, 4, 2, BASE.hair);
    h(5, 5, 2, 1, BASE.hairMid);
    h(9, 7, 3, 3, BASE.hair);
    h(10, 9, 2, 2, BASE.hairMid);
    h(6, 2, 3, 1, BASE.hairLight);
    h(10, 3, 2, 1, BASE.hairLight);
    h(11, 6, 1, 1, BASE.hairLight);
  };

  const draw = (context, x, y, character, now, skinIndex = 0) => {
    const k = SKINS[clampSkin(skinIndex)];
    const moving = Boolean(character.moving);
    const phase = moving ? Math.floor((character.walkTime || 0) * 12) % 4 : 0;
    const swing = [-1, 0, 1, 0][phase];
    // Walking bounces the body; idling breathes slowly.
    const upper = moving ? (phase % 2 === 1 ? -1 : 0) : (Math.sin(now * 0.003) > 0.25 ? 1 : 0);
    const hairLag = moving && phase % 2 === 1 ? 1 : 0;
    const opts = {
      upper,
      hairLag,
      swing,
      armLeft: moving ? swing : 0,
      armRight: moving ? -swing : 0,
      legLeft: moving && phase === 1 ? 1 : 0,
      legRight: moving && phase === 3 ? 1 : 0
    };

    const p = (px, py, w, h, color) => {
      context.fillStyle = color;
      context.fillRect(x + px, y + py, w, h);
    };

    if (character.facing === "up" || character.facing === "down") {
      drawFacing(p, k, character.facing === "up", opts);
      return;
    }

    context.save();
    if (character.facing === "right") {
      context.translate(x * 2 + 16, 0);
      context.scale(-1, 1);
    }
    drawSide(p, k, opts);
    context.restore();
  };

  window.AdaPlayerSprite = Object.freeze({ draw, skins: SKINS, clampSkin });
})();
