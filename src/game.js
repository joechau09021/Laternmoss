import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { makeBike, makeCash, makeChibi } from "./chibi.js";
import { judge } from "./judge.js";
import { buildWorld } from "./world.js";

const FEES = { bike: 8, car: 15, van: 22, truck: 40 };
const LABEL = { bike: "Bike", car: "Car", van: "Van", truck: "Truck" };
const KINDS = ["bike", "car", "van", "truck"];
const FILES = { car: "/models/sedan.glb", van: "/models/van.glb", truck: "/models/truck.glb" };
const STOP = 7.1;
const GAP = 6.8;

const smooth = (t) => t * t * (3 - 2 * t);
const restHand = new THREE.Vector3(1.15, 0.92, 3.55);
const tillSpot = new THREE.Vector3(0.15, 0.96, 2.9);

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

function prepareVehicle(root, length) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  root.position.sub(center);
  const fitted = new THREE.Group();
  fitted.add(root);
  fitted.scale.setScalar(length / Math.max(size.x, size.z, 0.001));
  fitted.updateMatrixWorld(true);
  const grounded = new THREE.Box3().setFromObject(fitted);
  fitted.position.y -= grounded.min.y;
  fitted.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return fitted;
}

function seatDriver(vehicle, kind) {
  const driver = makeChibi(kind);
  driver.scale.setScalar(0.7);
  driver.position.set(1.15, 0.48, 0.05);
  driver.rotation.y = -0.6;
  vehicle.add(driver);
  vehicle.userData.pay = driver.getObjectByName("pay");
}

async function loadTemplates() {
  const loader = new GLTFLoader();
  const templates = { bike: makeBike() };
  await Promise.all(
    Object.entries(FILES).map(
      ([kind, url]) =>
        new Promise((resolve, reject) => {
          loader.load(
            url,
            (gltf) => {
              const fitted = prepareVehicle(gltf.scene, kind === "truck" ? 6.2 : kind === "van" ? 4.8 : 4.3);
              const rig = new THREE.Group();
              rig.add(fitted);
              seatDriver(rig, kind);
              templates[kind] = rig;
              resolve();
            },
            undefined,
            reject,
          );
        }),
    ),
  );
  return templates;
}

