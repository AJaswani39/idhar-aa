import assert from "node:assert/strict";
import test from "node:test";
import { cosmicTimeText, createCosmicTime, setCosmicTime } from "./cosmicTime.js";
import { createRunState, GAME_PHASES, getRunAudioContext, getSceneDuration, reduceGamePhase } from "./gamePhaseEngine.js";
import { COSMIC_ACTIONS } from "./cosmicEngine.js";
import { AUDIO_CONTEXT } from "./cosmicHarmonicRegistry.js";

const options = (now) => ({ now, app: "time", roll: 0.22, presenceVariation: 0.9,
  settings: { intensity: "VENGEANCE", atmosphericAudio: true } });

function desktop(chapter = 1) {
  const run = reduceGamePhase(createRunState(true), { type: "boot-complete", now: 1000 });
  return { ...run, session: { ...run.session, story: { ...run.session.story, chapter } } };
}

const signal = (run, name, now = 2000) => reduceGamePhase(run, { type: "presence-action", signal: name, input: options(now) });

test("fictional projection supports six modes and never mutates its input", () => {
  const seed = setCosmicTime(createCosmicTime(), 1000);
  assert.equal(cosmicTimeText(seed, 4000), "08:43:22");
  const fast = setCosmicTime(seed, 4000, { mode: "accelerated", jump: 60 });
  assert.equal(cosmicTimeText(fast, 5000), "08:44:30");
  const reverse = setCosmicTime(fast, 5000, { mode: "reversed" });
  assert.equal(cosmicTimeText(reverse, 7000), "08:44:28");
  assert.equal(cosmicTimeText(setCosmicTime(reverse, 7000, { mode: "impossible", display: "03:69:420" }), 50000), "03:69:420");
  assert.equal(cosmicTimeText(setCosmicTime(reverse, 7000, { mode: "synchronized", display: "abhi, betu." }), 50000), "abhi, betu.");
  assert.equal(cosmicTimeText(setCosmicTime(reverse, 7000, { mode: "frozen" }), 50000), "08:44:28");
  assert.equal(cosmicTimeText(seed, 4000), "08:43:22");
});

test("Before Initialization runs once, logs its discovery, and restores the clock", () => {
  const start = desktop(5);
  const first = signal(start, "temporal-scan");
  assert.equal(first.session, start.session);
  assert.equal(cosmicTimeText(first.contamination.clock, 2100), "00:00:00");
  const reveal = reduceGamePhase(first, { type: "presence-frame", serial: first.presence.serial, frame: 0, now: 4800 });
  assert.equal(cosmicTimeText(reveal.contamination.clock, 4900), "BEFORE INITIALIZATION");
  assert.match(reveal.contamination.logs.at(-1).text, /predates/);
  const restored = reduceGamePhase(reveal, { type: "presence-cancel", now: 5200, reason: "test" });
  assert.equal(restored.contamination.clock.mode, "ordinary");
  assert.equal(restored.contamination.logs, reveal.contamination.logs);
  assert.equal(signal(restored, "temporal-scan", 5400).presence.active, null);
  assert.equal(signal(desktop(2), "temporal-scan").presence.active, null);
});

test("standby changes no story data, and activity wakes the existing session", () => {
  const run = desktop();
  const sleeping = signal(run, "standby");
  assert.equal(sleeping.presence.active.id, "standby");
  const awake = signal(sleeping, "activity", 2300);
  assert.equal(awake.presence.active, null);
  assert.equal(awake.session, run.session);
  const policy = reduceGamePhase(awake, { type: "contamination-power", enabled: false, now: 2400 });
  assert.equal(policy.contamination.standby, false);
  assert.equal(policy.session, run.session);
});

test("Cosmic Silence freezes fictional time and keeps the established outcome and timer", () => {
  const run = signal(desktop(5), "temporal-scan");
  const death = reduceGamePhase({ ...run, session: { ...run.session, displeasure: 95 } }, {
    type: "session", action: { type: "displeasure", change: COSMIC_ACTIONS.TERMINATE_INSTANCE }, horrorInput: options(3100),
  });
  assert.equal(death.phase, GAME_PHASES.COSMIC_SILENCE);
  assert.equal(death.presence.active, null);
  assert.equal(getRunAudioContext(death), AUDIO_CONTEXT.SILENT);
  assert.equal(getSceneDuration(death), 5000);
  assert.equal(cosmicTimeText(death.contamination.clock, 99999), "00:00:00");
  const stale = reduceGamePhase(death, { type: "presence-frame", serial: run.presence.serial, frame: 0, now: 100000 });
  assert.equal(stale, death);
});

test("missing, reversed and synchronized time enter through Presence without touching session state", () => {
  const base = desktop(4);
  const eligible = { ...base, presence: { ...base.presence, explored: 65000, nextAt: 1 } };
  for (const [roll, id, mode] of [[0, "missing", "accelerated"], [0.1, "reversal", "reversed"], [0.2, "authority", "synchronized"]]) {
    const run = reduceGamePhase(eligible, { type: "presence-action", signal: "observe", input: { ...options(40000), roll } });
    assert.equal(run.presence.active.id, id);
    assert.equal(run.contamination.clock.mode, mode);
    assert.equal(run.session, eligible.session);
    assert.equal(run.phase, GAME_PHASES.PLAYING);
    assert.equal(getRunAudioContext(run), AUDIO_CONTEXT.GAMEPLAY);
    assert.equal(getSceneDuration(run), null);
  }
});
