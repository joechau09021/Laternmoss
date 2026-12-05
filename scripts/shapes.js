/** Shared Ink Studio solids for the North Gate toll window. */

const FONT = {
  0: "111101101101111",
  1: "110010010010111",
  2: "111001111100111",
  3: "111001111001111",
  4: "101101111001001",
  5: "111100111001111",
  6: "111100111101111",
  7: "111001001001001",
  8: "111101111101111",
  9: "111101111001111",
  $: "010111010111010",
};

const PALETTE = [
  0x141820, 0x323840, 0xd6b15a, 0x4a3424, 0xa56b32, 0xe4d2b0,
  0xd24b45, 0x3c6eae, 0x3f6d48, 0xd4843a, 0xb7c9d4, 0xe2b08a,
  0x2a3a52, 0xd7e7a4, 0x173417, 0x1c1c1c, 0xd9d3c6, 0xf4f1ea,
  0x1d4630, 0x6e9a52, 0xf0d78a, 0xf7f4ee, 0xc4483a, 0xf3ead8,
];

const I = {
  night: 0, asphalt: 1, yellow: 2, wood: 3, timber: 4, cream: 5,
  red: 6, blue: 7, green: 8, orange: 9, glass: 10, skin: 11,
  sleeve: 12, bill: 13, ink: 14, wheel: 15, metal: 16, light: 17,
  tree: 18, leaf: 19, lamp: 20, moon: 21, barRed: 22, barCream: 23,
};

const mat = (index) => ({ r: [index] });

function hand(S, at, dir, skin, sleeve, curl) {
  const x = dir;
  const palm = [at[0] + x * 0.07, at[1], at[2]];
  S.box(palm, [0.075, 0.022, 0.055], mat(skin), { res: 0.05, rd: 0.012 });
  for (let i = 0; i < 4; i++) {
    const z = at[2] - 0.04 + i * 0.026;
    const lift = curl * 0.035;
    const reach = 0.07 * (1 - curl * 0.45);
    S.box(
      [at[0] + x * (0.13 + reach * 0.5), at[1] + lift, z],
      [reach * 0.5, 0.012, 0.01],
      mat(skin),
      { res: 0.04, rd: 0.008 },
    );
  }
  S.box(
    [at[0] + x * 0.05, at[1] - 0.01, at[2] + 0.055],
    [0.03, 0.012, 0.016],
    mat(skin),
    { res: 0.04, rd: 0.008 },
  );
  S.box(
    [at[0] - x * 0.16, at[1] - 0.01, at[2]],
    [0.14, 0.028, 0.04],
    mat(sleeve),
    { res: 0.05, rd: 0.01 },
  );
}

function wheels(S, xs, zs, y = -0.58) {
  for (const x of xs) {
    for (const z of zs) S.ball([x, y, z], 0.2, mat(I.wheel), { res: 0.18 });
  }
}

function stamp(S, text, origin, ink) {
  const pix = 0.052;
  let z = origin[2];
  const chars = [...text];
  const width = chars.reduce((sum, ch) => sum + (ch === " " ? 3 : 4) * pix, 0);
  z += width / 2;
  for (const ch of chars) {
    const spec = FONT[ch];
    if (!spec) {
      z -= 4 * pix;
      continue;
    }
    for (let i = 0; i < 15; i++) {
      if (spec[i] !== "1") continue;
      const col = i % 3;
      const row = (i / 3) | 0;
      S.box(
        [origin[0], origin[1] + (2 - row) * pix, z - (col + 0.5) * pix],
        [0.01, pix * 0.28, pix * 0.28],
        mat(ink),
        { res: 0.022 },
      );
    }
    z -= 4 * pix;
  }
}

function chip(S) {
  S.box([0, 0, 0], [0.01, 0.07, 0.11], mat(I.bill), { res: 0.03, rd: 0.008 });
}

function bill(S, amount) {
  const label = `$${amount}`;
  const width = [...label].length * 4 * 0.052;
  S.box([0, 0, 0], [0.012, 0.16, width * 0.58], mat(I.bill), { res: 0.14, rd: 0.012 });
  stamp(S, label, [0.014, 0.01, 0], I.ink);
}

function carBody(S, paint) {
  S.box([-1.15, -0.16, 0.15], [0.48, 0.28, 1.05], mat(paint), { res: 0.28, rd: 0.08 });
  S.box([-1.02, 0.2, -0.28], [0.38, 0.22, 0.62], mat(paint), { res: 0.28, rd: 0.06 });
  S.box([-0.72, 0.18, -0.88], [0.32, 0.14, 0.05], mat(I.glass), { res: 0.08 });
  S.box([-1.15, 0.02, 0.95], [0.46, 0.1, 0.38], mat(paint), { res: 0.16, rd: 0.05 });
  S.box([-1.55, 0.08, -0.15], [0.08, 0.16, 0.28], mat(I.light), { res: 0.05 });
  wheels(S, [-0.75, -1.55], [-0.65, 0.85]);
  S.ball([-0.95, 0.42, -0.2], 0.16, mat(I.skin), { res: 0.05 });
  hand(S, [0, 0, 0], 1, I.skin, I.sleeve, 0.15);
}

