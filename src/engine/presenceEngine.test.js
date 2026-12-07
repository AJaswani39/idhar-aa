import assert from "node:assert/strict";
import test from "node:test";
import { createPresenceAudio } from "./presenceAudio.js";
import { createRunState, GAME_PHASES, reduceGamePhase } from "./gamePhaseEngine.js";
import { COSMIC_ACTIONS } from "./cosmicEngine.js";
import { presenceCommunication, presenceFrames } from "./presenceEngine.js";
import { AUDIO_CONTEXT, COSMIC_HARMONICS } from "./cosmicHarmonicRegistry.js";

const input = (values = {}) => ({ now: 90000, roll: 0, presenceVariation: 0.55,
  settings: { intensity: "STANDARD", atmosphericAudio: true }, ...values });

function desktop(chapter = 1) {
  const run = createRunState();
  return { ...run, phase: GAME_PHASES.PLAYING,
    session: { ...run.session, story: { ...run.session.story, chapter } },
    presence: { ...run.presence, explored: 30000, nextAt: 50000 } };
}

const observe = (run, signal = "observe", values) => reduceGamePhase(run, {
  type: "presence-action", signal, input: input(values),
});
const step = (run) => reduceGamePhase(run, { type: "presence-frame",
  serial: run.presence.active.serial, frame: run.presence.active.frame, now: 99000 });

test("zero-displeasure exploration can expose an anomaly and preserves the session by reference", () => {
  const run = desktop();
  const shown = observe(run, "app:files", { app: "files" });
  assert.equal(shown.presence.active.id, "anomaly");
  assert.match(shown.presence.active.frames[0].diagnostic, /UNINDEXED/);
  assert.equal(shown.session, run.session);
  assert.equal(shown.session.displeasure, 0);
  const closed = observe(shown, "app:network", { app: "network", now: 92500 });
  assert.equal(closed.presence.active, null);
  assert.equal(closed.session, run.session);
  assert.equal(observe(closed, "app:files", { app: "files", now: 94000 }).presence.active, null);
});

test("awareness tracks repeated fictional actions and retreat changes the line exactly once", () => {
  let run = desktop(3);
  for (let i = 0; i < 3; i += 1) run = observe(run, "app:network", { app: "network", roll: 0.95, now: 90000 + i });
  assert.equal(presenceCommunication(run.presence.active).content, "phir se, betu?");
  const hover = observe(desktop(3), "hover", { roll: 0.95 });
  assert.equal(presenceCommunication(hover.presence.active).content, "soch kya rahe ho, betu?");
  const retreat = observe(hover, "retreat", { roll: 0.95, now: 91000 });
  assert.equal(presenceCommunication(retreat.presence.active).content, "good.");
  assert.equal(observe(retreat, "retreat", { now: 92000 }).presence.active.frame, 1);
});

test("the unanswered chime and silent encounters keep atmospheric music distinct from canonical warnings", () => {
  const lone = presenceFrames("unanswered", { roll: 0.1 });
  const extended = presenceFrames("unanswered", { roll: 0.55 });
  assert.equal(lone[0].harmonic, "NORMAL_CONNECTION");
  assert.ok(lone.every((stage) => !stage.reply));
  assert.ok(extended.some((stage) => stage.shadow));
  assert.ok(extended.some((stage) => stage.ambient === 0));
  assert.ok(presenceFrames("nothing").every((stage) => !stage.reply && !stage.harmonic));
  assert.deepEqual(Object.values(COSMIC_HARMONICS).filter(({ contexts }) => contexts.includes(AUDIO_CONTEXT.PRESENCE))
    .map(({ id }) => id).sort(), ["INCOMPLETE_CONNECTION", "MAJOR_NINTH", "MYSTIC", "NORMAL_CONNECTION", "SIX_NINE"]);
});

test("story, pursuit and Death Gate cancel encounters and reject old frame callbacks", () => {
  const original = observe(desktop(5), "app:files", { app: "files" });
  const faded = step(original);
  assert.equal(faded.presence.active, null);
  const stale = step(original);
  assert.equal(stale.session, original.session);
  assert.equal(observe(original, "observe", { adaptive: true }).presence.active, null);
  assert.equal(observe(original, "observe", { communication: true }).presence.active, null);
  const justReconciled = { ...desktop(5), horror: { ...original.horror, reconciledAt: 85000 } };
  assert.equal(observe(justReconciled).presence.active, null);
  assert.ok(observe(justReconciled, "observe", { now: 119000 }).presence.active);
  const death = reduceGamePhase({ ...original, session: { ...original.session, displeasure: 90 } }, {
    type: "session", action: { type: "displeasure", change: COSMIC_ACTIONS.TERMINATE_INSTANCE }, horrorInput: input(),
  });
  assert.equal(death.phase, GAME_PHASES.COSMIC_SILENCE);
  assert.equal(death.presence.active, null);
  const staleAction = { type: "presence-frame", serial: original.presence.serial, frame: 0, now: 100000 };
  assert.equal(reduceGamePhase(death, staleAction), death);
  assert.equal(observe({ ...desktop(4), phase: GAME_PHASES.NULL_ZONE }).presence.active, null);
});

test("presence audio fades without reallocating and hard cancellation disconnects every node", () => {
  const nodes = [];
  const param = { setValueAtTime() {}, setTargetAtTime() {}, exponentialRampToValueAtTime() {} };
  const make = () => {
    const node = { gain: param, frequency: param, connect() {}, disconnect() { this.disconnected = true; },
      start() {}, stop() { this.stopped = true; } };
    nodes.push(node);
    return node;
  };
  const context = { state: "running", currentTime: 1, createGain: make, createBiquadFilter: make, createOscillator: make };
  const audio = createPresenceAudio({ bus: (_, id) => { assert.equal(id, "ambient"); return {}; } });
  audio.update(context, "descent", 0.5);
  assert.equal(nodes.length, 5);
  audio.update(context, "descent", 0);
  assert.equal(nodes.length, 5);
  audio.stop();
  assert.ok(nodes.every((node) => node.disconnected));
  assert.ok(nodes.slice(2).every((node) => node.stopped));
  audio.stop();
});
