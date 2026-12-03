import { test } from "node:test";
import assert from "node:assert/strict";
import { CLASSIFIED_DOCUMENTS } from "./archiveEngine.js";
import { COSMIC_ACTIONS } from "./cosmicEngine.js";
import { DREAD_EVENTS, FINAL_REPORT } from "./dreadEngine.js";
import { createRunState, GAME_PHASES, getSceneDuration, reduceGamePhase } from "./gamePhaseEngine.js";
import { getPostIsolationAssessment } from "./missionEngine.js";
import { NZ_STAGE } from "./nullZoneEngine.js";
import { COSMIC_AUDIO, createCosmicAudioPlayer } from "./soundEngine.js";
import { DOCUMENTS } from "./storyEngine.js";

const act = (run, action) => reduceGamePhase(run, { type: "session", action });
const boot = () => reduceGamePhase(createRunState(true), { type: "boot-complete" });
const change = (run, amount) => act(run, { type: "displeasure", change: amount });
const dismiss = (run, id) => act(run, { type: "dismiss-communication", id });
const research = (run, index) => act(run, { type: "recover-document", id: DOCUMENTS[index].id });
const complete = (run) => reduceGamePhase(run, { type: "scene-complete", phase: run.phase, scene: run.scene, dreadScene: run.dreadScene });
const investigate = (run) => act(run, { type: "post-isolation-investigate" });
const T = COSMIC_ACTIONS.TERMINATE_INSTANCE;
const A = COSMIC_ACTIONS.APOLOGIZE;

function returnFromIsolation() {
  const run = boot();
  return reduceGamePhase({
    ...run,
    phase: GAME_PHASES.NULL_ZONE,
    session: { ...run.session, story: { ...run.session.story, chapter: 4 },
      nullZone: { ...run.session.nullZone, stage: NZ_STAGE.COMPLETE } },
  }, { type: "return-to-coneos" });
}

test("apologies have diminishing returns and two distinct cooperative actions restore effectiveness", () => {
  let run = change(change(change(boot(), T), T), T);
  for (const expected of [55, 45, 40, 40, 40]) {
    run = change(run, A);
    assert.equal(run.session.displeasure, expected);
  }
  assert.ok(run.session.behavior.triggeredEvents.includes("apology-doubt"));
  run = research(research(run, 0), 0);
  assert.equal(run.session.behavior.apologyStreak, 5);
  run = research(change(run, A), 1);
  assert.equal(run.session.behavior.apologyStreak, 0);
  assert.ok(run.session.behavior.triggeredEvents.includes("acknowledgement"));
  run = change(run, A);
  assert.equal(run.session.displeasure, 20);

  run = change(run, T);
  assert.equal(run.session.behavior.offensesAfterApology, 1);
  assert.ok(run.session.behavior.triggeredEvents.includes("relapse"));
});

test("required archive reads and the first terminal disconnection cannot force the Death Gate", () => {
  let run = boot();
  for (const { id } of DOCUMENTS) run = act(run, { type: "recover-document", id });
  run = act(run, { type: "investigate-network" });
  run = act(run, { type: "restore-workstation" });
  run = change(run, 98);
  for (const { id } of CLASSIFIED_DOCUMENTS) run = act(run, { type: "open-archive", id, now: 0 });
  run = act(run, { type: "terminal-command", input: "cosmic --inspect", now: 0 });
  run = act(run, { type: "terminal-command", input: "cosmic --disconnect", now: 0 });
  assert.equal(run.session.displeasure, 99);
  assert.equal(run.phase, GAME_PHASES.PLAYING);
  assert.equal(run.session.terminal.disconnectAttempted, true);
  run = act(run, { type: "terminal-command", input: "cosmic --disconnect", now: 1 });
  assert.equal(run.phase, GAME_PHASES.COSMIC_SILENCE);
});

test("anticipation is free, one-shot, rate-limited, and preempted by behavior", () => {
  const cue = (run, id, now) => act(run, { type: "anticipate", id, now });
  const first = cue(boot(), "anticipate-termination", 1000);
  assert.equal(first.session.displeasure, 0);
  const cleared = dismiss(first, "anticipate-termination");
  assert.equal(cue(cleared, "anticipate-sealed", 2000), cleared);
  assert.equal(cue(cleared, "anticipate-termination", 30000), cleared);
  const second = cue(cleared, "anticipate-sealed", 30000);
  assert.deepEqual(second.session.behavior.messages, ["anticipate-sealed"]);
  const warned = change(change(second, T), T);
  assert.deepEqual(warned.session.behavior.messages, ["termination"]);
  assert.equal(cue(warned, "anticipate-apology", 60000), warned);
});

