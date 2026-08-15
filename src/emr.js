import { patient, hasAll, matchesAny, phoneDigits } from "./data.js";

export function bindEmr({ onAsk, onStepOk, onStepFail, onClose }) {
  const root = document.getElementById("emr");
  const form = document.getElementById("emr-form");
  const errors = document.getElementById("emr-errors");
  let currentId = "identify";

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const result = validateStep(currentId, readForm());
    if (result.ok) {
      errors.hidden = true;
      onStepOk(currentId, readForm());
    } else {
      errors.hidden = false;
      errors.innerHTML = result.errors.map((line) => `<li>${line}</li>`).join("");
      onStepFail(result.message);
    }
  });

  root.querySelectorAll("[data-ask]").forEach((btn) => {
    btn.addEventListener("click", () => onAsk(btn.dataset.ask));
  });

  document.getElementById("emr-close").addEventListener("click", () => onClose());

  return {
    open(stepId) {
      currentId = stepId;
      showStep(stepId);
      root.hidden = false;
      const first = root.querySelector(`[data-step="${stepId}"] input, [data-step="${stepId}"] textarea`);
      first?.focus();
    },
    close() {
      root.hidden = true;
    },
    isOpen() {
      return !root.hidden;
    },
    reset() {
      form.reset();
      errors.hidden = true;
    },
  };
}

export function fillChart(record, vitals) {
  const v = vitals;
  document.getElementById("chart-banner").textContent =
    `${patient.legalName}   ${patient.dob}   ${patient.age}${patient.sex}   MRN ${patient.mrn}`;
  document.getElementById("chart-body").innerHTML = `
    <section>
      <h3>Visit</h3>
      <p><b>Arrival</b> Walk-in · Registration 1</p>
      <p><b>Chief complaint</b> ${escapeHtml(record.complaint)}</p>
    </section>
    <section class="allergy">
      <h3>Allergies</h3>
      <p>Penicillin — Rash</p>
    </section>
    <section>
      <h3>Home medications</h3>
      <p>Lisinopril 10 mg daily</p>
      <p>Metformin 500 mg BID</p>
    </section>
    <section>
      <h3>Emergency contact</h3>
      <p>${escapeHtml(record.emergencyName)} · Husband · ${escapeHtml(record.emergencyPhone)}</p>
    </section>
    <section>
      <h3>Vitals — ${v ? "Reyes, J. RN" : "not taken"}</h3>
      ${
        v
          ? `<table>
        <tr><th>Temp</th><td>${v.tempF} °F (${v.tempC} °C)</td></tr>
        <tr><th>HR</th><td>${v.hr} /min</td></tr>
        <tr><th>RR</th><td>${v.rr} /min</td></tr>
        <tr><th>BP</th><td>${v.sbp}/${v.dbp} mmHg</td></tr>
        <tr><th>SpO2</th><td>${v.spo2}% ${v.spo2Note}</td></tr>
        <tr><th>Pain</th><td>${v.pain}/10 ${v.painNote}</td></tr>
      </table>`
          : "<p>No vitals on the chart yet.</p>"
      }
    </section>
  `;
}

function showStep(stepId) {
  document.querySelectorAll("#emr-form [data-step]").forEach((el) => {
    el.hidden = el.dataset.step !== stepId;
  });
  const save = document.getElementById("emr-save");
  save.textContent = stepId === "emergency" ? "Save to tracking board" : "Lock this step";
}

function readForm() {
  const g = (id) => document.getElementById(id).value;
  return {
    name: g("emr-name"),
    dob: g("emr-dob"),
    complaint: g("emr-complaint"),
    allergies: g("emr-allergies"),
    meds: g("emr-meds"),
    emergencyName: g("emr-e-name"),
    emergencyPhone: g("emr-e-phone"),
  };
}

function validateStep(stepId, input) {
  if (stepId === "identify") {
    const nameOk = matchesAny(input.name, patient.aliases);
    const dobOk = matchesAny(input.dob, patient.dobAliases);
    const errors = [];
    if (!nameOk) errors.push("Name does not match the patient at the window.");
    if (!dobOk) errors.push("Date of birth must be 03/12/1972 — what she said.");
    return {
      ok: errors.length === 0,
      errors,
      message: errors[0] ?? "Identify was wrong.",
    };
  }
  if (stepId === "complaint") {
    const ok = hasAll(input.complaint, patient.complaintMustInclude);
    return {
      ok,
      errors: ok ? [] : ["Chief complaint must include fever and cough — her words, not a diagnosis."],
      message: "You did not enter the complaint she said.",
    };
  }
  if (stepId === "allergies-meds") {
    const ok =
      matchesAny(input.allergies, patient.allergyAliases) && hasAll(input.meds, patient.medMustInclude);
    return {
      ok,
      errors: ok ? [] : ["Allergies must include penicillin. Meds must include lisinopril and metformin."],
      message: "Allergy or home meds are wrong. That is a detail miss.",
    };
  }
  if (stepId === "emergency") {
    const phoneOk = phoneDigits(input.emergencyPhone) === "5550148";
    const ok = matchesAny(input.emergencyName, patient.emergency.nameAliases) && phoneOk;
    return {
      ok,
      errors: ok ? [] : ["Emergency contact is Luis Soto, 555-0148."],
      message: "Emergency contact is wrong.",
    };
  }
  return { ok: false, errors: ["Unknown step"], message: "Unknown step" };
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
