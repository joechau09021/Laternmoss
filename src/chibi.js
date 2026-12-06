import * as THREE from "three";

let gradient;

function toonGradient() {
  if (gradient) return gradient;
  const canvas = document.createElement("canvas");
  canvas.width = 4;
  canvas.height = 1;
  const g = canvas.getContext("2d");
  g.fillStyle = "#6e7388";
  g.fillRect(0, 0, 1, 1);
  g.fillStyle = "#b7bdd0";
  g.fillRect(1, 0, 1, 1);
  g.fillStyle = "#f4f6fb";
  g.fillRect(2, 0, 2, 1);
  gradient = new THREE.CanvasTexture(canvas);
  gradient.magFilter = THREE.NearestFilter;
  gradient.minFilter = THREE.NearestFilter;
  return gradient;
}

function toon(color) {
  return new THREE.MeshToonMaterial({ color, gradientMap: toonGradient() });
}

function faceTexture(mood) {
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 32;
  const g = canvas.getContext("2d");
  g.clearRect(0, 0, 32, 32);
  g.fillStyle = "#1c1a24";
  g.fillRect(6, 11, 5, 6);
  g.fillRect(21, 11, 5, 6);
  g.fillStyle = "#ffffff";
  g.fillRect(7, 12, 2, 2);
  g.fillRect(22, 12, 2, 2);
  g.fillStyle = mood === "truck" ? "#c47a55" : "#e07a86";
  if (mood === "bike") g.fillRect(12, 22, 8, 2);
  else g.fillRect(13, 22, 6, 2);
  if (mood === "van") {
    g.fillStyle = "#1c1a24";
    g.fillRect(5, 8, 7, 2);
    g.fillRect(20, 8, 7, 2);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.magFilter = THREE.NearestFilter;
  map.minFilter = THREE.NearestFilter;
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

const LOOKS = {
  bike: { hair: 0xc45cff, shirt: 0xf0c14a, legs: 0x3a3550, skin: 0xf0c0a4 },
  car: { hair: 0xf2d27a, shirt: 0x3c8ed9, legs: 0x2a3148, skin: 0xf3c7aa },
  van: { hair: 0x2a242c, shirt: 0x3caf8a, legs: 0x243028, skin: 0xe8b898 },
  truck: { hair: 0xf4f1ea, shirt: 0xe07a32, legs: 0x3a2a24, skin: 0xd7a88a },
};

export function makeChibi(kind, pose = "stand") {
  const look = LOOKS[kind] || LOOKS.car;
  const group = new THREE.Group();
  group.name = "driver";
  const sitting = pose === "sit";

  const skin = toon(look.skin);
  const shirt = toon(look.shirt);
  const legs = toon(look.legs);
  const hairMat = toon(look.hair);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.32, 0.2), shirt);
  torso.position.y = sitting ? 0.64 : 0.72;
  torso.castShadow = true;
  group.add(torso);

  const hip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.2), legs);
  hip.position.y = sitting ? 0.46 : 0.5;
  hip.castShadow = true;
  group.add(hip);

  for (const x of [-0.08, 0.08]) {
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.1, sitting ? 0.24 : 0.28, 0.1), legs);
    const shin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 0.1), legs);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.16), toon(0x2a2a30));
    if (sitting) {
      thigh.position.set(x, 0.4, 0.14);
      thigh.rotation.x = Math.PI / 2;
      shin.position.set(x, 0.26, 0.26);
      shoe.position.set(x, 0.16, 0.3);
    } else {
      thigh.position.set(x, 0.28, 0);
      shin.visible = false;
      shoe.position.set(x, 0.12, 0.02);
    }
    thigh.castShadow = true;
    shin.castShadow = true;
    shoe.castShadow = true;
    group.add(thigh, shin, shoe);
  }

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), skin);
  head.scale.set(1.05, 0.96, 0.92);
  head.position.y = sitting ? 0.98 : 1.08;
  head.castShadow = true;
  group.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.21, 20, 12), hairMat);
  hair.scale.set(1.08, 0.62, 1.05);
  hair.position.y = sitting ? 1.1 : 1.2;
  hair.castShadow = true;
  group.add(hair);

  const bang = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.08), hairMat);
  bang.position.set(0, sitting ? 1.06 : 1.16, 0.16);
  group.add(bang);

  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(0.3, 0.3),
    new THREE.MeshBasicMaterial({ map: faceTexture(kind), transparent: true, depthWrite: false }),
  );
  face.position.set(0, sitting ? 0.96 : 1.06, 0.19);
  group.add(face);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, sitting ? 0.26 : 0.28, 0.09), shirt);
  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.11), skin);
  hand.name = "pay";
  if (sitting) {
    arm.position.set(0.04, 0.74, 0.14);
    arm.rotation.x = 1.05;
    hand.position.set(0.05, 0.8, 0.3);
  } else {
    arm.position.set(-0.24, 0.7, 0.12);
    arm.rotation.z = 0.7;
    arm.rotation.x = 0.4;
    hand.position.set(-0.36, 0.58, 0.22);
  }
  arm.castShadow = true;
  hand.castShadow = true;
  group.add(arm, hand);

  group.traverse((obj) => {
    if (obj.isMesh) obj.castShadow = true;
  });
  return group;
}

export function makeBike() {
  const bike = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0xd7dbe6, roughness: 0.35, metalness: 0.45 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x23262e, roughness: 0.7 });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.15), metal);
  frame.position.y = 0.55;
  frame.castShadow = true;
  bike.add(frame);
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 0.06), metal);
  post.position.set(0, 0.72, 0.42);
  post.rotation.x = -0.4;
  bike.add(post);
  for (const z of [-0.48, 0.48]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 10, 18), dark);
    wheel.position.set(0, 0.28, z);
    wheel.rotation.y = Math.PI / 2;
    wheel.castShadow = true;
    bike.add(wheel);
  }
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.28), dark);
  seat.position.set(0, 0.68, -0.05);
  bike.add(seat);
  const rider = makeChibi("bike");
  rider.position.set(0, 0.62, -0.02);
  rider.scale.setScalar(0.78);
  bike.add(rider);
  bike.userData.pay = rider.getObjectByName("pay");
  return bike;
}

export function makeCash() {
  const stack = new THREE.Group();
  stack.name = "cash";
  for (let i = 0; i < 4; i++) {
    const bill = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.012, 0.08),
      new THREE.MeshStandardMaterial({ color: i % 2 ? 0xd7e7b4 : 0xb7d48a, roughness: 0.6 }),
    );
    bill.position.y = i * 0.016;
    bill.castShadow = true;
    stack.add(bill);
  }
  return stack;
}
