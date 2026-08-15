import * as THREE from "three";

export function createPerson({
  name,
  role,
  x = 0,
  z = 0,
  facing = 0,
  skin = 0xc68642,
  hair = 0x2a1a12,
  top = 0x1e3a5f,
  bottom = 0x1a2a3a,
  shoes = 0x222222,
  coat = null,
  hunched = false,
}) {
  const root = new THREE.Group();
  root.position.set(x, 0, z);
  root.rotation.y = facing;
  root.name = name;

  const skinMat = mat(skin, 0.72);
  const hairMat = mat(hair, 0.85);
  const topMat = mat(top, 0.78);
  const bottomMat = mat(bottom, 0.8);
  const shoeMat = mat(shoes, 0.55, 0.2);

  const hips = new THREE.Group();
  hips.position.y = 0.92;
  root.add(hips);

  const pelvis = mesh(new THREE.BoxGeometry(0.32, 0.16, 0.2), bottomMat, 0, -0.02, 0);
  hips.add(pelvis);

  const torso = mesh(new THREE.BoxGeometry(0.36, 0.48, 0.22), topMat, 0, 0.3, hunched ? 0.04 : 0);
  if (hunched) torso.rotation.x = 0.28;
  hips.add(torso);

  if (coat) {
    const coatMesh = mesh(new THREE.BoxGeometry(0.42, 0.62, 0.26), mat(coat, 0.7), 0, 0.22, -0.01);
    hips.add(coatMesh);
  }

  const neck = mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 8), skinMat, 0, 0.58, hunched ? 0.06 : 0);
  hips.add(neck);

  const head = mesh(new THREE.SphereGeometry(0.12, 14, 12), skinMat, 0, 0.72, hunched ? 0.08 : 0.02);
  hips.add(head);
  const hairMesh = mesh(new THREE.SphereGeometry(0.125, 14, 10), hairMat, 0, 0.78, hunched ? 0.06 : 0);
  hairMesh.scale.set(1, 0.7, 1.05);
  hips.add(hairMesh);

  const eyeMat = mat(0x1a1a1a, 0.4);
  hips.add(mesh(new THREE.SphereGeometry(0.018, 8, 8), eyeMat, -0.04, 0.74, 0.1 + (hunched ? 0.06 : 0)));
  hips.add(mesh(new THREE.SphereGeometry(0.018, 8, 8), eyeMat, 0.04, 0.74, 0.1 + (hunched ? 0.06 : 0)));

  const lArm = arm(skinMat, topMat, -1);
  const rArm = arm(skinMat, topMat, 1);
  lArm.group.position.set(-0.22, 0.46, 0);
  rArm.group.position.set(0.22, 0.46, 0);
  if (hunched) {
    lArm.group.rotation.x = -0.7;
    rArm.group.rotation.x = -0.35;
  }
  hips.add(lArm.group, rArm.group);

  const lLeg = leg(bottomMat, shoeMat, -1);
  const rLeg = leg(bottomMat, shoeMat, 1);
  root.add(lLeg.group, rLeg.group);

  const badge = makeBadge(name, role);
  badge.position.set(0.14, 1.28, 0.14);
  root.add(badge);

  const state = {
    x,
    z,
    facing,
    walk: null,
    sit: false,
    bob: 0,
  };

  function walkTo(tx, tz, speed = 1.15) {
    state.walk = { x: tx, z: tz, speed };
    state.sit = false;
    hips.position.y = 0.92;
  }

  function sitAt(tx, tz, facingY = 0) {
    state.walk = { x: tx, z: tz, speed: 1.05, thenSit: true, facingY };
  }

  function snap(tx, tz, face = facing) {
    state.walk = null;
    state.sit = false;
    root.position.set(tx, 0, tz);
    root.rotation.y = face;
    hips.position.y = 0.92;
    lLeg.group.rotation.x = 0;
    rLeg.group.rotation.x = 0;
    lArm.group.rotation.x = hunched ? -0.7 : 0;
    rArm.group.rotation.x = hunched ? -0.35 : 0;
  }

  function update(dt) {
    if (state.walk) {
      const dx = state.walk.x - root.position.x;
      const dz = state.walk.z - root.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.04) {
        root.position.x = state.walk.x;
        root.position.z = state.walk.z;
        if (state.walk.thenSit) {
          state.sit = true;
          root.rotation.y = state.walk.facingY;
          hips.position.y = 0.62;
          lLeg.group.rotation.x = -1.2;
          rLeg.group.rotation.x = -1.2;
        }
        state.walk = null;
        lArm.group.rotation.x = hunched ? -0.7 : 0;
        rArm.group.rotation.x = hunched ? -0.35 : 0;
        return;
      }
      const step = Math.min(dist, state.walk.speed * dt);
      root.position.x += (dx / dist) * step;
      root.position.z += (dz / dist) * step;
      root.rotation.y = Math.atan2(dx, dz);
      state.bob += dt * 10;
      hips.position.y = 0.92 + Math.abs(Math.sin(state.bob)) * 0.03;
      lArm.group.rotation.x = Math.sin(state.bob) * 0.45;
      rArm.group.rotation.x = -Math.sin(state.bob) * 0.45;
      lLeg.group.rotation.x = -Math.sin(state.bob) * 0.4;
      rLeg.group.rotation.x = Math.sin(state.bob) * 0.4;
    }
  }

  return {
    root,
    name,
    role,
    walkTo,
    sitAt,
    snap,
    update,
    get position() {
      return root.position;
    },
    get sitting() {
      return state.sit;
    },
    get walking() {
      return Boolean(state.walk);
    },
  };
}

