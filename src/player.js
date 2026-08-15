import * as THREE from "three";

const EYE = 1.62;
const SPEED = 5.4;
const SPRINT = 8.6;
const RADIUS = 0.28;
const LOOK = 0.0024;

export function createPlayer(camera, domElement, colliders, spawn) {
  camera.rotation.order = "YXZ";
  let yaw = 0;
  let pitch = 0;

  function place(pose) {
    camera.position.set(pose.x, EYE, pose.z);
    camera.lookAt(pose.lookX, EYE, pose.lookZ);
    yaw = camera.rotation.y;
    pitch = camera.rotation.x;
  }

  place(spawn ?? { x: 0.2, z: -1.55, lookX: 0.2, lookZ: 6.5 });

  const keys = new Set();
  let pointerLocked = false;
  let dragging = false;
  let enabled = false;

  const onKey = (e, down) => {
    const typing = e.target.closest?.("input, textarea, select, [contenteditable]");
    if (typing || !enabled) {
      if (!down) keys.delete(e.code);
      return;
    }
    const k = e.code;
    if (down) keys.add(k);
    else keys.delete(k);
    if (
      [
        "KeyW",
        "KeyA",
        "KeyS",
        "KeyD",
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
        "Space",
      ].includes(k)
    ) {
      e.preventDefault();
    }
  };

  document.addEventListener("keydown", (e) => onKey(e, true));
  document.addEventListener("keyup", (e) => onKey(e, false));

  const canvas = domElement;

  canvas.addEventListener("click", () => {
    if (enabled && !pointerLocked) canvas.requestPointerLock?.();
  });

  document.addEventListener("pointerlockchange", () => {
    pointerLocked = document.pointerLockElement === canvas;
  });

  canvas.addEventListener("mousedown", (e) => {
    if (!enabled) return;
    if (e.button === 0 && !pointerLocked) dragging = true;
  });
  window.addEventListener("mouseup", () => {
    dragging = false;
  });
  window.addEventListener("mousemove", (e) => {
    if (!enabled) return;
    if (pointerLocked || dragging) look(e.movementX, e.movementY);
  });

  function look(dx, dy) {
    yaw -= dx * LOOK;
    pitch -= dy * LOOK;
    pitch = THREE.MathUtils.clamp(pitch, -1.2, 1.2);
    applyLook();
  }

  function applyLook() {
    camera.rotation.set(pitch, yaw, 0, "YXZ");
  }

  function collide(next) {
    for (const box of colliders) {
      const nx = Math.max(box.minX, Math.min(next.x, box.maxX));
      const nz = Math.max(box.minZ, Math.min(next.z, box.maxZ));
      const dx = next.x - nx;
      const dz = next.z - nz;
      const dist = Math.hypot(dx, dz);
      if (dist < RADIUS) {
        if (dist === 0) {
          next.x += RADIUS;
        } else {
          next.x += (dx / dist) * (RADIUS - dist);
          next.z += (dz / dist) * (RADIUS - dist);
        }
      }
    }
    next.x = THREE.MathUtils.clamp(next.x, -28, 30);
    next.z = THREE.MathUtils.clamp(next.z, -16, 16);
    return next;
  }

  function update(dt) {
    if (!enabled) return;
    if (keys.has("ArrowLeft")) look(14, 0);
    if (keys.has("ArrowRight")) look(-14, 0);
    if (keys.has("PageUp")) look(0, 14);
    if (keys.has("PageDown")) look(0, -14);

    const sprint = keys.has("ShiftLeft") || keys.has("ShiftRight");
    const speed = sprint ? SPRINT : SPEED;
    let mx = 0;
    let mz = 0;
    if (keys.has("KeyW") || keys.has("ArrowUp")) mz += 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) mz -= 1;
    if (keys.has("KeyA")) mx -= 1;
    if (keys.has("KeyD")) mx += 1;
    if (mx === 0 && mz === 0) {
      camera.position.y = EYE;
      return;
    }

    const len = Math.hypot(mx, mz);
    mx = (mx / len) * speed * dt;
    mz = (mz / len) * speed * dt;

    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    const p = camera.position;
    const next = collide({
      x: p.x - sin * mz + cos * mx,
      z: p.z - cos * mz - sin * mx,
    });
    p.x = next.x;
    p.z = next.z;
    p.y = EYE;
  }

  return {
    update,
    setPose(pose) {
      place(pose);
      yaw = camera.rotation.y;
      pitch = camera.rotation.x;
    },
    setEnabled(value) {
      enabled = value;
      if (!value) {
        dragging = false;
        if (document.pointerLockElement === canvas) document.exitPointerLock?.();
      }
    },
    isLooking: () => pointerLocked || dragging,
    lock() {
      if (enabled) canvas.requestPointerLock?.();
    },
    unlock() {
      if (document.pointerLockElement === canvas) document.exitPointerLock?.();
    },
    controls: {
      get isLocked() {
        return enabled;
      },
      lock() {
        if (enabled) canvas.requestPointerLock?.();
      },
      unlock() {
        if (document.pointerLockElement === canvas) document.exitPointerLock?.();
      },
    },
  };
}