export async function createGame(canvas, hud) {
  const templates = await loadTemplates();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const { barrier, signal } = buildWorld(scene);
  const camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.08, 80);
  camera.position.set(-0.35, 1.62, 2.25);
  camera.lookAt(1.7, 1.15, 7.4);

  const cash = makeCash();
  scene.add(cash);
  const player = new THREE.Group();
  player.name = "player-hand";
  const palm = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.07, 0.22),
    new THREE.MeshToonMaterial({ color: 0xf0c0a4 }),
  );
  const cuff = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.12, 0.18),
    new THREE.MeshToonMaterial({ color: 0x31406a }),
  );
  cuff.position.set(0.08, -0.02, -0.12);
  player.add(palm, cuff);
  scene.add(player);

  const slots = [];
  for (const kind of KINDS) {
    for (let i = 0; i < 3; i++) slots.push({ id: `${kind}-${i}`, kind, car: null });
  }

  let started = false;
  let mode = "free";
  let modeT = 0;
  let held = 0;
  let verdict = null;
  let dealing = null;
  let toastT = 0;
  let shake = 0;
  let collected = 0;
  let clean = 0;
  let misses = 0;
  let through = 0;
  let gate = 0;
  let homeFrom = restHand.clone();
  let giveFrom = restHand.clone();
  const cars = [];
  const handPos = restHand.clone();
  const payPoint = new THREE.Vector3();

  function resize() {
    const width = canvas.clientWidth || 960;
    const height = Math.max(240, Math.round(width * 0.52));
    if (canvas.width !== width || canvas.height !== height) {
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }
  }

  function front() {
    return cars.filter((car) => car.phase === "queue" || car.phase === "ready").sort((a, b) => a.z - b.z)[0] ?? null;
  }

  function payWorld(car) {
    const anchor = car.mesh.userData.pay;
    if (!anchor) return payPoint.set(car.mesh.position.x - 0.4, 1.15, car.mesh.position.z);
    anchor.getWorldPosition(payPoint);
    return payPoint;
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
    const lead = lined.reduce((z, car) => Math.max(z, car.z), STOP);
    const mesh = templates[kind].clone(true);
    const car = {
      ...deal,
      kind,
      slot: slot.id,
      phase: exact ? "ready" : "queue",
      z: exact ? STOP : lead + GAP,
      slide: 0,
      speed: 0,
      mesh,
    };
    mesh.traverse((obj) => {
      if (obj.name === "pay") car.mesh && (car.pay = obj);
    });
    mesh.userData.pay = mesh.getObjectByName("pay");
    slot.car = car;
    cars.push(car);
    scene.add(mesh);
    return true;
  }

  function release(ok) {
    if (!dealing) return;
    dealing.phase = ok ? "leave" : "reject";
    dealing.speed = ok ? 6.5 : 4.2;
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
      shake = 0.28;
    }
    hud.toast.textContent = `${verdict.title}. ${verdict.detail}`;
    hud.toast.classList.toggle("bad", !verdict.ok);
    toastT = 3.4;
    mode = verdict.tillAdd > 0 ? "toTill" : "giveback";
    giveFrom = handPos.clone();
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
      if (car.z < -6) {
        scene.remove(car.mesh);
        slots.find((slot) => slot.id === car.slot).car = null;
        cars.splice(i, 1);
      }
    }
    const lined = cars.filter((car) => car.phase === "queue" || car.phase === "ready").sort((a, b) => a.z - b.z);
    lined.forEach((car, index) => {
      const target = index === 0 ? STOP : lined[index - 1].z + GAP;
      const gap = car.z - target;
      car.speed = Math.max(0, Math.min(car.phase === "ready" ? 2.2 : 7, gap * 2.4));
      car.z -= car.speed * dt;
      if (index === 0 && gap < 0.08 && car.phase === "queue") car.phase = "ready";
      if (car === dealing) car.z = STOP;
    });
    for (const car of cars) {
      if (car.phase === "leave") car.z -= car.speed * dt;
      if (car.phase === "reject") {
        car.z += car.speed * dt;
        car.slide = Math.min(2.4, car.slide + dt * 1.6);
      }
    }
    while (cars.filter((car) => car.phase === "queue" || car.phase === "ready").length < 3) {
      if (!spawn(false)) break;
    }
  }

  function placeHand(dt) {
    modeT += dt;
    const meet = dealing ? payWorld(dealing).clone() : restHand;
    let closed = false;
    if (mode === "reach") {
      const t = smooth(Math.min(1, modeT / 0.7));
      handPos.lerpVectors(restHand, meet, t);
      if (t > 0.82) {
        closed = true;
        held = dealing.offer;
      }
      if (t === 1) mode = "read";
    } else if (mode === "read") {
      handPos.copy(meet);
      closed = true;
    } else if (mode === "toTill") {
      const t = smooth(Math.min(1, modeT / 0.45));
      handPos.lerpVectors(meet, tillSpot, t);
      closed = true;
      if (t === 1) {
        if (verdict.giveBack > 0) {
          giveFrom = tillSpot.clone();
          mode = "giveback";
          modeT = 0;
        } else {
          release(true);
          homeFrom = tillSpot.clone();
          mode = "home";
          modeT = 0;
        }
      }
    } else if (mode === "giveback") {
      const t = smooth(Math.min(1, modeT / 0.55));
      handPos.lerpVectors(giveFrom, meet, t);
      closed = true;
      if (t === 1) {
        release(verdict.ok && verdict.tillAdd > 0);
        homeFrom = meet.clone();
        mode = "home";
        modeT = 0;
      }
    } else if (mode === "home") {
      const t = smooth(Math.min(1, modeT / 0.35));
      handPos.lerpVectors(homeFrom, restHand, t);
      if (t === 1) {
        mode = "free";
        verdict = null;
      }
    } else {
      handPos.copy(restHand);
    }
    player.position.copy(handPos);
    player.scale.setScalar(closed ? 0.42 : 0.5);
    const showAtDriver = !held && (mode === "free" || mode === "reach") && (dealing || front()?.phase === "ready");
    const focus = dealing ?? front();
    if (held) {
      cash.visible = true;
      cash.position.copy(handPos);
      cash.position.y += 0.08;
    } else if (showAtDriver && focus) {
      cash.visible = true;
      cash.position.copy(payWorld(focus));
      cash.position.y += 0.05;
    } else {
      cash.visible = false;
    }
  }

  function frame(dt) {
    resize();
    toastT -= dt;
    shake = Math.max(0, shake - dt);
    if (started) {
      moveTraffic(dt);
      placeHand(dt);
      const open = cars.some((car) => car.phase === "leave" && car.z < STOP + 1.2 && car.z > 1);
      gate += ((open ? 1 : 0) - gate) * Math.min(1, dt * 4);
    } else {
      player.position.copy(restHand);
      cash.visible = false;
    }
    for (const car of cars) {
      car.mesh.position.set(1.65 + car.slide, 0, car.z);
      car.mesh.rotation.y = Math.PI * 0.92;
      car.mesh.traverse((obj) => {
        if (obj.name && obj.name.startsWith("wheel")) obj.rotation.x -= car.speed * dt * 4;
      });
    }
    barrier.rotation.z = -gate * 1.15;
    signal.material.color.set(gate > 0.55 ? 0x3caf62 : 0xe23b3b);
    signal.material.emissive.set(gate > 0.55 ? 0x3caf62 : 0xe23b3b);
    const wobble = (Math.random() - 0.5) * shake * 0.04;
    camera.position.x = -0.35 + wobble;
    renderer.render(scene, camera);
    syncHud();
  }

  function start() {
    if (started) return;
    started = true;
    hud.start.hidden = true;
    for (const car of cars) scene.remove(car.mesh);
    cars.length = 0;
    for (const slot of slots) slot.car = null;
    spawn(true);
    spawn(false);
    spawn(false);
    syncHud();
  }

  resize();
  syncHud();
  frame(0);
  return { start, take, choose, frame };
}
