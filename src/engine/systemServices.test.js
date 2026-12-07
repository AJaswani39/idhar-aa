import assert from "node:assert/strict";
import { test } from "node:test";
import { createRunState, GAME_PHASES, reduceGamePhase, getRunAudioContext } from "./gamePhaseEngine.js";
import { AUDIO_CONTEXT } from "./cosmicHarmonicRegistry.js";
import { reduceContamination, cosmicSeconds } from "./cosmicTime.js";
import { appendSystemEvents } from "./systemEventBus.js";
import { presenceFrames } from "./presenceEngine.js";
import { serviceRows, selectSystemView } from "./systemServices.js";

const command = (run, name, options) => reduceGamePhase(run, { type: "system", command: name, now: 1000, ...options });
const playing = () => reduceGamePhase(createRunState(true), { type: "boot-complete", now: 0 });

test("firmware controls update simulated configuration without completing boot", () => {
  const boot = createRunState(true);
  const bios = command(boot, "bios");
  assert.equal(reduceGamePhase(bios, { type: "boot-complete" }).phase, GAME_PHASES.BOOTING);
  const configured = command(bios, "firmware-setting", { id: "clockFormat", value: "12" });
  const refused = command(configured, "disable-network");
  assert.equal(refused.contamination.logs.at(-1).text, "ERROR: Connection exists independently of firmware.");
  assert.equal(command(refused, "resume").system.firmware.clockFormat, "12");
  assert.equal(refused.session, boot.session);
});

test("service and recovery operations share the event log and retain the active session", () => {
  const original = playing();
  const stop = command(original, "service", { id: "indexer.sys", value: "stop" });
  const status = (run, id, live) => serviceRows(run.session, run.system, live).find((row) => row.id === id).status;
  assert.equal(status(stop, "indexer.sys"), "STOPPED");
  assert.equal(status(stop, "tritonefinity.exe", { pursuit: true, playing: true }), "RUNNING");
  assert.equal(status(stop, "tritonefinity.exe", { pursuit: true }), "SUSPENDED");
  const blacklist = command(stop, "blacklist");
  assert.equal(blacklist.contamination.logs.at(-1).category, "SECURITY");
  assert.equal(blacklist.contamination.logs.at(-1).text, "ERROR: Cannot blacklist root authority.");
  const restored = command(command(command(blacklist, "recovery"), "layout"), "restore");
  const reboot = command(command(restored, "restart"), "resume");
  assert.equal(status(reboot, "indexer.sys"), "RUNNING");
  assert.equal(reboot.system.layoutRevision, 1);
  assert.equal(reboot.session, original.session);
  assert.equal(reboot.system.panel, null);
});

test("power transitions yield to pursuit, punishment and actual Cosmic Silence", () => {
  const original = playing();
  assert.equal(command(original, "shutdown", { dangerActive: true }).system.panel, null);
  const blocked = { ...original, session: { ...original.session, interventionDeadline: 100 } };
  assert.equal(command(blocked, "recovery").system.panel, null);
  const inRecovery = command(original, "recovery");
  const silence = { ...inRecovery, phase: GAME_PHASES.COSMIC_SILENCE, snapshot: {} };
  const next = command(silence, "restart");
  assert.equal(next.system.panel, null);
  assert.equal(next.phase, GAME_PHASES.COSMIC_SILENCE);
});

test("event delivery deduplicates an occurrence, preserves historical entries and retains typed service records", () => {
  const base = playing();
  const events = [{ id: "one", kind: "SERVICE_STOPPED", service: "indexer.sys" }];
  const logs = appendSystemEvents(base.contamination.logs, [...events, ...events], "03:69:420");
  assert.equal(logs.filter(({ id }) => id === "one").length, 1);
  assert.equal(appendSystemEvents(logs, events, "later"), logs);
  const stopped = command(base, "service", { id: "indexer.sys", value: "stop" });
  const view = selectSystemView(stopped);
  assert.equal(view.rows.find(({ id }) => id === "desktopcache.exe").status, "SUSPENDED");
  assert.equal(view.events.at(-1).kind, "SERVICE_STOPPED");
  assert.equal(command(stopped, "service", { id: "indexer.sys", value: "stop" }), stopped);
});

function withEncounter(run, id) {
  const active = { id, serial: 1, frame: 0, frames: presenceFrames(id, { roll: 0.81 }) };
  const next = { ...run, presence: { ...run.presence, active } };
  return { ...next, contamination: reduceContamination(run, next, { now: 1000 }) };
}

