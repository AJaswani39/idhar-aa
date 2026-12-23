import { test } from "node:test";
import assert from "node:assert/strict";
import { CLASSIFIED_DOCUMENTS, SEALED_DOCUMENT } from "./archiveEngine.js";
import { COSMIC_ACTIONS } from "./cosmicEngine.js";
import { COSMIC_EVENTS } from "./cosmicEventEngine.js";
import { DEATH_GATE_TRIGGERS, SUMMONING_CHOICES } from "./consequenceEngine.js";
import { discoverEnding, readEndings, saveEndings } from "./endingCollection.js";
import { createRunState, GAME_PHASES, getSceneDuration, reduceGamePhase } from "./gamePhaseEngine.js";
import { DOCUMENTS } from "./storyEngine.js";

const act = (run, action) => reduceGamePhase(run, { type: "session", action });
const change = (run, amount) => act(run, { type: "displeasure", change: amount });
const open = (run, document) => act(run, { type: "open-archive", id: document.id, now: 1000 });
const complete = (run) => reduceGamePhase(run, { type: "scene-complete", phase: run.phase, scene: run.scene });
const boot = () => reduceGamePhase(createRunState(true), { type: "boot-complete" });
const T = COSMIC_ACTIONS.TERMINATE_INSTANCE;
const D = COSMIC_ACTIONS.DISCONNECT_NETWORK;
const A = COSMIC_ACTIONS.APOLOGIZE;

function chapterTwo() {
  let run = boot();
  for (const doc of DOCUMENTS) run = act(run, { type: "recover-document", id: doc.id });
  run = act(run, { type: "investigate-network" });
  return act(run, { type: "restore-workstation" });
}

function finishEnding(gate, id, choice = SUMMONING_CHOICES.COME_HERE) {
  assert.equal(gate.phase, GAME_PHASES.COSMIC_SILENCE);
  assert.equal(getSceneDuration(gate), 5000);
  const vengeance = complete(gate);
  assert.equal(vengeance.phase, GAME_PHASES.COSMIC_VENGEANCE);
  assert.equal(getSceneDuration(vengeance), 6000);
  const summons = complete(vengeance);
  assert.equal(summons.phase, GAME_PHASES.SUMMONING);
  assert.equal(getSceneDuration(summons), null);
  assert.equal(complete(summons), summons);

  const response = { type: "summon", choice };
  let run = reduceGamePhase(summons, response);
  assert.equal(run.endingId, id);
  assert.equal(reduceGamePhase(run, response), run);
  if (choice === SUMMONING_CHOICES.STAY_SEATED) {
    assert.equal(run.phase, GAME_PHASES.DEEP_BLACK_PRELUDE);
    assert.equal(getSceneDuration(run), 3300);
    run = complete(run);
    assert.equal(run.phase, GAME_PHASES.DEEP_BLACK_SILENCE);
    assert.equal(getSceneDuration(run), 5000);
    run = complete(run);
    assert.equal(run.phase, GAME_PHASES.DEEP_BLACK_SILENCE);
    assert.equal(run.scene, 0);
    assert.equal(getSceneDuration(run), 6000);
    assert.equal(run.consequenceId, null);
    const manifested = run;
    run = complete(run);
    assert.equal(run.consequenceId, "cosmic-thappad");
    assert.equal(reduceGamePhase(run, { type: "scene-complete", phase: manifested.phase, scene: manifested.scene }), run);
  }
  for (let index = 0; run.phase !== GAME_PHASES.ENDING && index < 20; index += 1) {
    assert.ok(getSceneDuration(run) > 0);
    run = complete(run);
  }
  assert.equal(run.phase, GAME_PHASES.ENDING);
  assert.equal(run.snapshot, gate.snapshot);
  return run;
}

