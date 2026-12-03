import { test } from "node:test";
import assert from "node:assert/strict";
import { CLASSIFIED_DOCUMENTS } from "./archiveEngine.js";
import { COSMIC_ACTIONS } from "./cosmicEngine.js";
import { COSMIC_EVENTS } from "./cosmicEventEngine.js";
import { createRunState, GAME_PHASES, reduceGamePhase } from "./gamePhaseEngine.js";
import { DREAD_EVENTS, FINAL_REPORT } from "./dreadEngine.js";
import { getAvailableMail, getUnreadCount } from "./mailEngine.js";
import { getMissionChapters, getPostIsolationAssessment } from "./missionEngine.js";
import { ANOMALIES, getNullZoneDelay, NULL_ZONE_RECORDS, NZ_STAGE, SUBSYSTEMS } from "./nullZoneEngine.js";
import { DOCUMENTS } from "./storyEngine.js";

const act = (run, action) => reduceGamePhase(run, { type: "session", action });
const terminal = (run, input) => act(run, { type: "terminal-command", input, now: 100 });
const open = (run, id) => act(run, { type: "open-archive", id, now: 100 });
const nz = (run, type, id) => reduceGamePhase(run, { type: "null-zone", action: { type, id } });
const tick = (run, stage = run.session.nullZone.stage) => reduceGamePhase(run, {
  type: "null-zone", action: { type: "elapsed", stage },
});
const returnToDesktop = (run) => reduceGamePhase(run, { type: "return-to-coneos" });
const mission = (run) => getMissionChapters(run.session).at(-1);

function reachChapterThree() {
  let run = reduceGamePhase(createRunState(true), { type: "boot-complete" });
  for (const { id } of DOCUMENTS) run = act(run, { type: "recover-document", id });
  run = act(run, { type: "investigate-network" });
  run = act(run, { type: "restore-workstation" });
  for (const { id } of CLASSIFIED_DOCUMENTS) run = open(run, id);
  return run;
}

function authorize(run) {
  run = terminal(terminal(run, "cosmic --inspect"), "cosmic --disconnect");
  run = act(open(run, "null-zone"), { type: "read-mail", id: "null-zone-operator" });
  return terminal(terminal(run, "nullzone --diagnostics"), "nullzone --authorize NULL-0000-7314");
}

test("entry requires Chapter III completion and preserves existing run data", () => {
  const chapterThree = reachChapterThree();
  assert.equal(terminal(chapterThree, "nullzone --enter").phase, GAME_PHASES.PLAYING);
  const authorized = authorize(chapterThree);
  assert.equal(mission(authorized).completed, 6);
  const incomplete = { ...chapterThree, session: {
    ...chapterThree.session, triggeredEvents: [COSMIC_EVENTS.NULL_ZONE_AUTHORIZED],
  } };
  assert.equal(terminal(incomplete, "nullzone --enter").phase, GAME_PHASES.PLAYING);
  const run = terminal(authorized, "  NULLZONE   --ENTER ");
  assert.equal(run.phase, GAME_PHASES.NULL_ZONE);
  assert.equal(run.session.story.chapter, 4);
  assert.equal(run.session.displeasure, authorized.session.displeasure);
  for (const field of ["classifiedOpened", "fragments", "triggeredEvents"]) {
    assert.deepEqual(run.session[field], authorized.session[field]);
  }
  assert.deepEqual(run.session.story.recoveredDocuments, authorized.session.story.recoveredDocuments);
  assert.equal(run.session.behavior.disconnectionAttempts, authorized.session.behavior.disconnectionAttempts);
  assert.deepEqual(run.session.behavior.triggeredEvents, authorized.session.behavior.triggeredEvents);
  assert.deepEqual(run.session.behavior.messages, []);
  assert.equal(run.session.authorizationSequence, null);
  assert.equal(run.session.terminal.reconnectDeadline, null);
  assert.equal(act(run, { type: "inactivity-due" }), run);
  assert.equal(act(run, { type: "reconnect-due", deadline: 2100 }), run);
  assert.equal(returnToDesktop(run), run);
  const dead = [1, 2, 3, 4].reduce((state) => act(state, {
    type: "displeasure", change: COSMIC_ACTIONS.TERMINATE_INSTANCE,
  }), authorized);
  assert.equal(dead.phase, GAME_PHASES.COSMIC_SILENCE);
  assert.equal(terminal(dead, "nullzone --enter"), dead);
  assert.equal(nz(dead, "initialize"), dead);
});

