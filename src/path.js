import * as THREE from "three";

const TAPE = 0xc9a227;
const FLOOR_Y = 0.025;
const SPAWN = { x: 2.2, z: 0.05 };
const DOOR = { x: -5.6, z: 1.7 };

export function addFirstPath(scene) {
  const group = new THREE.Group();
  group.name = "firstPath";
  const toDispose = [];

  const tapeMat = new THREE.MeshBasicMaterial({
    color: TAPE,
    side: THREE.DoubleSide,
  });
  toDispose.push(tapeMat);

  const corner = { x: DOOR.x, z: SPAWN.z };
  addRibbon(group, toDispose, tapeMat, SPAWN, corner, 0.18);
  addRibbon(group, toDispose, tapeMat, corner, DOOR, 0.18);

  const chevronGeo = makeChevronGeometry();
  const chevronMat = new THREE.MeshStandardMaterial({
    color: 0x1f2933,
    roughness: 0.6,
  });
  toDispose.push(chevronGeo, chevronMat);
  placeChevrons(group, chevronGeo, chevronMat, SPAWN, corner, 0.85);
  placeChevrons(group, chevronGeo, chevronMat, corner, DOOR, 0.55);

  const label = makeWalkInLabel();
  if (label) {
    group.add(label.sprite);
    toDispose.push(label.tex, label.sprite.material);
  }

  scene.add(group);
  return {
    dispose() {
      scene.remove(group);
      while (group.children.length) group.remove(group.children[0]);
      for (const item of toDispose) item.dispose?.();
    },
  };
}

function addRibbon(group, toDispose, mat, a, b, width) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const len = Math.hypot(dx, dz);
  if (len < 0.05) return;
  const geo = new THREE.PlaneGeometry(width, len);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.rotation.z = -Math.atan2(dx, dz);
  mesh.position.set((a.x + b.x) / 2, FLOOR_Y, (a.z + b.z) / 2);
  group.add(mesh);
  toDispose.push(geo);
}

function makeChevronGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.16);
  shape.lineTo(0.12, -0.1);
  shape.lineTo(0.04, -0.1);
  shape.lineTo(0, 0);
  shape.lineTo(-0.04, -0.1);
  shape.lineTo(-0.12, -0.1);
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

function placeChevrons(group, geo, mat, a, b, spacing) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const len = Math.hypot(dx, dz);
  if (len < 0.2) return;
  const yaw = Math.atan2(dx, dz);
  const n = Math.max(1, Math.round(len / spacing));
  for (let i = 1; i <= n; i++) {
    const t = i / (n + 1);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = -yaw;
    mesh.position.set(a.x + dx * t, FLOOR_Y + 0.008, a.z + dz * t);
    group.add(mesh);
  }
}

function makeWalkInLabel() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "rgba(31, 41, 51, 0.88)";
  ctx.fillRect(48, 56, 928, 144);
  ctx.fillStyle = "#f4f1ea";
  ctx.font = "700 56px Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("Walk in this OR first", 512, 128);
  const tex = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  sprite.position.set(DOOR.x, 1.45, DOOR.z - 0.2);
  sprite.scale.set(2.8, 0.7, 1);
  return { sprite, tex };
}
