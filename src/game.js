import { createRenderer, createSplatInstances } from "@shapeshift-labs/ink-studio";
import { PixelLook } from "virtual:ink-bake";
import { judge } from "./judge.js";

const FEES = { bike: 8, car: 15, van: 22, truck: 40 };
const LABEL = { bike: "Bike", car: "Car", van: "Van", truck: "Truck" };
const KINDS = ["bike", "car", "van", "truck"];
const SERVE = [-0.22, 1.15, 0.05];
const GAP = 7.4;
const REST = [0.32, 0.96, -0.36];
const TILL = [0.46, 0.9, 0.22];
const BILL = [0.2, 0.18, 0];
const GRAB = [0.06, -0.02, 0.05];
const PAINTS = [
  null,
  { "#d24b45": "#3c6eae" },
  { "#d24b45": "#d4843a" },
  { "#d24b45": "#6e4b86" },
];

const smooth = (t) => t * t * (3 - 2 * t);

function yawMatrix(yaw) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return [c, 0, s, 0, 1, 0, -s, 0, c];
}

function zMatrix(angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [c, -s, 0, s, c, 0, 0, 0, 1];
}

function add(a, b) {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function lerp(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function decode(proto) {
  const bytes = Uint8Array.from(atob(proto.b64), (char) => char.charCodeAt(0));
  return { data: new Float32Array(bytes.buffer), count: proto.count };
}

function encounter(kind, exact) {
  const fee = FEES[kind];
  if (exact) return { fee, offer: fee, line: "First car. Exact fare." };
  const roll = Math.random();
  if (roll < 0.34) return { fee, offer: fee, line: "Exact. Count it if you like." };
  if (roll < 0.67) {
    const extra = [5, 10, 20][Math.floor(Math.random() * 3)];
    return { fee, offer: fee + extra, line: extra >= 20 ? "Big note. Count the change." : "A little over." };
  }
  if (kind === "truck" && Math.random() < 0.55) return { fee, offer: FEES.car, line: "Car price. Look at the truck." };
  const cuts = [5, 10, 15, 20].filter((cut) => cut < fee);
  const cut = cuts[Math.floor(Math.random() * cuts.length)] ?? 1;
  return { fee, offer: Math.max(1, fee - cut), line: "It's light. That's the whole stack." };
}

export async function createGame(canvas, hud) {
  const packed = await fetch("/booth.json").then((res) => {
    if (!res.ok) throw new Error("The baked booth is missing");
    return res.json();
  });
  const palette = packed.palette;
  const prototypes = {};
  for (const [name, proto] of Object.entries(packed.prototypes)) prototypes[name] = decode(proto);
  const yard = {
    ...prototypes.yard,
    pal: palette,
    bg: palette[0],
    dither: 0.22,
    radius: 8,
    cam: { target: [-0.18, 1.18, 0.04], dist: 1.28, yaw: Math.PI / 2, pitch: 0.04, fov: 0.76 },
    fog: { c: 0, start: 11, max: 0.75 },
  };

  const slots = [];
  for (const kind of KINDS) {
    for (let i = 0; i < 3; i++) slots.push({ id: `${kind}-${i}`, kind, car: null });
  }

  const renderer = createRenderer(canvas, { toolkit: { PixelLook }, resolve: "simple" });
  let instances = null;
  let instanceKey = "";
  let billShow = null;
  const handPose = { openAt: REST.slice(), closedAt: REST.slice(), closed: false };

  let started = false;
  let mode = "free";
  let modeT = 0;
  let time = 0;
  let held = 0;
  let verdict = null;
  let dealing = null;
  let from = REST.slice();
  let toastT = 0;
  let shake = 0;
  let collected = 0;
  let clean = 0;
  let misses = 0;
  let through = 0;
  let tillCount = 0;
  let gate = 0;
  const cars = [];

  function front() {
    return cars.filter((car) => car.phase === "queue" || car.phase === "ready").sort((a, b) => b.z - a.z)[0] ?? null;
  }

  function showBill(amount, position) {
    billShow = { amount, position };
  }

  function hideBills() {
    billShow = null;
  }

  function syncInstances() {
    const handTurn = yawMatrix(1.15);
    const list = [
      { id: "hand-open", prototype: "handOpen", position: handPose.openAt, rotation: handTurn, visible: !handPose.closed },
      { id: "hand-closed", prototype: "handClosed", position: handPose.closedAt, rotation: handTurn, visible: handPose.closed },
      { id: "barrier", prototype: "barrier", position: [-0.05, 0.98, 2.15], rotation: zMatrix(-1.15 * gate), visible: true },
      {
        id: "signal",
        prototype: "signal",
        position: [-0.05, 1.7, 1.55],
        palette: gate > 0.5 ? { "#d24b45": "#3faf62" } : {},
        visible: true,
      },
    ];
    for (const car of cars.filter((item) => item.z > -9)) {
      const yaw = car.phase === "ready" || car === dealing ? -0.45 : 0;
      list.push({
        id: car.slot,
        prototype: car.kind,
        position: [car.x, SERVE[1], car.z],
        rotation: yawMatrix(yaw),
        palette: car.paint ?? {},
        visible: true,
      });
    }
    if (billShow) {
      const id = `bill${billShow.amount}`;
      list.push({ id, prototype: id, position: billShow.position, visible: true });
    }
    for (let i = 0; i < 6; i++) {
      list.push({
        id: `chip-${i}`,
        prototype: "chip",
        position: [TILL[0], TILL[1] + i * 0.015, TILL[2]],
        visible: i < tillCount,
      });
    }
    const key = list.map((item) => item.id).join("|");
    if (key !== instanceKey) {
      instances = createSplatInstances(prototypes, list);
      instanceKey = key;
    } else {
      for (const item of list) {
        instances.update(item.id, {
          position: item.position,
          ...(item.rotation ? { rotation: item.rotation } : {}),
          palette: item.palette ?? {},
          visible: item.visible,
        });
      }
    }
  }

  function freeKind(prefer) {
    const free = KINDS.filter((kind) => slots.some((slot) => slot.kind === kind && !slot.car));
    if (!free.length) return null;
    if (prefer && free.includes(prefer)) return prefer;
    const roll = Math.random();
    const wanted = roll < 0.16 ? "bike" : roll < 0.52 ? "car" : roll < 0.78 ? "van" : "truck";
    return free.includes(wanted) ? wanted : free[Math.floor(Math.random() * free.length)];
  }

  function spawn(exact) {
    const kind = freeKind(exact ? "car" : null);
    const slot = kind && slots.find((item) => item.kind === kind && !item.car);
    if (!slot) return false;
    const deal = encounter(kind, exact);
    const lined = cars.filter((car) => car.phase === "queue" || car.phase === "ready");
    const lead = lined.reduce((z, car) => Math.min(z, car.z), SERVE[2]);
    const car = {
      ...deal,
      kind,
      slot: slot.id,
      phase: exact ? "ready" : "queue",
      z: exact ? SERVE[2] : lead - GAP,
      x: SERVE[0],
      speed: 0,
      paint: PAINTS[Math.floor(Math.random() * PAINTS.length)],
    };
    slot.car = car;
    cars.push(car);
    return true;
  }

  function release(ok) {
    if (!dealing) return;
    dealing.phase = ok ? "leave" : "reject";
    dealing.speed = ok ? 4.5 : 3.4;
    dealing = null;
    held = 0;
    hideBills();
  }

  function choose(action) {
    if (mode !== "read" || !dealing) return;
    verdict = judge(dealing.fee, dealing.offer, action);
    through += 1;
    if (verdict.ok) {
      clean += 1;
      collected += verdict.tillAdd;
      if (clean === 8) hud.shift.textContent = "Overtime. They keep coming.";
    } else {
      misses += 1;
      shake = 0.35;
    }
    hud.toast.textContent = `${verdict.title}. ${verdict.detail}`;
    hud.toast.classList.toggle("bad", !verdict.ok);
    toastT = 3.4;
    from = instances.get("hand-closed").position.slice();
    mode = verdict.tillAdd > 0 ? "toTill" : "giveback";
    modeT = 0;
  }

  function take() {
    const car = front();
    if (!started || mode !== "free" || !car || car.phase !== "ready") return;
    dealing = car;
    held = 0;
    from = REST.slice();
    mode = "reach";
    modeT = 0;
  }

  function syncHud() {
    const car = dealing ?? front();
    hud.collected.textContent = `$${collected}`;
    hud.clean.textContent = String(clean);
    hud.misses.textContent = String(misses);
    hud.through.textContent = String(through);
    hud.boardKind.textContent = car ? LABEL[car.kind] : "—";
    hud.boardFee.textContent = car ? `$${car.fee}` : "—";
    hud.handAmount.textContent = held ? `$${held}` : "—";
    hud.line.textContent = car?.line ?? "";
    const ready = started && mode === "free" && front()?.phase === "ready";
    hud.take.disabled = !ready;
    const reading = mode === "read";
    hud.accept.disabled = !reading;
    hud.change.disabled = !reading;
    hud.back.disabled = !reading;
    if (!started) hud.prompt.textContent = "Open the window to start the shift.";
    else if (mode === "reach") hud.prompt.textContent = "Your hand closes on the stack.";
    else if (mode === "read") hud.prompt.textContent = "Board against the stack. Then decide.";
    else if (mode === "toTill" || mode === "giveback") hud.prompt.textContent = "The hand finishes the exchange.";
    else if (ready) hud.prompt.textContent = "Take it from their hand.";
    else hud.prompt.textContent = "The next one is rolling up.";
    if (toastT <= 0) hud.toast.textContent = "";
  }

  function moveTraffic(dt) {
    for (let i = cars.length - 1; i >= 0; i--) {
      const car = cars[i];
      if (car.z > 16) {
        slots.find((slot) => slot.id === car.slot).car = null;
        cars.splice(i, 1);
      }
    }
    const lined = cars.filter((car) => car.phase === "queue" || car.phase === "ready").sort((a, b) => b.z - a.z);
    lined.forEach((car, index) => {
      const target = index === 0 ? SERVE[2] : lined[index - 1].z - GAP;
      const gap = target - car.z;
      car.speed = Math.max(0, Math.min(car.phase === "ready" ? 2 : 6, gap * 3));
      car.z += car.speed * dt;
      if (index === 0 && Math.abs(gap) < 0.08 && car.phase === "queue") car.phase = "ready";
      if (car === dealing) car.z = SERVE[2];
    });
    for (const car of cars) {
      if (car.phase === "leave" || car.phase === "reject") {
        car.z += car.speed * dt;
        if (car.phase === "reject") car.x = Math.max(car.x - dt * 1.4, SERVE[0] - 2.4);
      }
    }
    while (cars.filter((car) => car.phase === "queue" || car.phase === "ready").length < 3) {
      if (!spawn(false)) break;
    }
  }

  function placeCars() {
    const car = dealing ?? front();
    if (started && car && (car.phase === "ready" || car === dealing) && (mode === "free" || (mode === "reach" && !held))) {
      showBill(car.offer, add([car.x, SERVE[1], car.z], BILL));
    }
  }

  function animateHand(dt) {
    modeT += dt;
    const car = dealing;
    const note = car ? add([car.x, SERVE[1], car.z], BILL) : REST;
    const meet = car ? add([car.x, SERVE[1], car.z], GRAB) : REST;
    let openAt = REST;
    let closedAt = REST;
    let showClosed = false;
    if (mode === "reach") {
      const t = smooth(Math.min(1, modeT / 0.7));
      openAt = lerp(from, meet, t);
      if (t > 0.82) {
        showClosed = true;
        closedAt = meet;
        held = car.offer;
        if (t === 1) mode = "read";
      }
    } else if (mode === "read") {
      showClosed = true;
      closedAt = meet;
      showBill(car.offer, note);
    } else if (mode === "toTill") {
      const t = smooth(Math.min(1, modeT / 0.45));
      showClosed = true;
      closedAt = lerp(from, TILL, t);
      showBill(car.offer, closedAt);
      if (t === 1) {
        hideBills();
        tillCount = Math.min(6, tillCount + 1);
        if (verdict.giveBack > 0) {
          from = TILL.slice();
          mode = "giveback";
          modeT = 0;
        } else {
          release(true);
          mode = "home";
          modeT = 0;
          from = TILL.slice();
        }
      }
    } else if (mode === "giveback") {
      const t = smooth(Math.min(1, modeT / 0.55));
      showClosed = true;
      closedAt = lerp(from, meet, t);
      const amount = verdict.giveBack > 0 ? verdict.giveBack : car.offer;
      showBill(amount, closedAt);
      if (t === 1) {
        release(verdict.ok && verdict.tillAdd > 0);
        mode = "home";
        modeT = 0;
        from = meet.slice();
      }
    } else if (mode === "home") {
      const t = smooth(Math.min(1, modeT / 0.35));
      openAt = lerp(from, REST, t);
      if (t === 1) {
        mode = "free";
        verdict = null;
      }
    }
    handPose.openAt = openAt;
    handPose.closedAt = showClosed ? closedAt : openAt;
    handPose.closed = showClosed;
  }

  function frame(dt) {
    time += dt;
    toastT -= dt;
    shake = Math.max(0, shake - dt);
    if (started) {
      moveTraffic(dt);
      placeCars();
      animateHand(dt);
      const open = cars.some((car) => car.phase === "leave" && car.z < 3.2);
      gate += ((open ? 1 : 0) - gate) * Math.min(1, dt * 4);
    }
    syncInstances();
    const look = SERVE.slice();
    look[0] += (Math.random() - 0.5) * shake * 0.02;
    renderer.render(yard, {
      instances,
      changedRows: [],
      width: 480,
      height: 270,
      time,
      colored: true,
      target: look,
      dist: 1.28,
      yaw: Math.PI / 2,
      pitch: 0.03,
      fov: 0.74,
    });
    syncHud();
  }

  function start() {
    if (started) return;
    started = true;
    hud.start.hidden = true;
    cars.length = 0;
    for (const slot of slots) slot.car = null;
    spawn(true);
    spawn(false);
    spawn(false);
    syncHud();
  }

  syncHud();
  return { start, take, choose, frame };
}
