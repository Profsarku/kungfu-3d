import { campaign, steps, stepById, stepIndex } from "./data.js";

const listeners = [];

export function createGame() {
  const state = {
    day: 1,
    attempt: 1,
    score: 0,
    strikes: 0,
    index: 0,
    mode: "idle", // idle | teach | quiz | do | relearn | fail | win
    relearnWhy: "",
    relearnKind: "",
    quizPassed: false,
    failedDays: 0,
    stepTries: Object.fromEntries(steps.map((s) => [s.id, 0])),
    relearned: Object.fromEntries(steps.map((s) => [s.id, 0])),
  };

  function emit() {
    for (const fn of listeners) fn({ ...state, step: current() });
  }

  function current() {
    return steps[state.index];
  }

  function startAttempt() {
    state.index = 0;
    state.mode = "teach";
    state.quizPassed = false;
    state.relearnWhy = "";
    state.strikes = 0;
    state.relearned = Object.fromEntries(steps.map((s) => [s.id, 0]));
    emit();
    return current();
  }

  function newAttempt() {
    state.attempt += 1;
    return startAttempt();
  }

  function beginDo() {
    state.mode = "do";
    emit();
  }

  function passQuiz() {
    addScore(campaign.points.quizClean);
    return advance();
  }

  function failQuiz() {
    state.relearnKind = "attention";
    state.relearnWhy = "You did not pay attention. That step is taught again.";
    addScore(campaign.points.missAttention);
    state.relearned[current().id] += 1;
    state.quizPassed = false;
    state.mode = strike() ? "fail" : "relearn";
    emit();
  }

  function clearStep() {
    addScore(campaign.points.stepClear);
    if (current().quiz) {
      state.mode = "quiz";
      emit();
      return { done: false, quiz: true };
    }
    return advance();
  }

  function advance() {
    if (state.index >= steps.length - 1) {
      state.mode = "win";
      emit();
      return { done: true };
    }
    state.index += 1;
    state.mode = "teach";
    emit();
    return { done: false, step: current() };
  }

  function missDetail(message) {
    state.stepTries[current().id] += 1;
    state.relearned[current().id] += 1;
    state.relearnKind = "detail";
    state.relearnWhy = message;
    addScore(campaign.points.missDetail);
    state.quizPassed = false;
    state.mode = strike() ? "fail" : "relearn";
    emit();
  }

  function missProcess(message) {
    state.stepTries[current().id] += 1;
    state.relearned[current().id] += 1;
    state.relearnKind = "process";
    state.relearnWhy = message;
    addScore(campaign.points.missProcess);
    state.quizPassed = false;
    state.mode = strike() ? "fail" : "relearn";
    emit();
  }

  function finishRelearn() {
    state.mode = "teach";
    state.quizPassed = false;
    emit();
  }

  function addScore(delta) {
    state.score = Math.max(0, state.score + delta);
  }

  function strike() {
    state.strikes += 1;
    if (state.strikes >= campaign.strikesToFail) {
      state.failedDays += 1;
      return true;
    }
    return false;
  }

  return {
    state,
    current,
    startAttempt,
    newAttempt,
    beginDo,
    passQuiz,
    failQuiz,
    clearStep,
    missDetail,
    missProcess,
    finishRelearn,
    onChange(fn) {
      listeners.push(fn);
      fn({ ...state, step: current() });
    },
    isDo() {
      return state.mode === "do";
    },
    isTeachish() {
      return state.mode === "teach" || state.mode === "relearn" || state.mode === "quiz";
    },
    expectedInteract() {
      return current()?.interact;
    },
    stepNumber() {
      return stepIndex(current().id) + 1;
    },
  };
}

export { stepById };
