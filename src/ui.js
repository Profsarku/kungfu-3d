import { campaign, steps } from "./data.js";

export function initUi(game, { onStart, onRetry }) {
  renderCampaign();
  renderSteps(game);

  document.getElementById("jack-start").addEventListener("click", () => {
    document.getElementById("boot").hidden = true;
    document.getElementById("hud").hidden = false;
    onStart();
  });

  document.getElementById("again").addEventListener("click", () => {
    hide("complete");
    hide("fail-shift");
    hide("chart");
    document.getElementById("hud").hidden = false;
    onRetry();
  });

  document.getElementById("fail-retry").addEventListener("click", () => {
    hide("fail-shift");
    document.getElementById("hud").hidden = false;
    onRetry();
  });

  document.getElementById("teach-go").addEventListener("click", () => {
    if (game.state.mode === "relearn") {
      game.finishRelearn();
      return;
    }
    game.beginDo();
  });

  game.onChange((snap) => paint(game, snap));
}

export function setPrompt(text, showKey = true) {
  const prompt = document.getElementById("prompt");
  const span = document.getElementById("prompt-skill");
  if (!text) {
    prompt.hidden = true;
    return;
  }
  prompt.hidden = false;
  const kbd = prompt.querySelector("kbd");
  if (kbd) kbd.hidden = !showKey;
  span.textContent = text;
}

export function setSpeech(who, text) {
  const el = document.getElementById("speech");
  if (!text) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  el.innerHTML = `<b>${who}</b> ${text}`;
}

export function setWhere(text) {
  document.getElementById("room-name").textContent = text;
}

export function setLook(text) {
  document.getElementById("room-look").textContent = text;
}

export function tickClock(seconds) {
  const m = String(Math.floor(seconds / 60)).padStart(2, "0");
  const s = String(Math.floor(seconds % 60)).padStart(2, "0");
  document.getElementById("clock").textContent = `${m}:${s}`;
}

export function flashFail() {
  const el = document.getElementById("fail-flash");
  el.hidden = false;
  window.setTimeout(() => {
    el.hidden = true;
  }, 280);
}

function paint(game, snap) {
  const step = snap.step;
  document.getElementById("hud-day").textContent = `Day ${snap.day} / ${campaign.daysTotal}`;
  document.getElementById("hud-attempt").textContent = `Try ${snap.attempt}`;
  document.getElementById("hud-score").textContent = String(snap.score);
  document.getElementById("hud-strikes").textContent = `${snap.strikes} / ${campaign.strikesToFail} strikes`;
  document.getElementById("hud-strikes").classList.toggle("hot", snap.strikes > 0);
  renderSteps(game);

  const teach = document.getElementById("teach");
  const fail = document.getElementById("fail-shift");
  const go = document.getElementById("teach-go");
  go.hidden = false;

  if (snap.mode === "fail") {
    teach.hidden = true;
    document.getElementById("hud").hidden = true;
    fail.hidden = false;
    document.getElementById("fail-copy").textContent =
      `${step.label} was still wrong. Three strikes. You repeat Day 1 from the first step.`;
    return;
  }

  if (snap.mode === "win") {
    teach.hidden = true;
    showComplete(game);
    return;
  }

  if (snap.mode === "quiz") {
    document.getElementById("chart").hidden = true;
    teach.hidden = false;
    fillQuiz(game, snap, step);
    return;
  }

  if (snap.mode === "teach" || snap.mode === "relearn") {
    teach.hidden = false;
    fillTeach(snap, step);
    return;
  }

  teach.hidden = true;
  if (snap.mode === "do" && step) setPrompt(step.do);
}

