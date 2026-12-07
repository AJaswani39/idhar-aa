import assert from "node:assert/strict";
import test from "node:test";
import { createTutorialState, getTutorialObjectives, reduceTutorial, readOrientation, saveOrientation } from "./tutorialEngine.js";
import { createRunState } from "./gamePhaseEngine.js";

const open = (state, app) => reduceTutorial(state, { type: "open", app });
const act = (state, type) => reduceTutorial(state, { type });
const mark = (state, event) => reduceTutorial(state, { type: "event", event });

test("orientation needs real navigation, sample acknowledgement, ordered reconciliation and transport practice", () => {
  let training = open(createTutorialState(), "mission");
  assert.equal(act(training, "complete"), training);
  assert.equal(act(training, "apologize"), training);
  training = mark(training, "move");
  training = act(training, "close");
  training = open(training, "mission");
  assert.ok(getTutorialObjectives(training)[1].done);
  for (const event of ["document", "mail", "process", "communication"]) training = mark(training, event);
  for (const action of ["warning", "acknowledge-warning", "stop-behavior", "apologize"]) training = act(training, action);
  for (const event of ["select-track", "play", "pause", "volume", "repeat", "mute", "greeting"]) training = mark(training, event);
  assert.equal(mark(training, "greeting"), training);
  assert.equal(act(training, "complete").outcome, "completed");
  assert.equal(createTutorialState().events.length, 0);
});

test("training progress and completion do not change the clean Chapter I state", () => {
  const clean = createRunState(true);
  const state = ["document", "mail", "process", "communication"].reduce(mark, createTutorialState());
  assert.equal(state.events.length, 4);
  assert.deepEqual(createRunState(true), clean);
  assert.equal(clean.session.displeasure, 0);
  assert.equal(clean.session.story.chapter, 1);
  assert.equal(clean.session.story.recoveredDocuments.length, 0);
});

test("completion, skip and dismissed guidance persist independently from endings", () => {
  const entries = new Map([["idhar-aa.endings", '["E05"]']]);
  const storage = { getItem: (key) => entries.get(key), setItem: (key, value) => entries.set(key, value) };
  assert.equal(readOrientation(storage).outcome, null);
  const skipped = { outcome: "skipped", viewed: [], hints: true };
  saveOrientation(skipped, storage);
  assert.deepEqual(readOrientation(storage), skipped);
  const completed = { outcome: "completed", viewed: ["terminal"], hints: false };
  saveOrientation(completed, storage);
  assert.deepEqual(readOrientation(storage), completed);
  assert.equal(entries.get("idhar-aa.endings"), '["E05"]');
});
