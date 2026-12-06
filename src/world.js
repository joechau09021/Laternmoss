import * as THREE from "three";

function asphaltTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const g = canvas.getContext("2d");
  g.fillStyle = "#2c323c";
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5000; i++) {
    const shade = 36 + Math.floor(Math.random() * 34);
    g.fillStyle = `rgba(${shade},${shade + 2},${shade + 8},0.55)`;
    g.fillRect(Math.random() * 512, Math.random() * 512, 2, 1);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(6, 18);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

function facadeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 192;
  const g = canvas.getContext("2d");
  g.fillStyle = "#d5dde8";
  g.fillRect(0, 0, 128, 192);
  g.fillStyle = "#b7c3d4";
  for (let y = 0; y < 192; y += 24) g.fillRect(0, y, 128, 2);
  for (let y = 10; y < 180; y += 22) {
    for (let x = 10; x < 118; x += 18) {
      g.fillStyle = Math.random() > 0.4 ? "#f7f1e2" : "#7f97b8";
      g.fillRect(x, y, 10, 12);
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.LinearFilter;
  return map;
}

function tree(x, z, scale) {
  const group = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.2, 1.3, 10),
    new THREE.MeshStandardMaterial({ color: 0x6a4632, roughness: 0.86 }),
  );
  trunk.position.y = 0.65;
  trunk.castShadow = true;
  const leaves = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.95, 1),
    new THREE.MeshStandardMaterial({ color: 0x2f7a45, roughness: 0.78 }),
  );
  leaves.position.y = 1.85;
  leaves.castShadow = true;
  group.add(trunk, leaves);
  group.position.set(x, 0, z);
  group.scale.setScalar(scale);
  return group;
}

