import { buffer, rgb, shade } from "./px.js";

const INK = rgb(14, 10, 18);
const SKIN = rgb(236, 186, 150);
const SKIN2 = rgb(196, 132, 104);
const SKIN3 = rgb(140, 84, 66);
const GLASS = rgb(166, 206, 224);
const GLASS2 = rgb(54, 86, 112);
const TIRE = rgb(22, 20, 28);
const HUB = rgb(206, 208, 216);
const LAMP = rgb(255, 236, 186);
const METAL = rgb(176, 180, 196);
const SNOW = rgb(236, 234, 248);
const BILL = rgb(214, 228, 196);
const BILL2 = rgb(168, 190, 146);
const BILLINK = rgb(30, 48, 36);
const COIN = rgb(212, 176, 84);

const BODIES = [rgb(186, 64, 62), rgb(52, 104, 176), rgb(214, 132, 64), rgb(112, 72, 138)];
const COATS = [rgb(48, 40, 64), rgb(36, 58, 78), rgb(92, 48, 42), rgb(32, 48, 44)];

function wheel(p, x, y, r = 11) {
  p.disc(x, y, r, TIRE);
  p.disc(x, y, r - 4, rgb(48, 46, 58));
  p.disc(x, y, 3, HUB);
  p.dot(x - 1, y - r + 2, SNOW);
  p.dot(x + r - 3, y - 2, SNOW);
}

function face(p, x, y, hat, scarf) {
  p.rect(x, y + 4, 16, 14, SKIN);
  p.rect(x + 1, y + 8, 4, 3, INK);
  p.rect(x + 9, y + 8, 4, 3, INK);
  p.dot(x + 2, y + 9, SNOW);
  p.dot(x + 10, y + 9, SNOW);
  p.rect(x + 6, y + 13, 3, 2, SKIN2);
  p.rect(x + 7, y + 15, 4, 1, SKIN3);
  p.rect(x - 1, y, 18, 6, hat);
  p.rect(x - 2, y + 4, 20, 3, shade(hat, 0.75));
  p.rect(x + 12, y + 14, 8, 4, scarf);
  p.rect(x + 16, y + 16, 3, 6, scarf);
}

function arm(p, x, y, coat) {
  p.rect(x, y, 9, 28, coat);
  p.rect(x + 1, y, 3, 28, shade(coat, 1.35));
  p.rect(x - 1, y + 24, 16, 9, SKIN);
  p.rect(x - 1, y + 31, 3, 6, SKIN);
  p.rect(x + 3, y + 32, 3, 7, SKIN);
  p.rect(x + 7, y + 31, 3, 6, SKIN);
  p.rect(x + 11, y + 28, 4, 5, SKIN2);
  p.dot(x + 1, y + 36, SKIN3);
  p.dot(x + 5, y + 38, SKIN3);
  p.dot(x + 9, y + 36, SKIN3);
}

function lights(p, x, y) {
  p.rect(x, y, 12, 8, rgb(90, 70, 40));
  p.rect(x + 1, y + 1, 10, 6, LAMP);
  p.rect(x + 3, y + 2, 4, 3, rgb(255, 252, 236));
}