test("all six endings are reachable with ordinary player actions", () => {
  const termination = [T, T, T, T].reduce(change, boot());
  assert.equal(termination.snapshot.terminationAttempts, 4);
  finishEnding(termination, "E01");
  finishEnding([D, D, D, D, D].reduce(change, boot()), "E02");
  const classified = CLASSIFIED_DOCUMENTS.slice(0, 3).reduce(open, chapterTwo());
  const curiosity = open([T, T, T].reduce(change, classified), SEALED_DOCUMENT);
  assert.equal(curiosity.snapshot.classifiedDocuments.length, 3);
  assert.equal(curiosity.snapshot.trigger, DEATH_GATE_TRIGGERS.SEALED);
  finishEnding(curiosity, "E03");
  const mixed = CLASSIFIED_DOCUMENTS.slice(0, 2).reduce(open, [T, T, D, D].reduce(change, chapterTwo()));
  finishEnding(open(mixed, SEALED_DOCUMENT), "E04");
  finishEnding(termination, "E05", SUMMONING_CHOICES.STAY_SEATED);

  const acknowledged = act(change(boot(), T), {
    type: "dismiss-communication", id: "warning-OBSERVING", acknowledged: true,
  });
  const mercy = [A, A, T, T, T, T].reduce(change, acknowledged);
  finishEnding(mercy, "E06");
  finishEnding(mercy, "E05", SUMMONING_CHOICES.STAY_SEATED);
});

test("the Death Gate captures final objectives and cancels pending gameplay", () => {
  const terminal = (run, input) => act(run, { type: "terminal-command", input, now: 1000 });
  let run = CLASSIFIED_DOCUMENTS.reduce(open, chapterTwo());
  run = terminal(terminal(run, "cosmic --inspect"), "cosmic --disconnect");
  run = open(run, CLASSIFIED_DOCUMENTS.find(({ id }) => id === "null-zone"));
  run = act(run, { type: "read-mail", id: "null-zone-operator" });
  run = terminal(terminal(run, "nullzone --diagnostics"), "nullzone --authorize NULL-0000-7314");
  assert.ok(run.session.triggeredEvents.includes(COSMIC_EVENTS.NULL_ZONE_AUTHORIZED));
  assert.ok(run.session.authorizationSequence);
  assert.ok(run.session.terminal.reconnectDeadline);
  run = open(run, SEALED_DOCUMENT);
  assert.ok(run.session.interventionDeadline);
  const gate = terminal(terminal(run, "cosmic --disconnect"), "cosmic --disconnect");
  assert.equal(gate.phase, GAME_PHASES.COSMIC_SILENCE);
  assert.deepEqual([gate.snapshot.chapter, gate.snapshot.objectivesResolved, gate.snapshot.objectivesRequired], [3, 6, 6]);
  assert.equal(gate.snapshot.nullZoneAuthorized, true);
  assert.equal(gate.snapshot.disconnectionAttempts, 3);
  assert.equal(gate.snapshot.trigger, DEATH_GATE_TRIGGERS.DISCONNECTION);
  assert.equal(gate.session.authorizationSequence, null);
  assert.equal(gate.session.interventionDeadline, null);
  assert.equal(gate.session.terminal.reconnectDeadline, null);
  assert.deepEqual(gate.session.behavior.messages, []);
  assert.ok(Object.isFrozen(gate.snapshot) && Object.isFrozen(gate.snapshot.classifiedDocuments));
  assert.equal(change(gate, A), gate);
  assert.equal(act(gate, { type: "inactivity-due" }), gate);
  assert.equal(reduceGamePhase(gate, { type: "boot-complete" }), gate);
  assert.equal(reduceGamePhase(gate, { type: "scene-complete", phase: GAME_PHASES.COSMIC_VENGEANCE, scene: 0 }), gate);
  assert.equal(createRunState(true).session.displeasure, 0);
  assert.equal(createRunState().snapshot, null);
});

test("collection persistence validates input, deduplicates, and tolerates blocked storage", () => {
  let value = '["E05","E05","fake","__proto__",3]';
  const storage = { getItem: () => value, setItem: (_, next) => { value = next; } };
  const initial = readEndings(storage);
  assert.deepEqual(initial, ["E05"]);
  assert.equal(discoverEnding(initial, "E05"), initial);
  saveEndings(discoverEnding(initial, "E06"), storage);
  assert.deepEqual(readEndings(storage), ["E05", "E06"]);
  value = "{";
  assert.deepEqual(readEndings(storage), []);
  const blocked = { getItem() { throw new Error(); }, setItem() { throw new Error(); } };
  assert.deepEqual(readEndings(blocked), []);
  assert.doesNotThrow(() => saveEndings(["E06"], blocked));
});
