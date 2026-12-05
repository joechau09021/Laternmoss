import { H, W, buffer, hash, rgb, shade } from "./px.js";

const N0 = rgb(7, 6, 14);
const N1 = rgb(16, 14, 28);
const N2 = rgb(28, 24, 52);
const N3 = rgb(48, 42, 86);
const SNOW = rgb(236, 234, 248);
const SNOW2 = rgb(196, 194, 220);
const SNOW3 = rgb(132, 130, 164);
const P0 = rgb(16, 32, 30);
const P1 = rgb(26, 52, 46);
const P2 = rgb(42, 86, 70);
const P3 = rgb(92, 150, 116);
const BARK = rgb(58, 40, 34);
const STONE = rgb(62, 58, 92);
const STONE2 = rgb(92, 86, 128);
const ROAD = rgb(22, 24, 40);
const ROAD2 = rgb(40, 46, 70);
const WARM = rgb(240, 196, 120);
const WARM2 = rgb(214, 132, 58);
const LAMP = rgb(255, 236, 190);
const WOOD = rgb(48, 30, 24);
const WOOD2 = rgb(86, 52, 38);
const WOOD3 = rgb(138, 86, 60);
const INK = rgb(16, 12, 18);
const FOX = rgb(196, 90, 56);
const FOX2 = rgb(240, 208, 176);
const BERRY = rgb(176, 96, 120);

export const LAYOUT = {
  w: W,
  h: H,
  hole: { x: 46, y: 34, w: 708, h: 262 },
};

function tri(p, ax, ay, hw, hh, c1, c2) {
  for (let row = 0; row < hh; row++) {
    const half = Math.max(1, Math.round(hw * (row / hh)));
    const y = (ay + row) | 0;
    for (let x = -half; x <= half; x++) {
      const edge = Math.abs(x) >= half - 1;
      const speck = (hash(ax + x, y) & 3) === 0;
      p.dot(ax + x, y, edge || speck ? c2 : c1);
    }
  }
}

function pine(p, x, y, h) {
  p.rect(x - 2, y - h * 0.2, 4, h * 0.22, BARK);
  p.rect(x - 1, y - h * 0.2, 1, h * 0.22, shade(BARK, 1.4));
  const layers = 7;
  for (let i = 0; i < layers; i++) {
    const apex = y - h * 0.96 + i * (h * 0.11);
    const hw = 5 + (layers - i) * (h * 0.045);
    tri(p, x, apex, hw, h * 0.2, i % 2 ? P2 : P1, P0);
    for (let s = -hw * 0.4; s < hw * 0.85; s += 2) {
      if ((hash(x + s, i) & 3) === 0) p.dot(x + s, apex + 1, SNOW);
    }
    p.dot(x + hw * 0.35, apex + 2, SNOW);
    p.dot(x + hw * 0.55, apex + 3, SNOW2);
  }
  p.dot(x, y - h * 0.96, SNOW);
}

function shrub(p, x, y) {
  for (let i = 0; i < 18; i++) {
    const ox = ((hash(x, i) % 11) - 5);
    const oy = (hash(i, y) % 7);
    const c = i % 5 === 0 ? BERRY : i % 2 ? P2 : P1;
    p.dot(x + ox, y - oy, c);
    p.dot(x + ox + 1, y - oy, shade(c, 0.8));
  }
  p.dot(x - 2, y - 6, SNOW);
  p.dot(x + 3, y - 5, SNOW);
}

function rock(p, x, y, w) {
  for (let row = 0; row < 8; row++) {
    const inset = row < 2 ? 2 : 0;
    for (let col = inset; col < w - inset; col++) {
      const n = hash(x + col, y + row) & 7;
      const c = n === 0 ? SNOW : n < 3 ? STONE2 : STONE;
      p.dot(x + col, y + row, c);
    }
  }
}

