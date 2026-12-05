const { PALETTE, carBody, yard, playerHand, bill } = require("../scripts/shapes.js");

function moved(S, by) {
  const shift = (p) => [p[0] + by[0], p[1] + by[1], p[2] + by[2]];
  return new Proxy(S, {
    get(target, prop) {
      const fn = target[prop];
      if (prop === "box" || prop === "ball") return (c, ...rest) => fn.call(target, shift(c), ...rest);
      return typeof fn === "function" ? fn.bind(target) : fn;
    },
  });
}

module.exports = ({ makeBuilder, makeSculpt, KIT: K }) => ({
  id: "north-gate-preview",
  name: "North Gate window",
  seed: 7,
  build(seed) {
    const B = makeBuilder(seed, PALETTE);
    const S = K.sculpt(makeSculpt(B));
    yard(S);
    carBody(moved(S, [-0.25, 1.15, 0.05]), 6);
    bill(moved(S, [-0.12, 1.24, 0.05]), 15);
    playerHand(moved(S, [0.2, 1.02, -0.28]), 0.15);
    S.bake();
    return B.finish({
      cam: { target: [-0.12, 1.2, 0.04], dist: 1.15, yaw: Math.PI / 2, pitch: 0.02, fov: 0.78 },
      detail: 16,
      dither: 0.22,
      radius: 8,
      fog: { c: 0, start: 12, max: 0.72 },
    });
  },
});