function arm(skinMat, sleeveMat, side) {
  const group = new THREE.Group();
  const upper = mesh(new THREE.BoxGeometry(0.08, 0.28, 0.08), sleeveMat, side * 0.02, -0.12, 0);
  const lower = mesh(new THREE.BoxGeometry(0.07, 0.26, 0.07), skinMat, side * 0.02, -0.36, 0);
  group.add(upper, lower);
  return { group };
}

function leg(cloth, shoe, side) {
  const group = new THREE.Group();
  group.position.set(side * 0.09, 0.92, 0);
  const thigh = mesh(new THREE.BoxGeometry(0.11, 0.42, 0.12), cloth, 0, -0.22, 0);
  const shin = mesh(new THREE.BoxGeometry(0.1, 0.4, 0.11), cloth, 0, -0.62, 0);
  const foot = mesh(new THREE.BoxGeometry(0.1, 0.07, 0.2), shoe, 0, -0.84, 0.04);
  group.add(thigh, shin, foot);
  return { group };
}

function mesh(geo, material, x, y, z) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function mat(color, roughness, metalness = 0.04) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function makeBadge(name, role) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f4f6f8";
  ctx.fillRect(0, 0, 512, 160);
  ctx.fillStyle = "#0b3a6e";
  ctx.fillRect(0, 0, 28, 160);
  ctx.fillStyle = "#102033";
  ctx.font = "700 36px Segoe UI, sans-serif";
  ctx.fillText(name, 48, 70);
  ctx.fillStyle = "#4b5563";
  ctx.font = "400 28px Segoe UI, sans-serif";
  ctx.fillText(role, 48, 114);
  const tex = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  sprite.scale.set(0.42, 0.13, 1);
  return sprite;
}

export function createVitalsCart(x, z) {
  const root = new THREE.Group();
  root.position.set(x, 0, z);
  const metal = mat(0x8b9298, 0.4, 0.45);
  const dark = mat(0x1c2430, 0.5, 0.2);
  const pole = mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.15, 10), metal, 0, 0.7, 0);
  const base = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 16), dark, 0, 0.04, 0);
  const basket = mesh(new THREE.BoxGeometry(0.28, 0.08, 0.2), metal, 0, 0.42, 0);
  const monitor = mesh(new THREE.BoxGeometry(0.28, 0.22, 0.08), dark, 0, 1.22, 0.02);
  const screen = mesh(
    new THREE.BoxGeometry(0.24, 0.16, 0.01),
    new THREE.MeshStandardMaterial({
      color: 0x0a2a22,
      emissive: 0x1affb0,
      emissiveIntensity: 0.35,
    }),
    0,
    1.22,
    0.065,
  );
  const cuff = mesh(new THREE.TorusGeometry(0.07, 0.018, 8, 14), mat(0x2a2a2a, 0.7), 0.16, 0.7, 0);
  root.add(pole, base, basket, monitor, screen, cuff);
  return {
    root,
    moveTo(tx, tz) {
      root.position.x = tx;
      root.position.z = tz;
    },
  };
}