function lantern(p, x, y, h) {
  p.rect(x, y - h, 2, h, WOOD2);
  p.rect(x - 4, y - h - 8, 10, 8, WARM2);
  p.rect(x - 3, y - h - 7, 8, 6, LAMP);
  p.rect(x - 2, y - h - 6, 3, 3, rgb(255, 250, 230));
  p.dot(x - 5, y - h - 4, WARM);
  p.disc(x, y - 2, 10, rgb(240, 190, 100, 40), true);
}

function owl(p, x, y) {
  p.disc(x, y, 5, rgb(54, 48, 78));
  p.dot(x - 3, y - 4, rgb(54, 48, 78));
  p.dot(x + 3, y - 4, rgb(54, 48, 78));
  p.dot(x - 2, y - 1, LAMP);
  p.dot(x + 1, y - 1, LAMP);
  p.dot(x - 2, y, INK);
  p.dot(x + 1, y, INK);
  p.rect(x - 1, y + 3, 2, 3, rgb(54, 48, 78));
}

function fox(p, x, y) {
  p.rect(x, y, 16, 6, FOX);
  p.rect(x + 2, y + 1, 6, 3, FOX2);
  p.rect(x + 12, y - 1, 6, 5, FOX);
  p.dot(x + 15, y, INK);
  p.dot(x + 14, y - 2, FOX);
  p.dot(x + 16, y - 2, FOX);
  p.rect(x - 8, y + 1, 8, 3, FOX);
  p.dot(x - 8, y, SNOW);
  p.rect(x + 2, y + 6, 2, 3, FOX);
  p.rect(x + 8, y + 6, 2, 3, FOX);
}

function skyline(p) {
  const blocks = [
    [250, 36],
    [270, 52],
    [292, 28],
    [310, 44],
    [470, 40],
    [490, 58],
    [512, 30],
    [530, 46],
  ];
  for (const [x, h] of blocks) {
    const top = 118 - h;
    p.rect(x, top, 16, h, rgb(22, 16, 44));
    for (let wy = top + 4; wy < 114; wy += 5) {
      for (let wx = x + 2; wx < x + 14; wx += 4) {
        const lit = (hash(wx, wy) & 3) !== 0;
        p.dot(wx, wy, lit ? ((hash(wx, wy) & 1) ? WARM : rgb(230, 110, 150)) : rgb(10, 8, 22));
      }
    }
  }
}

function gate(p) {
  const cx = 400;
  const top = 78;
  const base = 196;
  for (let y = top; y < base; y++) {
    for (const side of [-46, 40]) {
      const n = hash(side, y) & 7;
      const c = n === 0 ? SNOW : n < 2 ? STONE2 : STONE;
      p.rect(cx + side, y, 14, 1, c);
      if (y % 7 === 0) p.rect(cx + side, y, 14, 1, shade(STONE, 0.7));
    }
  }
  for (let x = -46; x <= 54; x++) {
    const n = hash(x, top) & 5;
    p.rect(cx + x, top, 1, 12, n === 0 ? SNOW : STONE2);
    p.dot(cx + x, top, SNOW);
  }
  for (let a = 0; a < 54; a++) {
    const t = a / 54;
    const archX = cx - 32 + t * 64;
    const archY = top + 8 + Math.sin(t * Math.PI) * -26;
    p.disc(archX, archY, 3, (hash(a, 3) & 2) ? STONE2 : STONE);
    if (a % 4 === 0) p.dot(archX, archY - 2, SNOW);
  }
  for (let i = -20; i <= 20; i += 5) {
    p.rect(cx + i, top + 10, 1, 6 + (hash(i, 9) % 4), SNOW2);
  }
  for (let i = 0; i < 10; i++) p.dot(cx, top + 16 + i, rgb(90, 78, 60));
  p.rect(cx - 5, top + 26, 11, 3, rgb(90, 70, 48));
  p.rect(cx - 4, top + 29, 9, 8, rgb(255, 214, 120));
  p.rect(cx - 3, top + 30, 7, 6, rgb(255, 244, 210));
  p.rect(cx - 5, top + 37, 11, 2, rgb(90, 70, 48));
  owl(p, cx - 58, top + 18);
}