test("authorized presence reaches every system view and leaves evidence after cancellation", () => {
  const original = playing();
  const encounter = withEncounter(original, "authorized");
  const view = selectSystemView(encounter);
  assert.equal(view.authorizedPresences, 2);
  assert.equal(view.rows.find(({ id }) => id === "presence.sys").status, "MANIFESTING");
  assert.equal(view.rows.find(({ id }) => id === "mummyjaan.exe").location, "BEHIND OPERATOR");
  assert.equal(view.events.at(-1).kind, "MANIFESTATION_DETECTED");
  const recovery = command(encounter, "recovery");
  const restored = selectSystemView(recovery);
  assert.equal(restored.authorizedPresences, 1);
  assert.equal(restored.events.some(({ kind }) => kind === "MANIFESTATION_DETECTED"), true);
  assert.equal(recovery.session, original.session);
  assert.equal(getRunAudioContext(recovery), AUDIO_CONTEXT.SILENT);
});

test("temporal desynchronization reverses the clock, leaves impossible evidence and exposes startup diagnostics", () => {
  const reversal = withEncounter(playing(), "reversal");
  const clock = reversal.contamination.clock;
  assert.ok(cosmicSeconds(clock, 4000) < cosmicSeconds(clock, 2000));
  assert.equal(selectSystemView(reversal).rows.find(({ id }) => id === "cosmictime.sys").status, "SUSPENDED");
  const bios = command(command(reversal, "restart"), "bios");
  const diagnostic = selectSystemView(bios);
  assert.equal(diagnostic.temporalIntegrity, "SYNCHRONIZATION FAILED");
  assert.equal(diagnostic.clockEvidence.time, "03:69:420");
  assert.equal(bios.contamination.clock.mode, "ordinary");
});

test("rare restart and phased shutdown retain the same session and reject stale power steps", () => {
  const game = playing();
  const chapter = { ...game, session: { ...game.session, story: { ...game.session.story, chapter: 5 } },
    presence: { ...game.presence, explored: 25000 } };
  const options = { roll: 0, settings: { intensity: "VENGEANCE" } };
  const restart = command(chapter, "restart", options);
  assert.equal(restart.system.restartEcho, true);
  assert.equal(restart.contamination.logs.at(-1).time, "BEFORE REQUEST");
  const resumed = command(restart, "resume");
  assert.equal(resumed.session, chapter.session);
  assert.equal(command(resumed, "restart", options).system.restartEcho, false);
  const shutdown = command(resumed, "shutdown", options);
  assert.equal(shutdown.system.manifestation, true);
  assert.equal(selectSystemView(shutdown).power, "STOPPING");
  const dark = command(shutdown, "power-step", { value: 0 });
  assert.equal(selectSystemView(dark).power, "OFFLINE");
  assert.equal(command(dark, "power-step", { value: 0 }), dark);
  assert.equal(command(command(dark, "resume"), "resume").session, chapter.session);
});

test("pursuit events follow observed audio transitions and only actual silence clears the override outright", () => {
  const original = playing();
  const audio = (run, stage, playing) => reduceGamePhase(run, { type: "system-audio", stage, playing, now: 1000 });
  const started = audio(original, 83, true);
  assert.equal(selectSystemView(started).rows.find(({ id }) => id === "tritonefinity.exe").status, "RUNNING");
  const paused = audio(started, undefined, false);
  assert.equal(paused.contamination.logs, started.contamination.logs);
  assert.equal(selectSystemView(paused).rows.find(({ id }) => id === "tritonefinity.exe").status, "SUSPENDED");
  const escalated = audio(paused, 125, true);
  assert.equal(audio(escalated, 125, true), escalated);
  const resolved = audio(escalated, null, false);
  assert.deepEqual(resolved.contamination.logs.filter(({ kind }) => kind?.startsWith("PURSUIT")).map(({ kind }) => kind),
    ["PURSUIT_STARTED", "PURSUIT_ESCALATED", "PURSUIT_RESOLVED"]);
  const silence = audio({ ...escalated, snapshot: {}, phase: GAME_PHASES.COSMIC_SILENCE }, 160, true);
  assert.equal(silence.system.pursuit.stage, null);
  assert.equal(getRunAudioContext(silence), AUDIO_CONTEXT.SILENT);
});
