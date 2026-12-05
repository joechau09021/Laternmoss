import { actor, bills, closedHand, openHand } from "./actors.js";
import { blit, rgb } from "./px.js";
import { LAYOUT, paintLayers } from "./scenery.js";

const layers = paintLayers();
const handOpen = openHand();
const handClosed = closedHand();
const billCache = new Map();
const SNOW = rgb(244, 242, 252);
const flakes = Array.from({ length: 110 }, (_, i) => ({
  x: (i * 73) % LAYOUT.hole.w,
  y: (i * 41) % LAYOUT.hole.h,
  v: 18 + (i % 5) * 7,
  drift: (i % 7) - 3,
  big: i % 4 === 0,
}));

const smooth = (t) => t * t * (3 - 2 * t);

function stack(amount) {
  if (!billCache.has(amount)) billCache.set(amount, bills(amount));
  return billCache.get(amount);
}

function project(car) {
  const far = -18;
  const near = 0.05;
  const u = Math.max(0, Math.min(1, (car.z - far) / (near - far)));
  const along = Math.pow(u, 3.2);
  const s = 0.2 + along * 1.0;
  const past = Math.max(0, car.z - near);
  const base = 150 + along * 166 + past * 48;
  const x = 400 + (car.x + 0.22) * 110 * s + past * 50;
  return { x, y: base, s: s + Math.min(0.25, past * 0.06), u };
}

function lerp(a, b, t) {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function handAt(state, meet) {
  const rest = { x: 560, y: 368 };
  const till = { x: 690, y: 352 };
  const t = state.modeT;
  if (state.mode === "reach") {
    const u = smooth(Math.min(1, t / 0.7));
    return { ...lerp(rest, meet, u), closed: u > 0.82 };
  }
  if (state.mode === "read") return { ...meet, closed: true };
  if (state.mode === "toTill") {
    const u = smooth(Math.min(1, t / 0.45));
    return { ...lerp(meet, till, u), closed: true };
  }
  if (state.mode === "giveback") {
    const from = state.giveFromTill ? till : meet;
    const u = smooth(Math.min(1, t / 0.55));
    return { ...lerp(from, meet, u), closed: true };
  }
  if (state.mode === "home") {
    const from = state.homeFrom === "till" ? till : meet;
    const u = smooth(Math.min(1, t / 0.35));
    return { ...lerp(from, rest, u), closed: false };
  }
  return { ...rest, closed: false };
}

function blink(dst, sprite, dx, dy, scale, on) {
  if (!on) return;
  for (const eye of sprite.eyes) {
    const x = Math.round(dx + eye.x * scale);
    const y = Math.round(dy + eye.y * scale);
    dst.rect(x, y, Math.max(2, scale * 3), Math.max(1, scale), rgb(236, 186, 150));
  }
}

export function renderScene(ctx, state) {
  const dst = {
    w: layers.world.w,
    h: layers.world.h,
    pix: new Uint32Array(layers.world.pix),
    rect(x, y, w, h, c) {
      for (let yy = 0; yy < h; yy++) {
        for (let xx = 0; xx < w; xx++) this.dot(x + xx, y + yy, c);
      }
    },
    dot(x, y, c) {
      x |= 0;
      y |= 0;
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
      this.pix[y * this.w + x] = c;
    },
  };
  const hole = LAYOUT.hole;
  const ordered = state.cars.slice().sort((a, b) => a.z - b.z);
  let meet = { x: 470, y: 330 };
  const shake = state.shake > 0 ? (Math.random() < 0.5 ? -2 : 2) : 0;

  for (const car of ordered) {
    const sprite = actor(car.kind, car.paint);
    const at = project(car);
    const dx = at.x - (sprite.w * at.s) / 2 + shake;
    const dy = at.y - sprite.h * at.s;
    blit(dst, sprite, dx, dy, at.s, hole);
    const near = car === state.focus;
    blink(dst, sprite, dx, dy, at.s, near && state.time % 4 > 3.82);
    if (near) {
      meet = {
        x: dx + sprite.offer.x * at.s,
        y: dy + sprite.offer.y * at.s,
      };
      dst.rect(Math.round(at.x - 18), Math.round(at.y + 4), 10, 4, rgb(255, 236, 180, 180));
    }
  }

  const holeRight = hole.x + hole.w;
  const holeBottom = hole.y + hole.h;
  for (const flake of flakes) {
    const x = hole.x + ((flake.x + state.time * flake.drift * 8) % hole.w);
    const y = hole.y + ((flake.y + state.time * flake.v) % hole.h);
    if (x < hole.x || x >= holeRight || y < hole.y || y >= holeBottom) continue;
    dst.dot(x, y, SNOW);
    if (flake.big) dst.dot(x + 1, y, SNOW);
  }

  const armY = 146 - state.gate * 36;
  for (let i = 0; i < 120; i++) {
    const stripe = Math.floor(i / 8) % 2 ? rgb(214, 168, 64) : rgb(28, 24, 32);
    const x = 500 + i;
    const y = armY + Math.round((1 - state.gate) * i * 0.05);
    dst.dot(x, y, stripe);
    dst.dot(x, y + 1, stripe);
    dst.dot(x, y + 2, stripe);
  }
  dst.rect(496, 132, 8, 28, rgb(70, 66, 88));
  dst.dot(499, 136, state.gate > 0.5 ? rgb(80, 190, 110) : rgb(190, 64, 58));

  blit(dst, layers.frame, 0, 0, 1);

  if (state.till > 0) {
    blit(dst, stack(state.till * 8), 660, 318, 0.7);
  }

  const pose = handAt(state, meet);
  const hand = pose.closed ? handClosed : handOpen;
  blit(dst, hand, pose.x + shake, pose.y, 1);
  const showMoney = state.held || (state.focus && (state.mode === "free" || state.mode === "reach"));
  if (showMoney) {
    const amount = state.held || state.focus.offer;
    const note = stack(amount);
    const nx = pose.closed ? pose.x - 6 : meet.x - 8;
    const ny = pose.closed ? pose.y - note.h + 8 : meet.y - note.h + 6;
    blit(dst, note, nx, ny, 1);
  }

  const bytes = new Uint8ClampedArray(dst.pix.buffer);
  ctx.putImageData(new ImageData(bytes, dst.w, dst.h), 0, 0);
}
