import * as THREE from "three";

// Port of ac-simulator-3d State.cpp into a tiny walk-up AHU.
const TEMP_DRIFT = 0.8; // deg / sec toward desiredTemp while on
const VENT_SPEED = 1.5; // ventOpenness units / sec
const WATER_FILL = 0.12; // waterLevel / sec while on
const TEMP_MIN = -10;
const TEMP_MAX = 40;
const GREEN = 0x00ff6a;
const METAL = 0x1a2420;
const WATER_H = 0.1; // unscaled water mesh height (meters)

export function createAc(scene, position = { x: 22.4, y: 0, z: 0 }) {
  let isOn = false;
  let desiredTemp = 24;
  let currentTemp = 30;
  let ventOpenness = 0;
  let waterLevel = 0;
  let labelKey = "";

  const root = new THREE.Group();
  root.position.set(position.x, position.y, position.z);
  // Local +Z is the front. Rotate so the front faces the AHU door (west).
  root.rotation.y = -Math.PI / 2;
  scene.add(root);

  const metalMat = new THREE.MeshStandardMaterial({
    color: METAL,
    metalness: 0.72,
    roughness: 0.32,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: GREEN,
    emissive: GREEN,
    emissiveIntensity: 0.45,
    metalness: 0.2,
    roughness: 0.4,
  });
  const flapMat = new THREE.MeshStandardMaterial({
    color: 0x0d2a1c,
    metalness: 0.55,
    roughness: 0.4,
    emissive: GREEN,
    emissiveIntensity: 0.08,
  });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x33ddaa,
    emissive: 0x00ff88,
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.7,
    roughness: 0.15,
    metalness: 0.1,
  });

  // --- casing ---
  const W = 1.5;
  const H = 1.55;
  const D = 0.7;
  const casing = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), metalMat);
  casing.position.set(0, H / 2, 0);
  root.add(casing);

  // Green edge strips so it reads as "matrix metal" from across the room.
  const strip = (w, h, d, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), accentMat);
    m.position.set(x, y, z);
    root.add(m);
  };
  strip(W + 0.02, 0.04, 0.04, 0, 0.08, D / 2 + 0.01);
  strip(W + 0.02, 0.04, 0.04, 0, H - 0.08, D / 2 + 0.01);
  strip(0.04, H, 0.04, -W / 2, H / 2, D / 2 + 0.01);
  strip(0.04, H, 0.04, W / 2, H / 2, D / 2 + 0.01);

  // --- vent flap (hinged at the top; 0 = closed, 1 = open) ---
  const ventW = 1.05;
  const ventH = 0.42;
  const hingeY = 1.12;
  const hinge = new THREE.Group();
  hinge.position.set(0, hingeY, D / 2 + 0.02);
  root.add(hinge);

  const flap = new THREE.Mesh(new THREE.BoxGeometry(ventW, ventH, 0.03), flapMat);
  flap.position.set(0, -ventH / 2, 0);
  hinge.add(flap);

  const ventFrame = new THREE.Mesh(
    new THREE.BoxGeometry(ventW + 0.08, ventH + 0.08, 0.02),
    accentMat,
  );
  ventFrame.position.set(0, hingeY - ventH / 2, D / 2 + 0.005);
  root.add(ventFrame);

  // --- power LED ---
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0x113322,
    emissive: GREEN,
    emissiveIntensity: 0.05,
  });
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.04), ledMat);
  led.position.set(W / 2 - 0.16, H - 0.22, D / 2 + 0.02);
  root.add(led);

  // --- condensate bowl in front of the unit ---
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.12, 20), metalMat);
  bowl.position.set(0, 0.06, D / 2 + 0.38);
  root.add(bowl);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.2, 0.018, 8, 20),
    accentMat,
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, 0.12, D / 2 + 0.38);
  root.add(rim);

  // Water grows from the bowl floor via scale.y (see updateVisuals).
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.15, WATER_H, 16), waterMat);
  water.position.set(0, 0.12 + WATER_H / 2, D / 2 + 0.38);
  root.add(water);

  // --- canvas label: ON/OFF + set / current temps ---
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const labelTex = new THREE.CanvasTexture(canvas);
  labelTex.minFilter = THREE.LinearFilter;
  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 0.36),
    new THREE.MeshBasicMaterial({ map: labelTex, toneMapped: false }),
  );
  label.position.set(0, 0.48, D / 2 + 0.021);
  root.add(label);

  function paintLabel() {
    const key = `${isOn}|${desiredTemp.toFixed(1)}|${currentTemp.toFixed(1)}`;
    if (key === labelKey) return;
    labelKey = key;

    ctx.fillStyle = "#04140c";
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = "#00ff6a";
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 240);

    ctx.fillStyle = isOn ? "#00ff6a" : "#335544";
    ctx.font = "700 52px Consolas, monospace";
    ctx.textAlign = "center";
    ctx.fillText(isOn ? "ON" : "OFF", 256, 78);

    ctx.fillStyle = "#00ff6a";
    ctx.font = "600 40px Consolas, monospace";
    ctx.fillText(`SET  ${desiredTemp.toFixed(1)} C`, 256, 148);
    ctx.fillText(`NOW  ${currentTemp.toFixed(1)} C`, 256, 210);
    labelTex.needsUpdate = true;
  }

  function updateVisuals() {
    // Closed = hanging over the grille. Open = swing out toward the player.
    hinge.rotation.x = -ventOpenness * (Math.PI * 0.55);
    flapMat.emissiveIntensity = 0.08 + ventOpenness * 0.35;
    ledMat.emissiveIntensity = isOn ? 0.95 : 0.05;

    const s = Math.max(waterLevel, 0.001);
    water.scale.y = s;
    water.position.y = 0.12 + (WATER_H * s) / 2;
    water.visible = waterLevel > 0.01;
    waterMat.emissiveIntensity = 0.15 + waterLevel * 0.4;

    paintLabel();
  }

  function update(dt) {
    const t = Math.max(0, dt);

    const ventTarget = isOn ? 1 : 0;
    if (ventOpenness < ventTarget) {
      ventOpenness = Math.min(ventTarget, ventOpenness + VENT_SPEED * t);
    } else if (ventOpenness > ventTarget) {
      ventOpenness = Math.max(ventTarget, ventOpenness - VENT_SPEED * t);
    }

    if (isOn) {
      const diff = desiredTemp - currentTemp;
      const step = TEMP_DRIFT * t;
      if (Math.abs(diff) <= step) currentTemp = desiredTemp;
      else currentTemp += Math.sign(diff) * step;

      waterLevel = Math.min(1, waterLevel + WATER_FILL * t);
    }

    updateVisuals();
  }

  function toggle() {
    isOn = !isOn;
    updateVisuals();
  }

  function nudgeTemp(delta) {
    desiredTemp = Math.min(TEMP_MAX, Math.max(TEMP_MIN, desiredTemp + delta));
    paintLabel();
  }

  function drain() {
    waterLevel = 0;
    updateVisuals();
  }

  function getState() {
    return { isOn, desiredTemp, currentTemp, ventOpenness, waterLevel };
  }

  updateVisuals();

  return {
    update,
    toggle,
    nudgeTemp,
    drain,
    getState,
    position: root.position,
  };
}
