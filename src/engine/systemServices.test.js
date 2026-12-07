import assert from "node:assert/strict";
import { test } from "node:test";
import { createRunState, GAME_PHASES, reduceGamePhase } from "./gamePhaseEngine.js";
import { serviceRows } from "./systemServices.js";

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
  assert.equal(status(stop, "indexer.sys"), "SUSPENDED");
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
