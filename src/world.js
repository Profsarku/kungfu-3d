import * as THREE from "three";

const WALL_H = 3.2;

export function createWorld(scene) {
  const colliders = [];
  const targets = [];

  scene.background = new THREE.Color(0xb8c2ca);
  scene.fog = new THREE.Fog(0xb8c2ca, 16, 36);

  scene.add(new THREE.HemisphereLight(0xf4f7fb, 0x8a8074, 0.9));
  scene.add(new THREE.AmbientLight(0xffffff, 0.32));
  const key = new THREE.DirectionalLight(0xfff3e0, 0.5);
  key.position.set(4, 14, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -10;
  key.shadow.camera.right = 10;
  key.shadow.camera.top = 10;
  key.shadow.camera.bottom = -10;
  scene.add(key);

  addFloor(scene);
  addCeiling(scene);
  addWalls(scene, colliders);
  addDoors(scene);
  const desk = addDesk(scene, colliders, targets);
  const chairs = addWaiting(scene, targets);
  addTriageAlcove(scene);
  addDoctorStation(scene);
  addSignage(scene);
  addWheelchair(scene, -5.8, 6.4);

  return {
    colliders,
    targets,
    desk,
    chairs,
    spots: {
      player: { x: 0.2, z: -1.55, lookX: 0.2, lookZ: 6.5 },
      patientStart: { x: 0.15, z: 9.4 },
      window: { x: 0.15, z: 1.15 },
      nurse: { x: 5.15, z: 2.35 },
      float: { x: 4.6, z: 5.4 },
      doctor: { x: -5.35, z: -1.15 },
      cart: { x: 5.45, z: 2.7 },
    },
  };
}

function addFloor(scene) {
  const tex = speckle(0xcfd3d1, 0xb8bdbb);
  tex.repeat.set(18, 16);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(22, 18),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.05 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const walk = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 7.2),
    new THREE.MeshStandardMaterial({ color: 0xd8ddd8, roughness: 0.65 }),
  );
  walk.rotation.x = -Math.PI / 2;
  walk.position.set(0, 0.012, 4.2);
  scene.add(walk);
}

function addCeiling(scene) {
  const tex = tileTex();
  tex.repeat.set(14, 12);
  const ceil = new THREE.Mesh(
    new THREE.PlaneGeometry(22, 18),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, side: THREE.DoubleSide }),
  );
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = WALL_H;
  scene.add(ceil);

  for (const [x, z] of [
    [-3.5, 5],
    [0, 5],
    [3.5, 5],
    [-3.5, 1],
    [0, 1],
    [3.5, 1],
    [-3.5, -1.6],
    [3.5, -1.6],
  ]) {
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 0.04, 0.55),
      new THREE.MeshStandardMaterial({
        color: 0xf7f4ea,
        emissive: 0xfff4d0,
        emissiveIntensity: 0.5,
      }),
    );
    panel.position.set(x, WALL_H - 0.05, z);
    scene.add(panel);
    const light = new THREE.PointLight(0xfff4dc, 0.7, 8, 2);
    light.position.set(x, WALL_H - 0.4, z);
    scene.add(light);
  }
}

function addWalls(scene, colliders) {
  const paint = new THREE.MeshStandardMaterial({ color: 0xe8e4da, roughness: 0.9 });
  const dado = new THREE.MeshStandardMaterial({ color: 0xc5cdd3, roughness: 0.82 });
  const walls = [
    { x: 0, z: -3.2, w: 14.4, d: 0.16 },
    { x: -7.2, z: 3, w: 0.16, d: 12.6 },
    { x: 7.2, z: 3, w: 0.16, d: 12.6 },
    { x: -4.3, z: 8.4, w: 5.8, d: 0.16 },
    { x: 4.3, z: 8.4, w: 5.8, d: 0.16 },
  ];
  for (const w of walls) {
    const wall = box(w.w, WALL_H, w.d, paint, w.x, WALL_H / 2, w.z);
    scene.add(wall);
    scene.add(box(w.w, 1.05, w.d + 0.02, dado, w.x, 0.52, w.z));
    colliders.push({
      minX: w.x - w.w / 2 - 0.04,
      maxX: w.x + w.w / 2 + 0.04,
      minZ: w.z - w.d / 2 - 0.04,
      maxZ: w.z + w.d / 2 + 0.04,
    });
  }
}

