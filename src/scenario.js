import * as THREE from "three";
import { patient, staff } from "./data.js";
import { createPerson, createVitalsCart } from "./people.js";
import { fillChart } from "./emr.js";
import { setPrompt, setSpeech, setLook, flashFail } from "./ui.js";

export function createScenario(scene, world, game, { onEmrOpen, onBusy }) {
  const maria = createPerson({
    name: "Maria Soto",
    role: "Walk-in",
    x: world.spots.patientStart.x,
    z: world.spots.patientStart.z,
    facing: Math.PI,
    skin: 0xc68642,
    hair: 0x3b2416,
    top: 0x6b5344,
    bottom: 0x4a4f3f,
    hunched: true,
  });
  maria.root.userData.kind = "patient";
  maria.root.userData.label = "Maria Soto";
  scene.add(maria.root);
  world.targets.push(maria.root);

  const reyes = createPerson({
    name: "J. Reyes, RN",
    role: "Triage",
    x: world.spots.nurse.x,
    z: world.spots.nurse.z,
    facing: -Math.PI / 2,
    skin: 0x8d5524,
    hair: 0x1a120c,
    top: 0x1e4d6b,
    bottom: 0x1e4d6b,
  });
  reyes.root.userData.kind = "nurse";
  reyes.root.userData.label = staff.nurse.badge;
  scene.add(reyes.root);
  world.targets.push(reyes.root);

  const patel = createPerson({
    name: "R. Patel, RN",
    role: "Floor",
    x: world.spots.float.x,
    z: world.spots.float.z,
    facing: Math.PI / 2,
    skin: 0xd4a574,
    hair: 0x2b1a10,
    top: 0x2a5a4a,
    bottom: 0x2a5a4a,
  });
  patel.root.userData.kind = "float";
  patel.root.userData.label = staff.float.badge;
  scene.add(patel.root);
  world.targets.push(patel.root);

  const doc = createPerson({
    name: "A. Okonkwo, MD",
    role: "ED Physician",
    x: world.spots.doctor.x,
    z: world.spots.doctor.z,
    facing: 0,
    skin: 0x5c3a24,
    hair: 0x111111,
    top: 0x1a2a3a,
    bottom: 0x1a2a3a,
    coat: 0xf3f1ea,
  });
  doc.root.userData.kind = "doctor";
  doc.root.userData.label = staff.doctor.badge;
  scene.add(doc.root);
  world.targets.push(doc.root);

  const cart = createVitalsCart(world.spots.cart.x, world.spots.cart.z);
  scene.add(cart.root);

  const raycaster = new THREE.Raycaster();
  const center = new THREE.Vector2(0, 0);

  let record = {};
  let vitals = null;
  let seatedChair = null;
  let focus = null;
  let vitalsTimer = 0;
  let takingVitals = false;
  let patrolT = 0;

  function start() {
    resetPeople();
    record = {};
    vitals = null;
    seatedChair = null;
    takingVitals = false;
    setSpeech("Maria Soto", patient.lines.greet);
    maria.walkTo(world.spots.window.x, world.spots.window.z, 1.05);
    game.startAttempt();
  }

  function retry() {
    document.getElementById("chart").hidden = true;
    resetPeople();
    record = {};
    vitals = null;
    seatedChair = null;
    takingVitals = false;
    setSpeech("Maria Soto", patient.lines.greet);
    maria.walkTo(world.spots.window.x, world.spots.window.z, 1.05);
    game.newAttempt();
  }

  function reset() {
    retry();
  }

  function resetPeople() {
    maria.snap(world.spots.patientStart.x, world.spots.patientStart.z, Math.PI);
    reyes.snap(world.spots.nurse.x, world.spots.nurse.z, -Math.PI / 2);
    patel.snap(world.spots.float.x, world.spots.float.z, Math.PI / 2);
    doc.snap(world.spots.doctor.x, world.spots.doctor.z, 0);
    cart.moveTo(world.spots.cart.x, world.spots.cart.z);
  }

  function ask(topic) {
    const map = {
      name: patient.lines.name,
      complaint: patient.lines.complaint,
      allergies: patient.lines.allergies,
      meds: patient.lines.meds,
      emergency: patient.lines.emergency,
    };
    setSpeech("Maria Soto", map[topic] ?? patient.lines.greet);
  }

  function stepOk(stepId, form) {
    Object.assign(record, form);
    onEmrOpen(false);
    game.clearStep();
  }

  function stepFail(message) {
    flashFail();
    onEmrOpen(false);
    game.missDetail(message);
  }

  function interact() {
    if (!game.isDo() || takingVitals) return;
    if (!focus) return;
    const need = game.expectedInteract();
    const kind = focus.kind;

    if (kind === "float") {
      setSpeech("Patel, RN", staff.float.speak);
      if (need === "nurse") {
        flashFail();
        game.missProcess("Patel is floor. Reyes takes walk-in vitals. You sent the wrong nurse.");
      }
      return;
    }

    if (kind !== need) {
      flashFail();
      game.missProcess(processLine(need, kind));
      return;
    }

    if (kind === "computer") {
      if (maria.walking) {
        setPrompt("Wait — she is still walking to the window.");
        return;
      }
      onEmrOpen(true, game.current().id);
      setPrompt(game.current().do, false);
      return;
    }

    if (kind === "chair") {
      seatedChair = focus;
      const sit = focus.object.userData.sit;
      maria.sitAt(sit.x, sit.z, sit.facing);
      setSpeech("Maria Soto", patient.lines.seated);
      game.clearStep();
      return;
    }

    if (kind === "nurse") {
      takingVitals = true;
      onBusy(true);
      const sit = seatedChair.object.userData.sit;
      reyes.walkTo(sit.x + 0.55, sit.z, 1.2);
      vitalsTimer = 3.2;
      setSpeech("Reyes, RN", staff.nurse.speak);
      setPrompt("Reyes is taking temperature, HR, RR, BP, SpO2, and pain.", false);
      return;
    }

    if (kind === "doctor") {
      fillChart(record, vitals);
      document.getElementById("chart").hidden = false;
      onBusy(false);
      setSpeech("Okonkwo, MD", staff.doctor.speak);
      game.clearStep();
    }
  }

  function update(dt, camera) {
    maria.update(dt);
    reyes.update(dt);
    patel.update(dt);
    doc.update(dt);

    patrolT += dt;
    if (!patel.walking && patrolT > 4) {
      patrolT = 0;
      const a = world.spots.float;
      const b = { x: -4.6, z: 5.6 };
      const atA = Math.hypot(patel.position.x - a.x, patel.position.z - a.z) < 0.3;
      patel.walkTo(atA ? b.x : a.x, atA ? b.z : a.z, 0.85);
    }

    if (takingVitals) {
      cart.moveTo(reyes.position.x + 0.35, reyes.position.z);
      if (!reyes.walking) {
        vitalsTimer -= dt;
        if (vitalsTimer <= 0) {
          vitals = patient.vitals;
          takingVitals = false;
          onBusy(false);
          setSpeech(
            "Reyes, RN",
            `Temp ${vitals.tempF} °F, HR ${vitals.hr}, RR ${vitals.rr}, BP ${vitals.sbp}/${vitals.dbp}, SpO2 ${vitals.spo2}% on room air.`,
          );
          game.clearStep();
        }
      }
    }

    raycaster.setFromCamera(center, camera);
    const hits = raycaster.intersectObjects(world.targets, true);
    focus = null;
    for (const hit of hits) {
      let obj = hit.object;
      while (obj && !obj.userData.kind) obj = obj.parent;
      if (obj?.userData.kind) {
        focus = { kind: obj.userData.kind, object: obj, label: obj.userData.label };
        break;
      }
    }

    if (focus) setLook(lookText(focus, game));
    else setLook("WASD walk · click to look · E uses what you are facing");
  }

  return { start, reset, retry, ask, stepOk, stepFail, interact, update };
}

function processLine(need, kind) {
  if (need === "computer") return "You skipped the computer. Registration is not on the board yet.";
  if (need === "chair") return "You skipped seating. She waits in a chair before vitals.";
  if (need === "nurse") return "You skipped Reyes. Vitals are not on the chart.";
  if (need === "doctor") return "Okonkwo sees the chart after vitals — not before.";
  return `Wrong station. This step needs the ${need}, not the ${kind}.`;
}

function lookText(focus, game) {
  if (!game.isDo()) return focus.label ?? "";
  const need = game.expectedInteract();
  if (focus.kind === "computer") return "Registration workstation — E to use the computer";
  if (focus.kind === "chair") return need === "chair" ? `${focus.label} — E to seat her` : focus.label;
  if (focus.kind === "nurse") return need === "nurse" ? "Reyes, RN — E to assign vitals" : staff.nurse.badge;
  if (focus.kind === "float") return "Patel, RN — floor, not triage";
  if (focus.kind === "doctor") return need === "doctor" ? "Okonkwo, MD — E to give him the chart" : staff.doctor.badge;
  if (focus.kind === "patient") return "Maria Elena Soto, 54 — walk-in";
  return focus.label ?? "";
}
