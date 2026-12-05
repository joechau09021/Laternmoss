import { judge } from "./judge.js";
import { H, W } from "./px.js";
import { renderScene } from "./scene.js";

const FEES = { bike: 8, car: 15, van: 22, truck: 40 };
const LABEL = { bike: "Bike", car: "Car", van: "Van", truck: "Truck" };
const KINDS = ["bike", "car", "van", "truck"];
const SERVE_Z = 0.05;
const GAP = 7.4;

const smooth = (t) => t * t * (3 - 2 * t);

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

export function createGame(canvas, hud) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d", { alpha: false });

  const slots = [];
  for (const kind of KINDS) {
    for (let i = 0; i < 3; i++) slots.push({ id: `${kind}-${i}`, kind, car: null });
  }

  let started = false;
  let mode = "free";
  let modeT = 0;
  let time = 0;
  let held = 0;
  let verdict = null;
  let dealing = null;
  let toastT = 0;
  let shake = 0;
  let collected = 0;
  let clean = 0;
  let misses = 0;
  let through = 0;
  let tillCount = 0;
  let gate = 0;
  let homeFrom = "meet";
  let giveFromTill = false;
  const cars = [];

  function front() {
    return cars.filter((car) => car.phase === "queue" || car.phase === "ready").sort((a, b) => b.z - a.z)[0] ?? null;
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
    const lead = lined.reduce((z, car) => Math.min(z, car.z), SERVE_Z);
    const car = {
      ...deal,
      kind,
      slot: slot.id,
      phase: exact ? "ready" : "queue",
      z: exact ? SERVE_Z : lead - GAP,
      x: -0.22,
      speed: 0,
      paint: Math.floor(Math.random() * 4),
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
    mode = verdict.tillAdd > 0 ? "toTill" : "giveback";
    giveFromTill = false;
    modeT = 0;
  }

  function take() {
    const car = front();
    if (!started || mode !== "free" || !car || car.phase !== "ready") return;
    dealing = car;
    held = 0;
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
      const target = index === 0 ? SERVE_Z : lined[index - 1].z - GAP;
      const gap = target - car.z;
      car.speed = Math.max(0, Math.min(car.phase === "ready" ? 2 : 6, gap * 3));
      car.z += car.speed * dt;
      if (index === 0 && Math.abs(gap) < 0.08 && car.phase === "queue") car.phase = "ready";
      if (car === dealing) car.z = SERVE_Z;
    });
    for (const car of cars) {
      if (car.phase === "leave" || car.phase === "reject") {
        car.z += car.speed * dt;
        if (car.phase === "reject") car.x = Math.max(car.x - dt * 1.4, -2.6);
      }
    }
    while (cars.filter((car) => car.phase === "queue" || car.phase === "ready").length < 3) {
      if (!spawn(false)) break;
    }
  }

  function animateHand(dt) {
    modeT += dt;
    const car = dealing;
    if (mode === "reach") {
      const t = smooth(Math.min(1, modeT / 0.7));
      if (t > 0.82) held = car.offer;
      if (t === 1) mode = "read";
    } else if (mode === "toTill") {
      const t = smooth(Math.min(1, modeT / 0.45));
      if (t === 1) {
        tillCount = Math.min(6, tillCount + 1);
        if (verdict.giveBack > 0) {
          mode = "giveback";
          giveFromTill = true;
          modeT = 0;
        } else {
          release(true);
          homeFrom = "till";
          mode = "home";
          modeT = 0;
        }
      }
    } else if (mode === "giveback") {
      const t = smooth(Math.min(1, modeT / 0.55));
      if (t === 1) {
        release(verdict.ok && verdict.tillAdd > 0);
        homeFrom = "meet";
        mode = "home";
        modeT = 0;
      }
    } else if (mode === "home") {
      const t = smooth(Math.min(1, modeT / 0.35));
      if (t === 1) {
        mode = "free";
        verdict = null;
      }
    }
  }

  function frame(dt) {
    time += dt;
    toastT -= dt;
    shake = Math.max(0, shake - dt);
    if (started) {
      moveTraffic(dt);
      animateHand(dt);
      const open = cars.some((car) => car.phase === "leave" && car.z < 3.2);
      gate += ((open ? 1 : 0) - gate) * Math.min(1, dt * 4);
    }
    const focus = dealing ?? (front()?.phase === "ready" ? front() : null);
    renderScene(ctx, {
      cars: cars.filter((car) => car.z > -16 && car.z < 8),
      focus,
      mode,
      modeT,
      held,
      time,
      shake,
      gate,
      till: tillCount,
      homeFrom,
      giveFromTill,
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
  frame(0);
  return { start, take, choose, frame };
}