function addDoors(scene) {
  const frame = new THREE.MeshStandardMaterial({ color: 0x6d767e, metalness: 0.35, roughness: 0.4 });
  const glass = new THREE.MeshStandardMaterial({
    color: 0xc5d8e6,
    transparent: true,
    opacity: 0.35,
    roughness: 0.08,
    metalness: 0.15,
  });
  scene.add(box(0.12, 2.4, 0.12, frame, -1.25, 1.2, 8.38));
  scene.add(box(0.12, 2.4, 0.12, frame, 1.25, 1.2, 8.38));
  scene.add(box(2.62, 0.1, 0.12, frame, 0, 2.42, 8.38));
  const left = box(1.15, 2.2, 0.04, glass, -0.58, 1.15, 8.38);
  const right = box(1.15, 2.2, 0.04, glass, 0.58, 1.15, 8.38);
  scene.add(left, right);
  addPlaque(scene, 0, 2.7, 8.25, "EMERGENCY  ·  WALK-IN", 0x8b1e1e);
}

function addDesk(scene, colliders, targets) {
  const laminate = new THREE.MeshStandardMaterial({ color: 0xd8c8b0, roughness: 0.55 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x3d444c, roughness: 0.5, metalness: 0.15 });
  const desk = box(3.4, 1.02, 0.85, laminate, 0, 0.51, -0.15);
  scene.add(desk);
  scene.add(box(3.5, 0.06, 0.95, dark, 0, 1.04, -0.12));
  scene.add(box(3.4, 0.42, 0.04, new THREE.MeshStandardMaterial({
    color: 0xcfe4f2,
    transparent: true,
    opacity: 0.28,
    roughness: 0.1,
  }), 0, 1.28, 0.28));

  const screenMat = new THREE.MeshStandardMaterial({
    color: 0x0e1a28,
    emissive: 0x1a4a7a,
    emissiveIntensity: 0.45,
  });
  const monitor = box(0.52, 0.34, 0.04, screenMat, 0.38, 1.38, -0.22);
  const hit = box(1.2, 1.1, 0.8, new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
  }), 0.2, 1.2, -0.15);
  hit.userData.kind = "computer";
  hit.userData.label = "Registration workstation";
  monitor.userData.kind = "computer";
  monitor.userData.label = "Registration workstation";
  scene.add(monitor, hit);
  targets.push(hit, monitor);
  scene.add(box(0.08, 0.22, 0.08, dark, 0.38, 1.16, -0.28));
  scene.add(box(0.42, 0.02, 0.14, dark, 0.38, 1.055, -0.02));
  scene.add(box(0.18, 0.22, 0.16, dark, -0.7, 1.16, -0.12));
  scene.add(box(0.28, 0.04, 0.22, new THREE.MeshStandardMaterial({ color: 0xf3efe6 }), -1.15, 1.08, -0.05));

  colliders.push({ minX: -1.8, maxX: 1.8, minZ: -0.62, maxZ: 0.32 });
  addPlaque(scene, 0, 2.35, -3.05, "REGISTRATION  1", 0x0b3a6e);
  addPlaque(scene, -2.3, 1.55, 0.28, "Please have photo ID and insurance card ready", 0x1f2933);

  return { monitor, position: { x: 0.38, z: -0.22 } };
}

function addWaiting(scene, targets) {
  const chairs = [];
  const rows = [
    { z: 3.15, facing: Math.PI },
    { z: 4.85, facing: Math.PI },
  ];
  const xs = [-5.15, -3.55, -1.95];
  let n = 1;
  for (const row of rows) {
    for (const x of xs) {
      const chair = makeChair(x, row.z, row.facing);
      chair.userData.kind = "chair";
      chair.userData.chairId = n;
      chair.userData.label = `Waiting chair ${n}`;
      chair.userData.sit = { x, z: row.z + 0.18, facing: row.facing };
      scene.add(chair);
      targets.push(chair);
      chairs.push(chair);
      n += 1;
    }
  }
  const table = box(0.7, 0.42, 0.7, new THREE.MeshStandardMaterial({ color: 0xb7bcc0, metalness: 0.2, roughness: 0.45 }), -3.55, 0.21, 6.15);
  scene.add(table);
  return chairs;
}

