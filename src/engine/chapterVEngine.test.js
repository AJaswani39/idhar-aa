import assert from "node:assert/strict";
import test from "node:test";
import { CHAPTER_V_QUESTIONS, ORIGIN_RECORDS, connectionChoices } from "./chapterVEngine.js";
import { GAME_PHASES, createRunState, getRunAudioContext, getSceneDuration, reduceGamePhase } from "./gamePhaseEngine.js";
import { getMissionChapters, isChapterVReady } from "./missionEngine.js";
import { DREAD_EVENTS } from "./dreadEngine.js";
import { DIAGNOSTIC_SAMPLES } from "./rendererEngine.js";
import { AUDIO_CONTEXT, COSMIC_HARMONICS } from "./cosmicHarmonicRegistry.js";
import { harmonicInterruption } from "./musicPlayer.js";
import { COSMIC_ACTIONS } from "./cosmicEngine.js";

const chapterAction = (run, type, id) => reduceGamePhase(run, { type: "chapter-v", action: { type, id } });

function readyRun() {
  const run = createRunState(true);
  const { session } = run;
  return {
    ...run, phase: GAME_PHASES.PLAYING,
    session: {
      ...session, displeasure: 20, story: { ...session.story, chapter: 4, recoveredDocuments: ["sample"] },
      triggeredEvents: [DREAD_EVENTS.RECOVERY],
      dread: { ...session.dread, network: true, tasks: true, report: true, recoveryRead: true, dinnerRead: true },
      renderer: { ...session.renderer, investigated: true, reportRead: true, opened: true, verified: true,
        warningAcknowledged: true, solved: DIAGNOSTIC_SAMPLES.map(({ id }) => id), restored: true },
      behavior: { ...session.behavior, disconnectionAttempts: 1, apologies: 1 },
    },
  };
}

function investigate(run) {
  run = chapterAction(run, "access-archive");
  for (const { id } of ORIGIN_RECORDS) run = chapterAction(run, "read-origin", id);
  run = chapterAction(run, "inspect-registry", "operator");
  return chapterAction(run, "inspect-registry", "0");
}

function answerAll(run) {
  run = chapterAction(run, "initiate");
  for (const { id } of CHAPTER_V_QUESTIONS) {
    run = chapterAction(run, "ask", id);
    assert.equal(chapterAction(run, "ask", id), run);
    run = chapterAction(run, "acknowledge", id);
    assert.equal(chapterAction(run, "acknowledge", id), run);
  }
  return run;
}

const nextFrame = (run) => reduceGamePhase(run, { type: "scene-complete", phase: run.phase, scene: run.scene });

test("Chapter V needs both completed assessments and carries the existing session forward", () => {
  const ready = readyRun();
  assert.equal(isChapterVReady(ready.session), true);
  for (const session of [
    { ...ready.session, renderer: { ...ready.session.renderer, restored: false } },
    { ...ready.session, dread: { ...ready.session.dread, dinnerRead: false } },
  ]) {
    const blocked = { ...ready, session };
    assert.equal(chapterAction(blocked, "begin"), blocked);
  }
  const run = chapterAction(ready, "begin");
  assert.equal(run.session.story.chapter, 5);
  assert.equal(run.session.story.recoveredDocuments, ready.session.story.recoveredDocuments);
  assert.equal(run.session.behavior, ready.session.behavior);
  assert.equal(run.session.displeasure, ready.session.displeasure);
  assert.equal(chapterAction(run, "begin"), run);
  assert.equal(getMissionChapters(run.session).length, 5);
  assert.equal(getMissionChapters(run.session).at(-1).completed, 0);
});

test("origin records, registry and acknowledgements unlock the final choice exactly once", () => {
  const start = chapterAction(readyRun(), "begin");
  assert.equal(chapterAction(start, "read-origin", "identity"), start);
  const researched = investigate(start);
  assert.equal(chapterAction(researched, "read-origin", "identity"), researched);
  assert.equal(chapterAction(researched, "inspect-registry", "operator"), researched);
  assert.equal(getMissionChapters(researched.session).at(-1).completed, 6);
  assert.equal(chapterAction(researched, "decide", "accept"), researched);
  const run = answerAll(researched);
  assert.equal(getMissionChapters(run.session).at(-1).completed, 7);
  for (const [id, expected] of [["accept", "trust"], ["cooperate", "cooperation"],
    ["resist", "resistance"], ["reconcile", "reconciliation"]]) {
    const chosen = chapterAction(run, "decide", id);
    assert.equal(chosen.session.chapterV.relationship.decision, id);
    assert.ok(chosen.session.chapterV.relationship.commitments.includes(expected));
    assert.equal(chosen.session.chapterV.relationship.understanding.length, 5);
    assert.equal(chosen.session.chapterV.relationship.priorApologies, 1);
    assert.equal(chosen.session.displeasure, start.session.displeasure);
    assert.equal(chosen.session.behavior, start.session.behavior);
    assert.equal(chosen.phase, GAME_PHASES.CHAPTER_V_CONCLUSION);
    assert.equal(chapterAction(chosen, "decide", id), chosen);
    assert.equal(getMissionChapters(chosen.session).at(-1).completed, 8);
  }
  assert.equal(connectionChoices(createRunState().session.behavior).some(({ id }) => id === "reconcile"), false);
  assert.equal(createRunState(true).session.chapterV.relationship.decision, null);
});

test("the cinematic admits only its chime at the dialogue frame and cannot become a punishment", () => {
  let run = chapterAction(answerAll(investigate(chapterAction(readyRun(), "begin"))), "decide", "cooperate");
  assert.equal(getRunAudioContext(run), AUDIO_CONTEXT.SILENT);
  assert.ok(getSceneDuration(run) > 0);
  const first = run;
  run = nextFrame(run);
  assert.equal(getRunAudioContext(run), AUDIO_CONTEXT.CINEMATIC);
  assert.deepEqual(Object.values(COSMIC_HARMONICS).filter(({ contexts }) => contexts.includes(AUDIO_CONTEXT.CINEMATIC))
    .map(({ id }) => id), ["NORMAL_CONNECTION"]);
  assert.equal(reduceGamePhase(run, { type: "scene-complete", phase: first.phase, scene: first.scene }), run);
  run = nextFrame(run);
  assert.equal(run.session.chapterV.complete, true);
  assert.equal(run.snapshot, null);
  assert.equal(getSceneDuration(run), null);
  assert.equal(nextFrame(run), run);
  assert.equal(reduceGamePhase(run, { type: "return-from-chapter-v" }).phase, GAME_PHASES.PLAYING);
});

test("dialogue uses established harmonics and the Death Gate blocks all Chapter V actions", () => {
  for (const { response } of CHAPTER_V_QUESTIONS) {
    const entry = COSMIC_HARMONICS[response.harmonic];
    assert.ok(entry.contexts.includes(AUDIO_CONTEXT.GAMEPLAY));
    assert.ok(["DUCK", "PAUSE"].includes(harmonicInterruption(entry)));
  }
  const run = chapterAction(readyRun(), "begin");
  const death = reduceGamePhase({ ...run, session: { ...run.session, displeasure: 99 } },
    { type: "session", action: { type: "displeasure", change: COSMIC_ACTIONS.TERMINATE_INSTANCE } });
  assert.equal(death.phase, GAME_PHASES.COSMIC_SILENCE);
  assert.equal(death.snapshot.chapter, 5);
  assert.equal(chapterAction(death, "access-archive"), death);
});