export function buildWorld(scene) {
  scene.background = new THREE.Color(0x6d86a6);
  scene.fog = new THREE.Fog(0x8ea4bf, 18, 52);

  scene.add(new THREE.HemisphereLight(0xd5e4ff, 0x6d6458, 0.72));
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.1);
  sun.position.set(-10, 16, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 48;
  sun.shadow.camera.left = -18;
  sun.shadow.camera.right = 18;
  sun.shadow.camera.top = 18;
  sun.shadow.camera.bottom = -18;
  sun.shadow.bias = -0.00035;
  scene.add(sun);
  sun.target.position.set(2.4, 0, 0);
  scene.add(sun.target);
  const fill = new THREE.DirectionalLight(0xc5d4ea, 0.45);
  fill.position.set(6, 4, -8);
  scene.add(fill);

  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(9.5, 64),
    new THREE.MeshStandardMaterial({ map: asphaltTexture(), roughness: 0.9, metalness: 0.04 }),
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(2.7, 0, 2);
  road.receiveShadow = true;
  scene.add(road);

  const grassMat = new THREE.MeshStandardMaterial({ color: 0x6e9a58, roughness: 0.95 });
  for (const x of [-6.5, 9.2]) {
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(8, 64), grassMat);
    grass.rotation.x = -Math.PI / 2;
    grass.position.set(x, 0.012, 2);
    grass.receiveShadow = true;
    scene.add(grass);
  }

  const curbMat = new THREE.MeshStandardMaterial({ color: 0xd8d2c6, roughness: 0.7 });
  for (const x of [0.55, 5.05]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 40), curbMat);
    curb.position.set(x, 0.08, 2);
    curb.castShadow = true;
    curb.receiveShadow = true;
    scene.add(curb);
  }

  const paint = new THREE.MeshStandardMaterial({ color: 0xf4f0e4, roughness: 0.55 });
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 36), paint);
  lane.rotation.x = -Math.PI / 2;
  lane.position.set(2.7, 0.02, 4);
  scene.add(lane);

  const concrete = new THREE.MeshStandardMaterial({ color: 0xe4ddd2, roughness: 0.72 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x8d5b3a, roughness: 0.55 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x2a303a, roughness: 0.42, metalness: 0.18 });
  const booth = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 2.2), concrete);
  deck.position.set(-3.15, 0.06, 0.05);
  deck.receiveShadow = true;
  booth.add(deck);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 1.35), wood);
  counter.position.set(-2.35, 0.9, 0.35);
  counter.castShadow = true;
  counter.receiveShadow = true;
  booth.add(counter);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.5, 2.8), concrete);
  back.position.set(-3.85, 1.28, 0.05);
  back.castShadow = true;
  booth.add(back);
  for (const z of [-1.15, 1.25]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.55, 0.16), trim);
    jamb.position.set(-1.85, 1.45, z);
    jamb.castShadow = true;
    booth.add(jamb);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 2.55), trim);
  lintel.position.set(-1.55, 2.16, 0.05);
  lintel.castShadow = true;
  booth.add(lintel);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 2.55), wood);
  sill.position.set(-1.55, 0.78, 0.05);
  sill.castShadow = true;
  booth.add(sill);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 2.9), trim);
  roof.position.set(-2.7, 2.48, 0.05);
  roof.castShadow = true;
  booth.add(roof);
  const lamp = new THREE.PointLight(0xffe0b0, 2.2, 8, 2);
  lamp.position.set(-2.4, 2.2, 0.15);
  booth.add(lamp);
  scene.add(booth);

  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 0.14, 8),
    new THREE.MeshStandardMaterial({ color: 0x343a46, roughness: 0.45, metalness: 0.2 }),
  );
  canopy.position.set(2.7, 3.25, 0.4);
  canopy.castShadow = true;
  scene.add(canopy);
  for (const z of [-2.2, 0.4, 3]) {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.05, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xfff6dd, emissive: 0xffe7b0, emissiveIntensity: 0.9 }),
    );
    strip.position.set(2.7, 3.12, z);
    scene.add(strip);
    const light = new THREE.PointLight(0xfff3d2, 1.1, 9, 2);
    light.position.set(2.7, 2.9, z);
    scene.add(light);
  }
  for (const z of [-3.4, 4.2]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.25, 12), trim);
    post.position.set(5.15, 1.62, z);
    post.castShadow = true;
    scene.add(post);
  }

  const windows = facadeTexture();
  for (const [x, z, w, h, d] of [
    [8.5, -8, 3.2, 7, 3],
    [9.2, 6, 4, 11, 3.4],
    [-7.5, 10, 3.4, 8, 3],
    [8.8, 16, 3.6, 9, 3.2],
  ]) {
    const building = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ map: windows, roughness: 0.62, metalness: 0.02 }),
    );
    building.position.set(x, h / 2, z);
    building.castShadow = true;
    building.receiveShadow = true;
    scene.add(building);
  }

  for (const [x, z, s] of [
    [-4.2, -4, 1.1],
    [-3.8, 4.5, 0.85],
    [6.4, -3, 1.2],
    [6.8, 5, 0.95],
    [7.1, 12, 1.15],
    [-4.6, 12, 0.9],
  ]) {
    scene.add(tree(x, z, s));
  }

  const barrier = new THREE.Group();
  barrier.position.set(1.15, 0.95, -2.15);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.1, 0.1), paint);
  arm.position.x = 1.55;
  arm.castShadow = true;
  for (let i = 0; i < 6; i++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.11, 0.11),
      new THREE.MeshStandardMaterial({ color: 0xd64545, roughness: 0.45 }),
    );
    stripe.position.set(0.2 + i * 0.48, 0, 0);
    arm.add(stripe);
  }
  barrier.add(arm);
  scene.add(barrier);

  const signal = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 20, 14),
    new THREE.MeshStandardMaterial({ color: 0xe23b3b, emissive: 0xe23b3b, emissiveIntensity: 0.85, roughness: 0.3 }),
  );
  signal.position.set(4.35, 2.95, 2.4);
  scene.add(signal);

  return { barrier, signal };
}