export function vehicleSprite(kind, paint) {
  const body = BODIES[paint % BODIES.length];
  const dark = shade(body, 0.62);
  const light = shade(body, 1.28);
  const coat = COATS[paint % COATS.length];
  const hat = kind === "bike" ? rgb(176, 48, 46) : kind === "van" ? rgb(36, 92, 70) : kind === "truck" ? rgb(36, 32, 52) : rgb(28, 26, 36);
  const scarf = kind === "bike" ? rgb(232, 196, 96) : kind === "truck" ? rgb(120, 48, 48) : rgb(150, 70, 78);
  const p = buffer(kind === "truck" ? 188 : kind === "bike" ? 132 : 164, kind === "truck" ? 132 : kind === "bike" ? 128 : 118);
  const offer = { x: 0, y: 0 };
  const eyes = [];

  if (kind === "bike") {
    wheel(p, 28, 96, 14);
    wheel(p, 100, 96, 14);
    p.rect(36, 78, 58, 3, METAL);
    p.rect(40, 70, 3, 22, METAL);
    p.rect(92, 62, 3, 28, METAL);
    p.rect(48, 86, 40, 3, dark);
    p.rect(78, 48, 22, 16, rgb(40, 44, 56));
    face(p, 62, 28, hat, scarf);
    eyes.push({ x: 65, y: 40 }, { x: 73, y: 40 });
    p.rect(58, 52, 22, 28, coat);
    p.rect(60, 54, 3, 20, shade(coat, 1.3));
    arm(p, 86, 58, coat);
    p.rect(48, 70, 8, 16, coat);
    offer.x = 90;
    offer.y = 100;
  } else if (kind === "van") {
    p.rect(18, 46, 128, 40, body);
    p.rect(18, 46, 128, 5, light);
    p.rect(18, 80, 128, 6, dark);
    p.rect(78, 22, 62, 28, shade(body, 0.8));
    p.rect(84, 26, 50, 18, GLASS);
    p.rect(86, 28, 22, 14, GLASS2);
    face(p, 98, 24, hat, scarf);
    eyes.push({ x: 101, y: 36 }, { x: 109, y: 36 });
    arm(p, 118, 40, coat);
    lights(p, 22, 58);
    p.rect(24, 70, 8, 5, rgb(150, 40, 36));
    wheel(p, 42, 88);
    wheel(p, 124, 88);
    p.rect(36, 34, 28, 16, rgb(48, 86, 62));
    p.dot(44, 40, rgb(220, 120, 140));
    p.dot(52, 44, rgb(240, 200, 90));
    p.rect(48, 78, 2, 14, shade(body, 0.5));
    p.dot(70, 64, METAL);
    offer.x = 122;
    offer.y = 82;
  } else if (kind === "truck") {
    p.rect(16, 58, 70, 36, body);
    p.rect(16, 58, 70, 4, light);
    p.rect(78, 36, 92, 58, shade(body, 0.72));
    p.rect(82, 40, 84, 4, light);
    for (let i = 0; i < 3; i++) p.rect(88 + i * 26, 48, 20, 16, rgb(70, 78, 96));
    p.rect(20, 28, 48, 32, dark);
    p.rect(24, 32, 40, 18, GLASS);
    face(p, 32, 26, hat, scarf);
    eyes.push({ x: 35, y: 38 }, { x: 43, y: 38 });
    p.rect(46, 36, 6, 8, METAL);
    arm(p, 52, 44, coat);
    lights(p, 18, 66);
    p.rect(18, 78, 10, 4, rgb(150, 40, 36));
    wheel(p, 40, 96, 13);
    wheel(p, 112, 100, 14);
    wheel(p, 142, 100, 14);
    p.rect(150, 30, 6, 16, rgb(70, 72, 80));
    p.disc(154, 28, 3, rgb(180, 180, 186));
    offer.x = 56;
    offer.y = 86;
  } else {
    p.rect(22, 48, 120, 34, body);
    p.rect(22, 48, 120, 5, light);
    p.rect(22, 76, 120, 6, dark);
    p.rect(58, 24, 70, 28, dark);
    p.rect(64, 28, 58, 18, GLASS);
    p.rect(92, 30, 26, 14, GLASS2);
    face(p, 100, 26, hat, scarf);
    eyes.push({ x: 103, y: 38 }, { x: 111, y: 38 });
    p.rect(78, 34, 8, 6, METAL);
    arm(p, 112, 42, coat);
    lights(p, 24, 58);
    p.rect(26, 72, 8, 4, rgb(160, 42, 40));
    wheel(p, 44, 84);
    wheel(p, 120, 84);
    p.rect(70, 50, 2, 28, shade(body, 0.55));
    p.rect(92, 62, 5, 3, METAL);
    p.rect(30, 52, 16, 3, SNOW);
    offer.x = 116;
    offer.y = 84;
  }

  return { ...p, offer, eyes, kind };
}

const cache = new Map();
export function actor(kind, paint) {
  const key = `${kind}:${paint}`;
  if (!cache.has(key)) cache.set(key, vehicleSprite(kind, paint));
  return cache.get(key);
}

export function openHand() {
  const p = buffer(78, 64);
  const sleeve = rgb(42, 48, 72);
  p.rect(36, 28, 40, 36, sleeve);
  p.rect(38, 30, 6, 30, shade(sleeve, 1.4));
  p.rect(46, 24, 8, 8, rgb(176, 140, 64));
  p.rect(8, 18, 34, 22, SKIN);
  p.rect(8, 18, 34, 4, shade(SKIN, 1.12));
  p.rect(8, 34, 34, 5, SKIN2);
  for (let i = 0; i < 4; i++) {
    p.rect(6 + i * 8, 4, 6, 16, i === 3 ? SKIN2 : SKIN);
    p.rect(6 + i * 8, 4, 6, 2, shade(SKIN, 1.15));
    p.dot(8 + i * 8, 6, SKIN3);
  }
  p.rect(40, 20, 8, 12, SKIN);
  p.rect(40, 16, 6, 6, SKIN2);
  return p;
}

export function closedHand() {
  const p = buffer(64, 52);
  const sleeve = rgb(42, 48, 72);
  p.rect(28, 18, 34, 34, sleeve);
  p.rect(30, 20, 5, 28, shade(sleeve, 1.4));
  p.rect(34, 16, 8, 6, rgb(176, 140, 64));
  p.disc(22, 20, 14, SKIN);
  p.disc(20, 18, 8, shade(SKIN, 1.08));
  p.rect(8, 16, 8, 10, SKIN2);
  p.rect(14, 10, 16, 8, SKIN);
  p.dot(16, 12, SKIN3);
  p.dot(22, 12, SKIN3);
  p.dot(28, 13, SKIN3);
  return p;
}

export function bills(amount) {
  const notes = Math.max(1, Math.min(7, Math.round(amount / 8)));
  const p = buffer(36, 16 + notes * 4);
  for (let i = 0; i < notes; i++) {
    const y = p.h - 12 - i * 4;
    const c = i % 2 ? BILL : BILL2;
    p.rect(2, y, 30, 11, c);
    p.rect(2, y, 30, 1, shade(c, 1.15));
    p.rect(2, y + 10, 30, 1, shade(c, 0.75));
    p.rect(5, y + 2, 8, 7, BILLINK);
    p.rect(16, y + 3, 12, 2, shade(c, 0.7));
    p.rect(16, y + 6, 8, 2, shade(c, 0.7));
  }
  if (amount <= 10 && amount % 5 === 0) {
    p.disc(18, p.h - 8, 6, COIN);
    p.disc(18, p.h - 8, 3, shade(COIN, 1.2));
  }
  return p;
}
