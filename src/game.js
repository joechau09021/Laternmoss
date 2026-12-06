import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { makeBike, makeCash, makeChibi } from "./chibi.js";
import { judge } from "./judge.js";
import { buildWorld } from "./world.js";

const FEES = { bike: 8, car: 15, van: 22, truck: 40 };
const LABEL = { bike: "Bike", car: "Car", van: "Van", truck: "Truck" };
const KINDS = ["bike", "car", "van", "truck"];
const FILES = { car: "/models/sedan.glb", van: "/models/van.glb", truck: "/models/truck.glb" };
const STOP = 0;
const GAP = 7.2;
const BOOTH = new THREE.Vector3(-2.85, 1.55, 0.08);
const LOOK = new THREE.Vector3(2.2, 1.18, 0.15);

const smooth = (t) => t * t * (3 - 2 * t);
const restHand = new THREE.Vector3(-1.85, 0.98, 0.95);
const tillSpot = new THREE.Vector3(-2.05, 1.0, 0.15);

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

function fadeGlass(texture) {
  const image = texture.image;
  if (!image || texture.userData.glass) return;
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext("2d");
  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  const data = pixels.data;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    if (b > 175 && g > 160 && r > 140 && b > r + 8) data[i + 3] = 0;
  }
  context.putImageData(pixels, 0, 0);
  texture.image = canvas;
  texture.userData.glass = true;
  texture.needsUpdate = true;
}

function prepareVehicle(root, length) {
  root.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(root);
  let size = box.getSize(new THREE.Vector3());
  if (size.x > size.z) {
    root.rotation.y = Math.PI / 2;
    root.updateMatrixWorld(true);
  }
  box = new THREE.Box3().setFromObject(root);
  size = box.getSize(new THREE.Vector3());
  root.position.sub(box.getCenter(new THREE.Vector3()));
  const fitted = new THREE.Group();
  fitted.add(root);
  fitted.scale.setScalar(length / Math.max(size.x, size.z, 0.001));
  fitted.updateMatrixWorld(true);
  const grounded = new THREE.Box3().setFromObject(fitted);
  fitted.position.y -= grounded.min.y;
  fitted.updateMatrixWorld(true);
  const finalSize = new THREE.Box3().setFromObject(fitted).getSize(new THREE.Vector3());
  fitted.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = true;
    const materials = [].concat(obj.material);
    for (const material of materials) {
      if (material.map) fadeGlass(material.map);
      material.alphaTest = 0.45;
      material.transparent = false;
      material.depthWrite = true;
    }
  });
  return { fitted, size: finalSize };
}

function seatDriver(vehicle, size, kind) {
  const driver = makeChibi(kind, "sit");
  driver.scale.setScalar((size.y * 0.5) / 1.12);
  driver.position.set(size.x * 0.12, size.y * 0.4, size.z * 0.06);
  driver.rotation.y = Math.PI / 2;
  vehicle.add(driver);

  const cloth = new THREE.MeshStandardMaterial({ color: 0x24303a, roughness: 0.82 });
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(size.x * 0.22, size.y * 0.06, size.z * 0.14), cloth);
  cushion.position.set(size.x * 0.02, size.y * 0.4, size.z * 0.05);
  const backrest = new THREE.Mesh(new THREE.BoxGeometry(size.x * 0.06, size.y * 0.22, size.z * 0.12), cloth);
  backrest.position.set(-size.x * 0.04, size.y * 0.54, size.z * 0.02);
  vehicle.add(cushion, backrest);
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
              const { fitted, size } = prepareVehicle(gltf.scene, kind === "truck" ? 6.4 : kind === "van" ? 5.1 : 4.5);
              const rig = new THREE.Group();
              rig.add(fitted);
              seatDriver(rig, size, kind);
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
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const { barrier, signal } = buildWorld(scene);
  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.08, 80);
  const look = new THREE.Vector3();
  let lookYaw = 0;
  let lookPitch = 0;
  canvas.addEventListener("mousemove", (event) => {
    lookYaw = THREE.MathUtils.clamp(lookYaw - event.movementX * 0.0022, -0.75, 0.75);
    lookPitch = THREE.MathUtils.clamp(lookPitch - event.movementY * 0.0016, -0.32, 0.28);
  });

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
      car.mesh.position.set(2.55 + car.slide, 0, car.z);
      car.mesh.rotation.y = Math.PI;
      car.mesh.traverse((obj) => {
        if (obj.name && obj.name.startsWith("wheel")) obj.rotation.x -= car.speed * dt * 4;
      });
    }
    barrier.rotation.z = -gate * 1.15;
    signal.material.color.set(gate > 0.55 ? 0x3caf62 : 0xe23b3b);
    signal.material.emissive.set(gate > 0.55 ? 0x3caf62 : 0xe23b3b);
    const wobble = (Math.random() - 0.5) * shake * 0.03;
    camera.position.set(BOOTH.x + wobble, BOOTH.y, BOOTH.z);
    look.copy(LOOK).sub(camera.position);
    look.applyEuler(new THREE.Euler(lookPitch, lookYaw, 0, "YXZ"));
    camera.lookAt(camera.position.x + look.x, camera.position.y + look.y, camera.position.z + look.z);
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