test("false silence restores the same session, pauses lesser events and always yields to the Death Gate", () => {
  const returned = act(returnFromIsolation(), { type: "inspect-classification" });
  assert.ok(returned.session.triggeredEvents.includes(DREAD_EVENTS.RECOVERY));
  const silence = investigate(returned);
  assert.equal(silence.phase, GAME_PHASES.DREAD);
  assert.equal(silence.snapshot, null);
  assert.equal(getSceneDuration(silence), 5000);
  assert.equal(act(silence, { type: "inspect-post-isolation-tasks" }), silence);
  assert.equal(act(silence, { type: "inactivity-due" }), silence);
  const message = complete(silence);
  assert.equal(getSceneDuration(message), 3200);
  const restored = complete(message);
  assert.equal(restored.session, silence.session);
  assert.deepEqual(getPostIsolationAssessment(restored.session), getPostIsolationAssessment(returned.session));
  assert.equal(restored.phase, GAME_PHASES.PLAYING);
  assert.equal(investigate(restored), restored);

  const reported = act(restored, { type: "open-archive", id: FINAL_REPORT.id, now: 0 });
  let renderer = investigate(reported);
  assert.equal(renderer.dreadScene, "renderer");
  for (let stage = 0; stage < 4; stage += 1) renderer = complete(renderer);
  assert.equal(renderer.phase, GAME_PHASES.PLAYING);
  assert.equal(investigate(renderer), renderer);

  const gate = change(silence, 100);
  assert.ok(gate.snapshot);
  assert.equal(gate.phase, GAME_PHASES.COSMIC_SILENCE);
  assert.equal(investigate(gate), gate);
  assert.equal(change(gate, A), gate);
  assert.equal(reduceGamePhase(gate, { type: "scene-complete", phase: silence.phase, scene: 0 }), gate);

  const fresh = createRunState(true);
  assert.equal(getPostIsolationAssessment(fresh.session), null);
  assert.deepEqual(fresh.session.dread.scenes, []);
  assert.deepEqual(fresh.session.behavior.cooperation, []);
  assert.equal(fresh.session.behavior.nextAnticipationAt, 0);
  assert.equal(fresh.session.behavior.apologyStreak, 0);
  assert.equal(fresh.session.triggeredEvents.includes(DREAD_EVENTS.RECOVERY), false);
});

test("audio cancellation stops every active and scheduled voice and resets scheduling", () => {
  const oscillators = [];
  const nodes = [];
  const context = {
    state: "running",
    currentTime: 4,
    createOscillator() {
      const oscillator = {
        frequency: {},
        connect() {},
        disconnect() { this.disconnected = true; },
        start(time) { this.startTime = time; },
        stop() { this.stops = (this.stops ?? 0) + 1; },
      };
      oscillators.push(oscillator);
      return oscillator;
    },
    createGain() {
      const node = {
        gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {},
        disconnect() { this.disconnected = true; },
      };
      nodes.push(node);
      return node;
    },
  };

  const player = createCosmicAudioPlayer();
  player.play(context, "NORMAL_CONNECTION");
  player.play(context, "SUSPICIOUS_ACTIVITY");
  assert.deepEqual(oscillators.slice(0, 3).map((voice) => voice.frequency.value), [523.25, 659.25, 783.99]);
  assert.deepEqual(oscillators.slice(0, 3).map((voice) => voice.startTime), [4, 4.18, 4.36]);
  assert.equal(oscillators[3].startTime, oscillators[4].startTime);
  assert.ok(oscillators[3].startTime > 4);
  player.cancel();
  player.cancel();
  assert.ok(oscillators.every((voice) => voice.stops === 2 && voice.disconnected && voice.onended === null));
  assert.ok(nodes.every((node) => node.disconnected));
  player.play(context, "INCOMPLETE_CONNECTION");
  assert.equal(oscillators[5].startTime, 4);
  assert.equal(oscillators.length, 7);
  assert.deepEqual(COSMIC_AUDIO.MANIFESTATION.frequencies, COSMIC_AUDIO.NORMAL_CONNECTION.frequencies);
  assert.equal(COSMIC_AUDIO.ANOMALOUS_CONNECTION.frequencies[2], 739.99);
});
