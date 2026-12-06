import * as THREE from "three";

function asphaltTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const g = canvas.getContext("2d");
  g.fillStyle = "#3a414c";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const shade = 48 + Math.floor(Math.random() * 28);
    g.fillStyle = `rgb(${shade},${shade + 2},${shade + 6})`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  g.strokeStyle = "rgba(255,255,255,0.14)";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(128, 0);
  g.lineTo(128, 256);
  g.stroke();
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4, 12);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function windowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 96;
  const g = canvas.getContext("2d");
  g.fillStyle = "#c9d4e4";
  g.fillRect(0, 0, 64, 96);
  for (let y = 8; y < 90; y += 14) {
    for (let x = 6; x < 58; x += 12) {
      g.fillStyle = Math.random() > 0.35 ? "#f4efe4" : "#8ea4c4";
      g.fillRect(x, y, 7, 8);
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.magFilter = THREE.NearestFilter;
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function tree(x, z, scale) {
  const group = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.16, 1.1, 8),
    new THREE.MeshStandardMaterial({ color: 0x6b4a34, roughness: 0.85 }),
  );
  trunk.position.y = 0.55;
  trunk.castShadow = true;
  const leaves = new THREE.Mesh(
    new THREE.SphereGeometry(0.85, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0x3f8f56, roughness: 0.8 }),
  );
  leaves.position.y = 1.55;
  leaves.scale.set(1, 0.85, 1);
  leaves.castShadow = true;
  group.add(trunk, leaves);
  group.position.set(x, 0, z);
  group.scale.setScalar(scale);
  return group;
}

export function buildWorld(scene) {
  scene.background = new THREE.Color(0xb7cbe4);
  scene.fog = new THREE.Fog(0xc5d4e6, 16, 48);

  const hemi = new THREE.HemisphereLight(0xd7e6ff, 0x8d7b68, 0.95);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff4e0, 1.45);
  sun.position.set(-8, 14, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 42;
  sun.shadow.camera.left = -16;
  sun.shadow.camera.right = 16;
  sun.shadow.camera.top = 16;
  sun.shadow.camera.bottom = -16;
  sun.shadow.bias = -0.0004;
  scene.add(sun);
  sun.target.position.set(1.5, 0, 6);
  scene.add(sun.target);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 70),
    new THREE.MeshStandardMaterial({ map: asphaltTexture(), roughness: 0.94, metalness: 0.02 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const vergeMat = new THREE.MeshStandardMaterial({ color: 0x7ea36a, roughness: 0.95 });
  for (const x of [-7.2, 7.4]) {
    const verge = new THREE.Mesh(new THREE.PlaneGeometry(8, 70), vergeMat);
    verge.rotation.x = -Math.PI / 2;
    verge.position.set(x, 0.01, 8);
    verge.receiveShadow = true;
    scene.add(verge);
  }

  const line = new THREE.Mesh(
    new THREE.PlaneGeometry(0.12, 28),
    new THREE.MeshStandardMaterial({ color: 0xf2efe4, roughness: 0.6 }),
  );
  line.rotation.x = -Math.PI / 2;
  line.position.set(3.15, 0.02, 14);
  scene.add(line);

  const stop = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 0.18),
    new THREE.MeshStandardMaterial({ color: 0xf4f1e8 }),
  );
  stop.rotation.x = -Math.PI / 2;
  stop.position.set(1.7, 0.025, 6.2);
  scene.add(stop);

  const concrete = new THREE.MeshStandardMaterial({ color: 0xd9d3c8, roughness: 0.78 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a3c, roughness: 0.62 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2c313c, roughness: 0.5, metalness: 0.08 });
  const glass = new THREE.MeshStandardMaterial({
    color: 0xc9e7ff,
    roughness: 0.08,
    metalness: 0.05,
    transparent: true,
    opacity: 0.08,
  });

  const booth = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 2.4), concrete);
  floor.position.set(-1.7, 0.09, 0.1);
  floor.receiveShadow = true;
  booth.add(floor);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.7), wood);
  counter.position.set(-1.15, 0.86, 0.72);
  counter.castShadow = true;
  counter.receiveShadow = true;
  booth.add(counter);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.16), concrete);
  sill.position.set(0.15, 0.55, 2.7);
  sill.castShadow = true;
  sill.receiveShadow = true;
  booth.add(sill);
  const header = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 0.14), dark);
  header.position.set(0.7, 2.05, 2.7);
  header.castShadow = true;
  booth.add(header);
  for (const x of [-0.85, 1.85]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.7, 8), dark);
    post.position.set(x, 1.25, 2.7);
    post.castShadow = true;
    booth.add(post);
  }
  const pane = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.15, 0.02), glass);
  pane.position.set(0.5, 1.35, 2.62);
  booth.add(pane);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 2.6), dark);
  roof.position.set(-1.7, 2.35, 0.1);
  roof.castShadow = true;
  booth.add(roof);
  scene.add(booth);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.16, 4.2), dark);
  canopy.position.set(1.8, 3.15, 7.4);
  canopy.castShadow = true;
  scene.add(canopy);
  for (const x of [0.2, 1.8, 3.4]) {
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.06, 0.35),
      new THREE.MeshStandardMaterial({ color: 0xfff4d2, emissive: 0xffe2a0, emissiveIntensity: 0.8 }),
    );
    lamp.position.set(x, 3.02, 7.4);
    scene.add(lamp);
    const light = new THREE.PointLight(0xfff1cc, 0.55, 8, 2);
    light.position.set(x, 2.85, 7.4);
    scene.add(light);
  }
  for (const x of [-0.8, 4.4]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.15, 8), dark);
    post.position.set(x, 1.55, 7.4);
    post.castShadow = true;
    scene.add(post);
  }

  const windows = windowTexture();
  const blocks = [
    [-8, 0, 18, 3.2, 6, 3],
    [-6, 0, 26, 4, 9, 4],
    [8, 0, 20, 3.4, 7, 3.2],
    [10, 0, 30, 5, 11, 4],
  ];
  for (const [x, , z, w, h, d] of blocks) {
    const building = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ map: windows, color: 0xe7eef6, roughness: 0.7 }),
    );
    building.position.set(x, h / 2, z);
    building.castShadow = true;
    building.receiveShadow = true;
    scene.add(building);
  }

  for (const [x, z, s] of [
    [-5.2, 8, 1.15],
    [-4.6, 14, 0.85],
    [6.2, 9, 1],
    [5.6, 16, 1.25],
    [-5.8, 22, 0.9],
    [6.8, 24, 1.05],
  ]) {
    scene.add(tree(x, z, s));
  }

  const barrier = new THREE.Group();
  barrier.position.set(-0.35, 0.48, 3.7);
  const arm = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.12, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xf0f2f6, roughness: 0.45 }),
  );
  arm.position.x = 1.3;
  arm.castShadow = true;
  for (let i = 0; i < 5; i++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.125, 0.125),
      new THREE.MeshStandardMaterial({ color: 0xe23b3b }),
    );
    stripe.position.set(0.25 + i * 0.48, 0, 0);
    arm.add(stripe);
  }
  barrier.add(arm);
  scene.add(barrier);

  const signal = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xe23b3b, emissive: 0xe23b3b, emissiveIntensity: 0.7 }),
  );
  signal.position.set(4.35, 2.35, 7.5);
  scene.add(signal);

  return { barrier, signal };
}