function fillTeach(snap, step) {
  const kicker = document.getElementById("teach-kicker");
  const title = document.getElementById("teach-title");
  const watch = document.getElementById("teach-watch");
  const facts = document.getElementById("teach-facts");
  const why = document.getElementById("teach-why");
  const go = document.getElementById("teach-go");
  document.getElementById("teach-quiz").hidden = true;

  const n = snap.index + 1;
  if (snap.mode === "relearn") {
    kicker.textContent = `RELEARN · Step ${n} of ${steps.length} · ${kindLabel(snap.relearnKind)}`;
    title.textContent = step.label;
    why.hidden = false;
    why.textContent = snap.relearnWhy;
    watch.textContent = step.teach;
    go.textContent = "Teach it again";
    document.getElementById("teach").classList.add("penalty");
  } else {
    kicker.textContent = `TEACH · Step ${n} of ${steps.length}`;
    title.textContent = step.label;
    why.hidden = true;
    watch.textContent = step.teach;
    go.textContent = "Now you do it";
    document.getElementById("teach").classList.remove("penalty");
  }

  facts.innerHTML = step.facts.map((f) => `<li>${f}</li>`).join("");
}

function fillQuiz(game, snap, step) {
  const n = snap.index + 1;
  document.getElementById("teach").classList.remove("penalty");
  document.getElementById("teach-kicker").textContent =
    `CHECK · After step ${n} of ${steps.length}`;
  document.getElementById("teach-title").textContent = step.label;
  document.getElementById("teach-why").hidden = true;
  document.getElementById("teach-watch").textContent =
    "You just did this. Prove you were paying attention.";
  document.getElementById("teach-facts").innerHTML = "";
  document.getElementById("teach-go").hidden = true;
  const box = document.getElementById("teach-quiz");
  box.hidden = false;
  document.getElementById("quiz-q").textContent = step.quiz.q;
  const opts = document.getElementById("quiz-opts");
  opts.innerHTML = "";
  step.quiz.options.forEach((label, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = label;
    btn.addEventListener("click", () => {
      if (i === step.quiz.answer) game.passQuiz();
      else game.failQuiz();
    });
    opts.appendChild(btn);
  });
}

function renderSteps(game) {
  const ol = document.getElementById("skill-list");
  const idx = game.state.index;
  const mode = game.state.mode;
  ol.innerHTML = steps
    .map((item, i) => {
      const done = i < idx || mode === "win";
      const here = i === idx && mode !== "win";
      const rel = game.state.relearned[item.id] > 0;
      return `<li class="${done ? "done" : ""} ${here ? "here" : ""} ${rel && !done ? "warn" : ""}"><span class="mark">${done ? "☑" : here ? "►" : "☐"}</span><span>${item.label}${rel && !done ? ` · relearn ×${game.state.relearned[item.id]}` : ""}</span></li>`;
    })
    .join("");
  const n = mode === "win" ? steps.length : idx;
  document.getElementById("progress-label").textContent = `${n} / ${steps.length} steps`;
  document.getElementById("progress-bar").style.width = `${(n / steps.length) * 100}%`;
}

function renderCampaign() {
  const host = document.getElementById("campaign-days");
  if (!host) return;
  host.innerHTML = campaign.days
    .map(
      (d) =>
        `<li class="${d.locked ? "locked" : "open"}"><b>Day ${d.day}</b> ${d.mission}</li>`,
    )
    .join("");
}

function kindLabel(kind) {
  if (kind === "detail") return "Missed a detail";
  if (kind === "process") return "Missed a process";
  if (kind === "attention") return "Wasn't paying attention";
  return "Penalty";
}

function hide(id) {
  document.getElementById(id).hidden = true;
}

export function showComplete(game) {
  document.getElementById("hud").hidden = true;
  document.getElementById("teach").hidden = true;
  document.getElementById("complete").hidden = false;
  const rel = Object.values(game.state.relearned).reduce((a, b) => a + b, 0);
  document.getElementById("complete-stats").textContent =
    `Score ${game.state.score} · Try ${game.state.attempt} · Relearns ${rel}. Day 2 unlocks when this stays clean.`;
}