function road(p) {
  for (let y = 168; y < 292; y++) {
    const t = (y - 168) / (292 - 168);
    const half = 22 + t * 210;
    const center = 400 + t * 18;
    const left = center - half;
    const right = center + half;
    for (let x = 0; x < W; x++) {
      if (x < left - 18 || x > right + 18) {
        const n = hash(x, y);
        const cap = (n % 17) === 0;
        p.dot(x, y, cap ? SNOW : (n & 3) === 0 ? SNOW3 : SNOW2);
      } else if (x < left || x > right) {
        const n = hash(x, y + 4);
        p.dot(x, y, (n & 2) ? SNOW : rgb(170, 176, 198));
      } else {
        const n = hash(x >> 1, y >> 1);
        let c = (n & 7) === 0 ? ROAD2 : ROAD;
        const dash = Math.abs(x - center) < 1 + t && (Math.floor(y + t * 20) % 10) < 4;
        if (dash) c = rgb(214, 196, 140);
        if (Math.abs(x - (left + 6)) < 1 || Math.abs(x - (right - 6)) < 1) c = rgb(90, 70, 60);
        if ((y + x) % 23 === 0) c = rgb(70, 78, 104);
        p.dot(x, y, c);
      }
    }
  }
}

function mountains(p) {
  const ridges = [
    [0, 150, 40],
    [80, 132, 70],
    [180, 146, 50],
    [520, 140, 64],
    [640, 128, 80],
    [740, 148, 46],
  ];
  for (const [x0, peak, w] of ridges) {
    for (let x = 0; x < w; x++) {
      const k = Math.abs(x - w / 2) / (w / 2);
      const top = peak + k * k * 28;
      for (let y = top; y < 176; y++) {
        const snowLine = top + 6 + (hash(x, 2) % 3);
        const c = y < snowLine ? SNOW : (hash(x, y) & 3) === 0 ? N3 : rgb(36, 30, 64);
        p.dot(x0 + x, y, c);
      }
    }
  }
}

