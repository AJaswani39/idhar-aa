import assert from "node:assert/strict";
import test from "node:test";
import { tritonefinity, renderScore, TRITONE_TEMPOS } from "./soundtrackRegistry.js";
import { chooseEntrance, corruptionProfile, createCorruptionScore, entranceLength, REPRISE_SCORE } from "./tritoneCorruption.js";

test("atmospheric pursuit preserves the core and the corruption arranger leaves ordinary scores intact", () => {
  const original = tritonefinity();
  for (const bpm of TRITONE_TEMPOS) {
    assert.deepEqual(createCorruptionScore(bpm, 0), tritonefinity(undefined, bpm, { dangerLoop: true }));
  }
  const critical = createCorruptionScore(160, 3);
  assert.deepEqual(tritonefinity(), original);
  assert.ok(critical.notes.some((note) => note[4] === "shepard"));
  assert.ok(critical.notes.some((note) => note[4] === "shadow"));
  for (const voice of ["bass", "comping", "lead"]) {
    const select = ({ notes }) => notes.filter((note) => note[4] === voice).map((note) => note.slice(0, 3));
    assert.deepEqual(select(critical), select(tritonefinity(undefined, 160, { dangerLoop: true })));
  }
  assert.ok(REPRISE_SCORE.notes.length < 10);
});

test("entrances vary per profile and keep the full arrangement aligned to the same twelve-bar loop", () => {
  assert.equal(chooseEntrance(0, { recentOffenses: 2, roll: 0.9 }, "A"), "A");
  assert.notEqual(chooseEntrance(3, { recentOffenses: 1, roll: 0.4 }, "C"), "C");
  assert.equal(corruptionProfile({ intensity: "VENGEANCE", disableJumpscares: true }), 1);
  const immediate = createCorruptionScore(83, 3);
  for (const entrance of ["B", "C", "D"]) {
    const score = createCorruptionScore(83, 3, entrance);
    const count = entranceLength(entrance, 3);
    assert.ok(Math.abs(score.loopStart - count * 240 / 83) < 1e-7);
    assert.ok(Math.abs(score.duration - score.loopStart - (immediate.duration - immediate.loopStart)) < 1e-7);
    const opening = score.notes.filter(([time]) => time < 0.45);
    assert.ok(opening.length && opening.every((note) => ["organ", "bass", "sub"].includes(note[4])));
    if (entrance === "D") assert.ok(score.notes.filter(([time]) => time < score.loopStart).every(([time]) => time < score.loopStart / 2));
  }
});

test("dense corruption buffers stay within the existing soundtrack peak ceiling", () => {
  const context = { createBuffer(_channels, frames) {
    const data = new Float32Array(frames);
    return { getChannelData: () => data };
  } };
  for (const bpm of TRITONE_TEMPOS) {
    const samples = renderScore(context, createCorruptionScore(bpm, 3)).getChannelData(0);
    const peak = samples.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
    assert.ok(peak > 0.05 && peak <= 0.650001);
  }
});
