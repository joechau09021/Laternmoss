import { writeFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const studio = require("@shapeshift-labs/ink-studio");
const { makeBuilder, makeSculpt, KIT: K } = studio.load();
const shapes = require("./shapes.js");

function bake(name, draw) {
  const B = makeBuilder(7, shapes.PALETTE);
  const S = K.sculpt(makeSculpt(B));
  draw(S);
  S.bake();
  const world = B.finish({
    cam: { target: [0, 0.4, 0], dist: 6, yaw: 0.6, pitch: 0.25 },
    detail: 14,
    dither: 0.25,
    radius: 8,
  });
  const data = Buffer.from(world.data.buffer, world.data.byteOffset, world.count * 16 * 4);
  console.log(name, world.count);
  return { count: world.count, b64: data.toString("base64") };
}

const prototypes = {
  yard: bake("yard", shapes.yard),
  car: bake("car", (S) => shapes.carBody(S, shapes.I.red)),
  van: bake("van", shapes.vanBody),
  truck: bake("truck", shapes.truckBody),
  bike: bake("bike", shapes.bikeBody),
  handOpen: bake("handOpen", (S) => shapes.playerHand(S, 0.12)),
  handClosed: bake("handClosed", (S) => shapes.playerHand(S, 0.92)),
  barrier: bake("barrier", shapes.barrier),
  signal: bake("signal", shapes.signal),
  chip: bake("chip", shapes.chip),
};

for (const amount of shapes.amounts()) {
  prototypes[`bill${amount}`] = bake(`bill${amount}`, (S) => shapes.bill(S, amount));
}

mkdirSync(new URL("../public", import.meta.url), { recursive: true });
writeFileSync(
  new URL("../public/booth.json", import.meta.url),
  JSON.stringify({ palette: shapes.PALETTE, prototypes }),
);
console.log("wrote public/booth.json");