test("maintenance and investigations lead to one reconnection and a completed Chapter IV", () => {
  let run = terminal(authorize(reachChapterThree()), "nullzone --enter");
  const originalScore = run.session.displeasure;
  assert.equal(getPostIsolationAssessment(run.session), null);
  assert.equal(act(run, { type: "open-archive", id: FINAL_REPORT.id }), run);
  assert.equal(mission(run).current, "initialize-zone");
  assert.equal(nz(run, "scan-instance"), run);
  assert.equal(nz(run, "read-record", "protocol"), run);
  run = nz(nz(nz(run, "initialize"), "verify-network"), "scan-instance");
  assert.equal(mission(run).current, "zone-records");
  for (const { id } of NULL_ZONE_RECORDS) run = nz(run, "read-record", id);
  assert.equal(nz(run, "read-record", "protocol"), run);
  assert.equal(run.session.nullZone.integrity, 100);
  assert.deepEqual(run.session.nullZone.anomalies, []);
  assert.equal(nz(run, "calibrate-subsystem", SUBSYSTEMS[0].id), run);
  for (const { id } of SUBSYSTEMS) run = nz(nz(run, "inspect-subsystem", id), "calibrate-subsystem", id);
  assert.equal(mission(run).completed, 5);
  assert.equal(run.session.nullZone.stage, NZ_STAGE.STABLE);
  assert.deepEqual(run.session.nullZone.anomalies, []);
  run = tick(run);
  assert.equal(run.session.nullZone.stage, NZ_STAGE.PULSE);
  assert.equal(tick(run, NZ_STAGE.STABLE), run);
  assert.equal(nz(run, "investigate-phantom"), run);
  run = tick(run);
  assert.equal(run.session.nullZone.stage, NZ_STAGE.PHANTOM);
  run = nz(run, "investigate-phantom");
  assert.deepEqual(run.session.nullZone.anomalies, [ANOMALIES.PHANTOM, ANOMALIES.TIMESTAMP]);
  assert.equal(nz(run, "rescan-privileges"), run);
  run = nz(nz(run, "verify-timestamp"), "rescan-privileges");
  assert.equal(mission(run).current, "endpoint");
  run = nz(run, "trace-endpoint");
  assert.equal(run.session.nullZone.stage, NZ_STAGE.LOCATING);
  const seen = [];
  while (getNullZoneDelay(run.session.nullZone.stage) !== null) {
    seen.push(run.session.nullZone.stage);
    run = tick(run);
  }
  assert.deepEqual(seen, [NZ_STAGE.LOCATING, NZ_STAGE.REPORT, NZ_STAGE.CONNECTED, NZ_STAGE.MESSAGE]);
  assert.equal(run.session.nullZone.stage, NZ_STAGE.COMPLETE);
  assert.deepEqual(run.session.nullZone.investigated, Object.values(ANOMALIES));
  assert.deepEqual(getMissionChapters(run.session).map(({ completed, total }) => completed === total), [true, true, true, true]);
  assert.equal(run.session.displeasure, originalScore);
  assert.equal(getAvailableMail(4, run.session.triggeredEvents).some(({ id }) => id === "null-zone-betu"), false);
  run = returnToDesktop(run);
  assert.equal(run.phase, GAME_PHASES.PLAYING);
  assert.equal(returnToDesktop(run), run);
  assert.equal(terminal(run, "nullzone --enter").phase, GAME_PHASES.PLAYING);
  assert.equal(getAvailableMail(4, run.session.triggeredEvents).filter(({ id }) => id === "null-zone-betu").length, 1);

  const dead = [1, 2, 3].reduce((state) => act(state, {
    type: "displeasure", change: COSMIC_ACTIONS.TERMINATE_INSTANCE,
  }), run);
  assert.equal(dead.phase, GAME_PHASES.COSMIC_SILENCE);
  assert.equal(dead.snapshot.chapter, 4);
  assert.equal(dead.snapshot.objectivesResolved, 7);
  assert.equal(dead.snapshot.nullZoneRecords.length, 3);
  assert.equal(dead.snapshot.nullZoneCompleted, true);
  assert.equal(getPostIsolationAssessment(run.session).completed, 0);
  assert.equal(getAvailableMail(4, run.session.triggeredEvents).filter(({ id }) => id === DREAD_EVENTS.RECOVERY).length, 1);

  run = act(run, { type: "inspect-classification" });
  run = act(run, { type: "inspect-post-isolation-tasks" });
  run = act(run, { type: "read-mail", id: DREAD_EVENTS.RECOVERY });
  assert.equal(getPostIsolationAssessment(run.session).completed, 2);
  assert.equal(getAvailableMail(4, run.session.triggeredEvents).some(({ id }) => id === DREAD_EVENTS.DINNER), false);
  run = open(run, FINAL_REPORT.id);
  assert.equal(getPostIsolationAssessment(run.session).completed, 3);
  assert.equal(run.session.selectedArchiveId, FINAL_REPORT.id);
  assert.equal(run.session.displeasure, originalScore);
  assert.ok(run.session.behavior.messages.includes("final-report"));
  const read = [DREAD_EVENTS.RECOVERY];
  const unread = getUnreadCount(4, read, run.session.triggeredEvents);
  run = act(run, { type: "read-mail", id: DREAD_EVENTS.DINNER });
  run = open(run, FINAL_REPORT.id);
  assert.equal(getUnreadCount(4, [...read, DREAD_EVENTS.DINNER], run.session.triggeredEvents), unread - 1);
  assert.equal(run.session.behavior.messages.filter((id) => id === "final-report").length, 1);
  assert.equal(getPostIsolationAssessment(run.session).completed, 4);
  assert.equal(run.session.sealedOpened, false);
  assert.equal(run.snapshot, null);

  const fresh = createRunState(true);
  assert.equal(fresh.session.story.chapter, 1);
  assert.deepEqual(fresh.session.nullZone.recoveredRecords, []);
  assert.equal(fresh.session.nullZone.stage, NZ_STAGE.BASELINE);
});