function vanBody(S) {
  S.box([-1.35, -0.05, 0.05], [0.55, 0.48, 1.25], mat(I.green), { res: 0.16, rd: 0.06 });
  S.box([-0.85, 0.15, -0.95], [0.4, 0.28, 0.08], mat(I.glass), { res: 0.05 });
  S.box([-1.7, 0.05, 1.05], [0.1, 0.12, 0.2], mat(I.light), { res: 0.05 });
  wheels(S, [-0.9, -1.75], [-0.85, 0.9], -0.62);
  S.ball([-1.05, 0.55, -0.35], 0.15, mat(I.skin), { res: 0.05 });
  hand(S, [0, 0, 0], 1, I.skin, I.sleeve, 0.15);
}

function truckBody(S) {
  S.box([-1.15, 0.05, -0.55], [0.58, 0.55, 0.7], mat(I.orange), { res: 0.16, rd: 0.05 });
  S.box([-1.55, 0.15, 0.85], [0.62, 0.5, 1.15], mat(I.cream), { res: 0.18, rd: 0.04 });
  S.box([-0.7, 0.22, -1.15], [0.4, 0.22, 0.06], mat(I.glass), { res: 0.05 });
  wheels(S, [-0.7, -1.7], [-1.0, 0.15, 1.5], -0.7);
  S.ball([-0.95, 0.62, -0.7], 0.15, mat(I.skin), { res: 0.05 });
  hand(S, [0, 0, 0], 1, I.skin, I.sleeve, 0.12);
}

function bikeBody(S) {
  S.box([-0.55, -0.15, 0], [0.08, 0.08, 0.55], mat(I.blue), { res: 0.12, rd: 0.03 });
  S.box([-0.35, 0.05, -0.15], [0.16, 0.28, 0.12], mat(I.sleeve), { res: 0.1 });
  S.ball([-0.35, 0.42, -0.15], 0.14, mat(I.skin), { res: 0.08 });
  S.ball([-0.15, -0.45, -0.45], 0.22, mat(I.wheel), { res: 0.14 });
  S.ball([-0.85, -0.45, 0.5], 0.22, mat(I.wheel), { res: 0.14 });
  hand(S, [0, 0, 0], 1, I.skin, I.sleeve, 0.2);
}

function yard(S) {
  S.box([-2.2, -0.04, 1], [6, 0.04, 8], mat(I.asphalt), { res: 1.5 });
  for (let z = -4; z <= 8; z += 2.4) {
    S.box([-1.85, 0.02, z], [0.08, 0.015, 0.36], mat(I.yellow), { res: 0.12 });
  }
  S.box([0.7, 0.38, 0.15], [0.45, 0.38, 1.15], mat(I.timber), { res: 0.22 });
  S.box([0.02, 0.4, 0.15], [0.06, 0.4, 1.2], mat(I.wood), { res: 0.2 });
  S.box([0.02, 1.72, 0.15], [0.08, 0.22, 1.25], mat(I.wood), { res: 0.2 });
  S.box([0.08, 1.15, -1.05], [0.1, 0.62, 0.08], mat(I.wood), { res: 0.16 });
  S.box([0.08, 1.15, 1.25], [0.1, 0.62, 0.08], mat(I.wood), { res: 0.16 });
  S.box([0.48, 0.82, 0.2], [0.22, 0.04, 0.4], mat(I.timber), { res: 0.12 });
  S.box([0.28, 1.48, -0.15], [0.03, 0.12, 0.22], mat(I.cream), { res: 0.08 });
  S.ball([-4.2, 5.2, -4], 0.85, mat(I.moon), { res: 0.28 });
  S.box([-4.4, 1.4, -3.2], [0.18, 1.4, 0.18], mat(I.tree), { res: 0.3 });
  S.ball([-4.4, 3.1, -3.2], 1.05, mat(I.leaf), { res: 0.35 });
  S.box([-4.8, 1.2, 4.2], [0.18, 1.2, 0.18], mat(I.tree), { res: 0.3 });
  S.ball([-4.8, 2.7, 4.2], 0.95, mat(I.leaf), { res: 0.35 });
  S.box([-0.15, 2.35, 2.1], [0.08, 0.4, 1.3], mat(I.wood), { res: 0.22 });
}

function playerHand(S, curl) {
  hand(S, [0, 0, 0], -1, I.skin, I.sleeve, curl);
  S.box([0.28, -0.04, 0.02], [0.12, 0.025, 0.03], mat(I.sleeve), { res: 0.025, rd: 0.01 });
}

function barrier(S) {
  for (let i = 0; i < 6; i++) {
    const x = -0.2 - i * 0.36;
    S.box([x, 0, 0], [0.16, 0.05, 0.05], mat(i % 2 ? I.barCream : I.barRed), { res: 0.08 });
  }
}

function signal(S) {
  S.box([0, -0.35, 0], [0.05, 0.35, 0.05], mat(I.wood), { res: 0.04 });
  S.ball([0, 0.08, 0], 0.1, mat(I.red), { res: 0.08 });
}

const FEES = { bike: 8, car: 15, van: 22, truck: 40 };

function amounts() {
  const found = new Set();
  for (const fee of Object.values(FEES)) {
    found.add(fee);
    for (const extra of [5, 10, 20]) found.add(fee + extra);
    for (const cut of [5, 10, 15, 20]) if (cut < fee) found.add(fee - cut);
  }
  found.add(FEES.car);
  return [...found].sort((a, b) => a - b);
}

module.exports = {
  PALETTE, I, mat, hand, bill, carBody, vanBody, truckBody, bikeBody,
  yard, playerHand, barrier, signal, stamp, chip, FEES, amounts,
};
