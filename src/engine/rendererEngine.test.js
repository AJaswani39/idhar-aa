import { test } from "node:test";
import assert from "node:assert/strict";
import { createCommunication, RENDERER_INTEGRITY, verifyCommunication } from "./communicationEngine.js";
import { AUDIO_CONTEXT } from "./cosmicHarmonicRegistry.js";
import { COSMIC_ACTIONS } from "./cosmicEngine.js";
import { SUMMONING_CHOICES } from "./consequenceEngine.js";
import { createRunState, GAME_PHASES, getFailsafeFrame, getRunAudioContext, getSceneDuration, reduceGamePhase } from "./gamePhaseEngine.js";
import { getCommunicationIntegrityMission } from "./missionEngine.js";
import { NZ_STAGE } from "./nullZoneEngine.js";
import { DIAGNOSTIC_SAMPLES, INCIDENT_REPORT, LIVE_WARNING } from "./rendererEngine.js";

const advance = reduceGamePhase;
const act = (run, type, fields) => advance(run, { type: "session", action: { type, ...fields } });
const complete = (run) => advance(run, { type: "scene-complete", phase: run.phase, scene: run.scene, failsafeScene: run.failsafeScene });

function returned() {
  const run = createRunState();
  return advance({
    ...run, phase: GAME_PHASES.NULL_ZONE,
    session: { ...run.session, story: { ...run.session.story, chapter: 4 }, nullZone: { ...run.session.nullZone, stage: NZ_STAGE.COMPLETE } },
  }, { type: "return-to-coneos" });
}

function openDiagnostics() {
  let run = advance(returned(), { type: "investigate-renderer" });
  for (let index = 0; index < 3; index += 1) run = complete(run);
  run = act(run, "open-archive", { id: INCIDENT_REPORT.id });
  return act(run, "open-diagnostics");
}

test("the renderer font and maternal intention are independently verifiable", () => {
  const fault = { renderedRegister: "vengeance", integrity: RENDERER_INTEGRITY.FAILED };
  const call = createCommunication("incident", "idhar aa.", "affection", "betu", fault);
  assert.equal(call.harmonic, "MAJOR_NINTH");
  assert.deepEqual(verifyCommunication(call), { visual: "FAILED", semantic: "VERIFIED" });
  assert.equal(verifyCommunication({ ...call, harmonic: "TRITONE_QUIET" }).semantic, "FAILED");
  const vengeance = createCommunication("real-gate", "idhar aa.", "vengeance", "vengeance");
  assert.equal(vengeance.harmonic, null);
  assert.deepEqual(DIAGNOSTIC_SAMPLES.map(({ communication }) => communication.harmonic), ["MAJOR_NINTH", "TRITONE_QUIET", "PETRUSHKA"]);
});

test("the incident moves through degraded, failed and corrected frames once, without touching displeasure", () => {
  const action = { type: "investigate-renderer" };
  const boot = createRunState(true);
  assert.equal(advance(boot, action), boot);
  const ready = returned();
  assert.equal(act(ready, "open-archive", { id: INCIDENT_REPORT.id }), ready);
  let run = advance(ready, action);
  assert.equal(run.session.renderer.integrity, RENDERER_INTEGRITY.DEGRADED);
  assert.equal(getRunAudioContext(run), AUDIO_CONTEXT.SILENT);
  run = complete(run);
  assert.equal(run.session.renderer.integrity, RENDERER_INTEGRITY.FAILED);
  assert.equal(getFailsafeFrame(run).communication.content, "idhar aa.");
  assert.equal(getRunAudioContext(run), AUDIO_CONTEXT.FAILSAFE);
  run = complete(run);
  assert.equal(run.session.renderer.integrity, RENDERER_INTEGRITY.DEGRADED);
  assert.equal(getFailsafeFrame(run).communication.renderedRegister, "betu");
  run = complete(run);
  assert.equal(run.phase, GAME_PHASES.PLAYING);
  assert.equal(run.session.renderer.investigated, true);
  assert.equal(run.session.renderer.history.length, 2);
  assert.equal(run.session.displeasure, ready.session.displeasure);
  assert.equal(run.snapshot, null);
  assert.equal(advance(run, action), run);
});

test("the puzzle requires all three correct answers and a live warning acknowledgement before restoration", () => {
  const open = openDiagnostics();
  assert.equal(open.session.renderer.reportRead, true);
  assert.equal(getRunAudioContext(open), AUDIO_CONTEXT.DIAGNOSTICS);
  assert.equal(act(open, "diagnostic-answer", { id: "A", answer: "affection" }), open);
  let run = act(open, "verify-harmonic-channel");
  assert.equal(getCommunicationIntegrityMission(run.session).completed, 4);
  assert.equal(act(run, "diagnostic-answer", { id: "A", answer: "warning" }), run);
  for (const { id, answer } of DIAGNOSTIC_SAMPLES) run = act(run, "diagnostic-answer", { id, answer });
  assert.equal(run.failsafeScene, "warning");
  assert.equal(getFailsafeFrame(run).communication, LIVE_WARNING);
  assert.equal(getSceneDuration(run), null);
  assert.equal(complete(run), run);
  assert.equal(advance(run, { type: "restore-renderer" }), run);
  run = advance(run, { type: "acknowledge-live-warning" });
  assert.equal(run.session.renderer.warningAcknowledged, true);
  run = advance(run, { type: "restore-renderer" });
  assert.equal(run.failsafeScene, "restoration");
  assert.equal(getFailsafeFrame(run).communication.harmonic, "SIX_NINE");
  assert.equal(run.session.renderer.restored, false);
  run = complete(run);
  assert.equal(run.session.renderer.integrity, RENDERER_INTEGRITY.OPERATIONAL);
  assert.equal(getCommunicationIntegrityMission(run.session).completed, 6);
  assert.equal(run.session.displeasure, open.session.displeasure);
  assert.equal(run.snapshot, null);
  assert.equal(advance(run, { type: "restore-renderer" }), run);
  assert.equal(createRunState().session.renderer.history.length, 0);
});

test("a real Death Gate supersedes the renderer incident and stale timers cannot skip consequences", () => {
  const incident = advance(returned(), { type: "investigate-renderer" });
  const gate = act(incident, "displeasure", { change: 100 });
  assert.equal(gate.phase, GAME_PHASES.COSMIC_SILENCE);
  assert.ok(gate.snapshot);
  assert.equal(getRunAudioContext(gate), AUDIO_CONTEXT.SILENT);
  const staleTimer = { type: "scene-complete", phase: incident.phase, scene: 0, failsafeScene: "anomaly" };
  assert.equal(advance(gate, staleTimer), gate);
  assert.equal(act(gate, "displeasure", { change: COSMIC_ACTIONS.APOLOGIZE }), gate);

  const summons = complete(complete(gate));
  for (const choice of Object.values(SUMMONING_CHOICES)) {
    let run = advance(summons, { type: "summon", choice });
    assert.equal(advance(run, { type: "summon", choice }), run);
    let consequenceFrames = 0;
    while (run.phase !== GAME_PHASES.ENDING) {
      assert.equal(advance(run, staleTimer), run);
      if (run.phase === GAME_PHASES.CONSEQUENCE && run.scene >= 0) consequenceFrames += 1;
      assert.ok(getSceneDuration(run) > 0);
      run = complete(run);
    }
    assert.ok(consequenceFrames >= 2);
  }
});
