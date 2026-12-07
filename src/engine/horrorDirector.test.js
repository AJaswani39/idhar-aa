import test from "node:test";
import assert from "node:assert/strict";
import { advanceIntrusion, chooseIntrusion, createHorrorState, DEFAULT_HORROR, HORROR_EVENTS, proximityText, startIntrusion } from "./horrorDirector.js";
import { createRunState, GAME_PHASES, getRunAudioContext, reduceGamePhase } from "./gamePhaseEngine.js";
import { COSMIC_ACTIONS } from "./cosmicEngine.js";
import { AUDIO_CONTEXT, COSMIC_HARMONICS } from "./cosmicHarmonicRegistry.js";

function playing(displeasure = 0, chapter = 1) {
  const run = createRunState(true);
  return { ...run, phase: GAME_PHASES.PLAYING,
    session: { ...run.session, displeasure, story: { ...run.session.story, chapter } },
    horror: { ...run.horror, eligibleSince: 0 } };
}

const input = (overrides = {}) => ({ now: 90000, settings: DEFAULT_HORROR, roll: 0, ...overrides });
const observe = (run, options) => reduceGamePhase(run, { type: "horror-check", signal: "observe", input: input(options) });
const frame = (run) => reduceGamePhase(run, { type: "horror-frame", serial: run.horror.active.serial, frame: run.horror.active.frame });

test("optional intrusions respect rest, intensity, chapter, cooldown and the current conversation", () => {
  const run = playing();
  assert.equal(chooseIntrusion(run, "observe", input({ now: 1000 })), null);
  assert.equal(chooseIntrusion(run, "observe", input({ roll: 0.4 })), null);
  assert.equal(chooseIntrusion(run, "observe", input({ roll: 0.4, settings: { intensity: "COSMIC" } })), "phantom");
  assert.equal(chooseIntrusion(run, "observe", input({ app: "files" })), null);
  const chapterTwo = playing(0, 2);
  assert.equal(chooseIntrusion(chapterTwo, "observe", input({ app: "terminal" })), "window");
  assert.equal(chooseIntrusion(chapterTwo, "observe", input({ app: "terminal", communication: true })), null);
  const ended = frame(observe(chapterTwo, { app: "terminal" }));
  assert.equal(chooseIntrusion(ended, "observe", input({ now: 100000, app: "terminal" })), null);
});

test("a scripted caps warning can resolve and be disregarded without independently raising displeasure", () => {
  let run = reduceGamePhase(playing(60), { type: "session", action: { type: "displeasure", change: COSMIC_ACTIONS.DISCONNECT_NETWORK },
    horrorInput: input() });
  assert.equal(run.horror.active.id, "caps");
  assert.equal(getRunAudioContext(run), AUDIO_CONTEXT.HORROR);
  run = frame(run);
  assert.equal(run.horror.notice, "warning");
  assert.equal(run.session.displeasure, 80);
  run = reduceGamePhase(run, { type: "horror-check", signal: "disregard", input: input({ now: 92000 }) });
  assert.equal(run.horror.active.id, "keenchh");
  run = frame(run);
  assert.equal(run.horror.notice, "correction");
  assert.equal(run.session.displeasure, 80);
  run = reduceGamePhase(run, { type: "session", action: { type: "displeasure", change: COSMIC_ACTIONS.APOLOGIZE }, horrorInput: input() });
  assert.equal(run.horror.notice, null);
  assert.equal(run.session.displeasure, 60);
  assert.equal(run.snapshot, null);
});

test("the adaptive interruption has a silent lead-in and cannot survive the Death Gate", () => {
  const run = observe(playing(95), { adaptive: true });
  assert.equal(run.horror.active.id, "brink");
  assert.equal(HORROR_EVENTS.brink.frames[0].harmonic, undefined);
  const next = frame(run);
  assert.equal(HORROR_EVENTS.brink.frames[next.horror.active.frame].harmonic, "PETRUSHKA");
  assert.ok(COSMIC_HARMONICS.PETRUSHKA.contexts.includes(getRunAudioContext(next)));
  const death = reduceGamePhase(next, { type: "session", action: { type: "displeasure", change: COSMIC_ACTIONS.DISCONNECT_NETWORK },
    horrorInput: input({ adaptive: true }) });
  assert.equal(death.phase, GAME_PHASES.COSMIC_SILENCE);
  assert.equal(death.horror.active, null);
  assert.equal(getRunAudioContext(death), AUDIO_CONTEXT.SILENT);
  assert.equal(observe(death, { adaptive: true }), death);
});

test("window restoration leaves the session untouched and stale frame events cannot close another scare", () => {
  const original = playing(0, 2);
  const run = observe(original, { app: "terminal" });
  assert.equal(run.horror.active.id, "window");
  assert.equal(run.session, original.session);
  assert.equal(frame(run).session, original.session);
  const cancelled = reduceGamePhase(run, { type: "horror-window", app: "files" });
  assert.equal(cancelled.horror.active, null);
  assert.equal(cancelled.session, original.session);
  const state = startIntrusion(createHorrorState(), "phantom", 100, null);
  const next = startIntrusion(advanceIntrusion(state, 1, 0), "window", 200, "files");
  assert.equal(advanceIntrusion(next, 1, 0), next);
  assert.equal(chooseIntrusion({ ...original, phase: GAME_PHASES.NULL_ZONE }, "observe", input()), null);
  assert.equal(createRunState(true).horror.counts.phantom, undefined);
});

test("three fictional location queries schedule one proximity event and retain the command output", () => {
  let run = playing(0, 3);
  for (let i = 0; i < 3; i += 1) {
    run = reduceGamePhase(run, { type: "session", action: { type: "terminal-command", input: "cosmic --locate", now: 90000 },
      horrorInput: input({ app: "terminal" }) });
    assert.equal(run.session.terminal.output.at(-1), proximityText(i + 1));
  }
  assert.equal(run.horror.active.id, "proximity");
  run = frame(run);
  assert.equal(observe(run, { app: "terminal" }).horror.counts.proximity, 1);
});

test("interrupted pursuit and reprise are bounded and leave story state alone", () => {
  const initial = playing(90, 3);
  const danger = { ...initial, horror: { ...initial.horror, counts: { caps: 1 } } };
  const gap = observe(danger, { adaptive: true, settings: { intensity: "COSMIC" } });
  assert.equal(gap.horror.active.id, "pursuitGap");
  assert.equal(frame(gap).session, danger.session);
  assert.notEqual(chooseIntrusion(danger, "observe", input({
    adaptive: true, settings: { intensity: "VENGEANCE", disableJumpscares: true },
  })), "pursuitGap");
  const apology = reduceGamePhase(danger, { type: "session",
    action: { type: "displeasure", change: COSMIC_ACTIONS.APOLOGIZE }, horrorInput: input({ pursuitStarted: true }) });
  assert.equal(apology.horror.reconciledAt, 90000);
  const reconcile = reduceGamePhase(apology, { type: "session",
    action: { type: "dismiss-communication", id: apology.session.behavior.messages[0] } });
  const eligible = { now: 150000, settings: { intensity: "VENGEANCE" } };
  const callback = observe(reconcile, eligible);
  assert.equal(callback.horror.active.id, "reprise");
  const done = frame(callback);
  assert.equal(done.session, reconcile.session);
  assert.notEqual(observe(done, { ...eligible, now: 250000 }).horror.active?.id, "reprise");
  assert.notEqual(observe(reconcile, { ...eligible, musicBusy: true }).horror.active?.id, "reprise");
});