function interior(p) {
  const hole = LAYOUT.hole;
  p.rect(0, 0, W, H, rgb(0, 0, 0, 0));
  const beam = (x, y, w, h, vertical) => {
    p.rect(x, y, w, h, WOOD);
    const grain = vertical ? 5 : 7;
    for (let i = 4; i < (vertical ? h : w); i += grain) {
      if (vertical) p.rect(x, y + i, w, 1, (hash(x, i) & 1) ? WOOD2 : shade(WOOD, 0.75));
      else p.rect(x + i, y, 1, h, (hash(i, y) & 1) ? WOOD2 : shade(WOOD, 0.75));
    }
    p.rect(x, y, vertical ? 2 : w, vertical ? h : 2, WOOD3);
  };
  beam(0, 0, W, hole.y, false);
  beam(0, 0, hole.x, H, true);
  beam(hole.x + hole.w, 0, W - hole.x - hole.w, H, true);
  beam(0, hole.y + hole.h, W, H - hole.y - hole.h, false);

  for (let x = hole.x; x < hole.x + hole.w; x += 3) {
    if ((hash(x, 9) % 5) === 0) p.rect(x, hole.y - 1, 1, 3 + (hash(x, 3) % 4), SNOW2);
  }

  const sill = hole.y + hole.h;
  for (let y = sill; y < H; y++) {
    for (let x = hole.x; x < hole.x + hole.w; x++) {
      const plank = Math.floor((y - sill) / 10);
      const grain = hash(x >> 2, plank);
      let c = (grain & 3) === 0 ? WOOD2 : WOOD;
      if ((y - sill) % 10 === 0) c = shade(WOOD, 0.65);
      if ((grain % 29) === 0) c = WOOD3;
      p.dot(x, y, c);
    }
  }

  p.rect(hole.x + 18, sill + 18, 16, 28, rgb(92, 70, 40));
  p.rect(hole.x + 22, sill + 8, 8, 14, rgb(120, 92, 48));
  p.disc(hole.x + 26, sill + 6, 7, LAMP);
  p.disc(hole.x + 26, sill + 6, 4, rgb(255, 250, 230));
  p.disc(hole.x + 40, sill + 28, 22, rgb(240, 190, 110, 42), true);

  p.rect(hole.x + 78, sill + 28, 34, 22, rgb(232, 220, 196));
  for (let i = 0; i < 4; i++) p.rect(hole.x + 82, sill + 32 + i * 4, 24, 1, rgb(120, 96, 80));
  p.rect(hole.x + 120, sill + 36, 16, 12, rgb(70, 96, 110));
  p.rect(hole.x + 123, sill + 32, 10, 4, rgb(200, 210, 214));
  p.rect(hole.x + 126, sill + 39, 4, 6, rgb(40, 50, 60));

  p.rect(hole.x + hole.w - 92, sill + 22, 46, 28, shade(WOOD, 0.8));
  p.rect(hole.x + hole.w - 88, sill + 26, 38, 8, rgb(40, 70, 48));
  p.rect(hole.x + hole.w - 86, sill + 18, 8, 6, rgb(180, 60, 54));

  for (let i = 0; i < 5; i++) {
    p.rect(hole.x + 8, hole.y + 18 + i * 16, 22, 12, rgb(226, 214, 190));
    p.rect(hole.x + 11, hole.y + 22 + i * 16, 14, 1, rgb(90, 70, 60));
  }
  p.rect(W - hole.x - 10, hole.y + 24, 8, 20, rgb(120, 40, 36));
  p.rect(W - 70, sill + 8, 28, 18, rgb(28, 32, 48));
  p.rect(W - 66, sill + 12, 20, 10, rgb(70, 140, 170));
  p.dot(W - 48, sill + 14, rgb(220, 60, 50));

  for (let i = 0; i < 14; i++) p.dot(hole.x + 30 + (hash(i, 8) % 80), hole.y + 20 + (hash(8, i) % 40), rgb(255, 255, 255, 90));
}

export function paintLayers() {
  const world = buffer(W, H);
  for (let y = 0; y < H; y++) {
    const t = y / 180;
    const c = y < 180 ? mixSafe(N0, N2, Math.min(1, t)) : rgb(150, 156, 176);
    world.rect(0, y, W, 1, c);
  }
  for (let i = 0; i < 80; i++) {
    const x = hash(i, 1) % W;
    const y = hash(1, i) % 150;
    world.dot(x, y, (hash(i, i) & 3) === 0 ? SNOW : rgb(210, 206, 230));
    if ((hash(i, 4) & 7) === 0) {
      world.dot(x - 1, y, rgb(210, 206, 230, 180));
      world.dot(x + 1, y, rgb(210, 206, 230, 180));
    }
  }
  world.disc(640, 42, 11, rgb(232, 228, 214));
  world.disc(644, 40, 10, N0);
  skyline(world);
  mountains(world);
  road(world);
  gate(world);
  pine(world, 120, 210, 120);
  pine(world, 168, 198, 86);
  pine(world, 250, 188, 64);
  pine(world, 560, 192, 78);
  pine(world, 630, 206, 110);
  pine(world, 700, 198, 90);
  rock(world, 150, 230, 16);
  rock(world, 600, 240, 22);
  shrub(world, 188, 236);
  shrub(world, 640, 248);
  shrub(world, 210, 250);
  lantern(world, 214, 250, 36);
  lantern(world, 300, 220, 28);
  fox(world, 642, 256);
  for (let i = 0; i < 8; i++) world.dot(620 + i * 4, 268 - (i % 3), rgb(90, 70, 70));

  const frame = buffer(W, H);
  interior(frame);
  return { world, frame };
}

function mixSafe(a, b, t) {
  const u = 1 - t;
  return rgb((a & 255) * u + (b & 255) * t, ((a >>> 8) & 255) * u + ((b >>> 8) & 255) * t, ((a >>> 16) & 255) * u + ((b >>> 16) & 255) * t);
}
