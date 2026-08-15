import * as THREE from "three";
import { createWorld, resolveZone } from "./world.js";
import { createPlayer } from "./player.js";
import { initUi, tickClock, setWhere } from "./ui.js";
import { bindEmr } from "./emr.js";
import { createScenario } from "./scenario.js";
import { createGame } from "./game.js";

const viewport = document.getElementById("viewport");

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
viewport.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.08, 80);

const world = createWorld(scene);
const player = createPlayer(camera, renderer.domElement, world.colliders, world.spots.player);
const game = createGame();

let last = performance.now();
let elapsed = 0;
let started = false;
let busy = false;

renderer.domElement.tabIndex = 0;
renderer.domElement.style.touchAction = "none";
renderer.domElement.style.outline = "none";

const emr = bindEmr({
  onAsk: (topic) => scenario.ask(topic),
  onStepOk: (id, form) => scenario.stepOk(id, form),
  onStepFail: (message) => scenario.stepFail(message),
  onClose: () => closeEmr(),
});

const scenario = createScenario(scene, world, game, {
  onEmrOpen: (open, stepId) => {
    if (open) openEmr(stepId);
    else closeEmr();
  },
  onBusy: (value) => {
    busy = value;
    player.setEnabled(started && !value && !emr.isOpen() && game.state.mode !== "fail");
  },
});

initUi(game, {
  onStart: () => beginShift(false),
  onRetry: () => beginShift(true),
});

game.onChange((snap) => {
  const canWalk = snap.mode === "do" || snap.mode === "teach" || snap.mode === "relearn";
  player.setEnabled(started && !busy && !emr.isOpen() && canWalk);
});

function beginShift(retry) {
  started = true;
  busy = false;
  elapsed = 0;
  emr.reset();
  player.setPose(world.spots.player);
  player.setEnabled(true);
  renderer.domElement.focus();
  if (retry) scenario.retry();
  else scenario.start();
}

function openEmr(stepId) {
  player.setEnabled(false);
  emr.open(stepId ?? game.current().id);
}

function closeEmr() {
  emr.close();
  if (started && !busy && game.isDo()) {
    player.setEnabled(true);
    renderer.domElement.focus();
  }
}

document.addEventListener("keydown", (e) => {
  if (e.target.closest("#emr") || e.target.closest("#chart") || e.target.closest("#boot") || e.target.closest("#teach")) {
    return;
  }
  if (!started) return;
  if (e.code === "Escape" && emr.isOpen()) {
    closeEmr();
    return;
  }
  if (e.code === "KeyE" && !emr.isOpen() && !busy) scenario.interact();
});

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (started) {
    elapsed += dt;
    player.update(dt);
    scenario.update(dt, camera);
    setWhere(resolveZone(camera.position));
  }
  tickClock(elapsed);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