function makeChair(x, z, facing) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = facing;
  const frame = new THREE.MeshStandardMaterial({ color: 0x6a7278, metalness: 0.35, roughness: 0.4 });
  const vinyl = new THREE.MeshStandardMaterial({ color: 0x3d5a6e, roughness: 0.7 });
  group.add(box(0.5, 0.06, 0.46, vinyl, 0, 0.42, 0));
  group.add(box(0.5, 0.42, 0.06, vinyl, 0, 0.66, -0.2));
  group.add(box(0.05, 0.42, 0.05, frame, -0.22, 0.21, 0.18));
  group.add(box(0.05, 0.42, 0.05, frame, 0.22, 0.21, 0.18));
  group.add(box(0.05, 0.42, 0.05, frame, -0.22, 0.21, -0.18));
  group.add(box(0.05, 0.42, 0.05, frame, 0.22, 0.21, -0.18));
  group.add(box(0.04, 0.16, 0.4, frame, -0.26, 0.58, 0));
  group.add(box(0.04, 0.16, 0.4, frame, 0.26, 0.58, 0));
  return group;
}

function addTriageAlcove(scene) {
  const wall = new THREE.MeshStandardMaterial({ color: 0xe0e6ea, roughness: 0.88 });
  scene.add(box(0.12, 2.2, 2.4, wall, 4.15, 1.1, 2.4));
  addPlaque(scene, 5.4, 2.35, 1.25, "TRIAGE", 0x0b3a6e);
}

function addDoctorStation(scene) {
  const wood = new THREE.MeshStandardMaterial({ color: 0xc4b49a, roughness: 0.55 });
  scene.add(box(1.4, 0.92, 0.6, wood, -5.4, 0.46, -2.35));
  scene.add(box(0.46, 0.3, 0.04, new THREE.MeshStandardMaterial({
    color: 0x111820,
    emissive: 0x244a3a,
    emissiveIntensity: 0.3,
  }), -5.4, 1.28, -2.5));
  addPlaque(scene, -5.4, 2.2, -3.05, "ED PHYSICIAN", 0x0b3a6e);
}

function addWheelchair(scene, x, z) {
  const metal = new THREE.MeshStandardMaterial({ color: 0x8d949a, metalness: 0.5, roughness: 0.35 });
  const vinyl = new THREE.MeshStandardMaterial({ color: 0x2f3d4a, roughness: 0.7 });
  scene.add(box(0.55, 0.08, 0.5, vinyl, x, 0.5, z));
  scene.add(box(0.55, 0.4, 0.06, vinyl, x, 0.74, z - 0.22));
  const wheelL = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 8, 16), metal);
  wheelL.position.set(x - 0.3, 0.22, z);
  wheelL.rotation.y = Math.PI / 2;
  const wheelR = wheelL.clone();
  wheelR.position.x = x + 0.3;
  scene.add(wheelL, wheelR);
}

function addSignage(scene) {
  addPlaque(scene, 2.6, 2.15, 8.25, "HAVE ID AND INSURANCE READY", 0x1f2933);
  addPlaque(scene, -2.6, 1.7, 8.25, "HIPAA Notice of Privacy Practices posted", 0x4b5563);
}

function addPlaque(scene, x, y, z, text, color) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 180;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f4f1ea";
  ctx.fillRect(16, 20, 992, 140);
  ctx.strokeStyle = `#${color.toString(16).padStart(6, "0")}`;
  ctx.lineWidth = 8;
  ctx.strokeRect(16, 20, 992, 140);
  ctx.fillStyle = `#${color.toString(16).padStart(6, "0")}`;
  ctx.font = "700 48px Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 512, 90);
  const tex = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  sprite.position.set(x, y, z);
  sprite.scale.set(2.6, 0.46, 1);
  scene.add(sprite);
}

function box(w, h, d, material, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function speckle(hex, hex2) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = `#${hex.toString(16).padStart(6, "0")}`;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = `#${hex2.toString(16).padStart(6, "0")}`;
  for (let i = 0; i < 700; i++) ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function tileTex() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#efece3";
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = "#d2cdc0";
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 250);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function resolveZone(position) {
  const { x, z } = position;
  if (z > 7.4) return "Entrance";
  if (x > 3.8 && z > 0.6 && z < 4.2) return "Triage";
  if (x < -3.6 && z < 0.4) return "Physician station";
  if (z > 2.2 && z < 6.4 && x < -0.6) return "Waiting";
  if (z < 0.6 && x > -2 && x < 2) return "Registration 1";
  return "ED lobby";
}
