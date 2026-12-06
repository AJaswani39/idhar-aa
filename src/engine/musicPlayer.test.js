import assert from "node:assert/strict";
import { setImmediate as settle } from "node:timers/promises";
import test from "node:test";
import { createMusicPlayer, harmonicInterruption } from "./musicPlayer.js";
import { createAudioMixer, DEFAULT_MIX } from "./audioMixer.js";
import { COSMIC_HARMONICS } from "./cosmicHarmonicRegistry.js";
import { SOUNDTRACK, trackAvailability, tritonefinity, TRITONE_TEMPOS } from "./soundtrackRegistry.js";

function fixture() {
  const sources = [];
  const duck = [];
  const gainNodes = [];
  let canceled = 0;
  const context = {
    state: "running", currentTime: 0, destination: {},
    createBuffer(_channels, length, rate) {
      return { duration: length / rate, getChannelData: () => new Float32Array(length) };
    },
    createBufferSource() {
      const node = {
        connect(target) { this.target = target; }, disconnect() { this.target = null; },
        stop() { this.stopped = true; }, start(_when, offset) { this.offset = offset; },
      };
      sources.push(node);
      return node;
    },
    createGain() {
      const node = {
        connect(target) { this.target = target; }, disconnect() { this.target = null; },
        gain: {
          cancelScheduledValues() {},
          setValueAtTime(value) { this.value = value; },
          setTargetAtTime(value) { this.value = value; },
          linearRampToValueAtTime(value) { this.value = value; },
        },
      };
      gainNodes.push(node);
      return node;
    },
  };
  const mixer = { bus: () => null, duck: (value) => duck.push(value) };
  const player = createMusicPlayer({ mixer, enableAudio: async () => context, cancelAudio: () => canceled++ });
  return { player, context, sources, duck, gainNodes, cancellations: () => canceled };
}

test("registry lists playable and reserved entries and composes configurable dotted-quarter stages", () => {
  assert.equal(new Set(SOUNDTRACK.map(({ id }) => id)).size, SOUNDTRACK.length);
  assert.deepEqual(SOUNDTRACK.filter((entry) => trackAvailability(entry) === "Playable").map(({ id }) => id),
    ["coneos", "betu", "tritonefinity"]);
  assert.equal(trackAvailability(SOUNDTRACK.find(({ id }) => id === "recording")), "Locked");
  const score = tritonefinity([1, 1, 1, 1, 1]);
  assert.ok(Math.abs(score.duration - TRITONE_TEMPOS.reduce((length, bpm) => length + 240 / bpm, 0)) < 1e-9);
  const stage = tritonefinity([4, 4, 4, 4, 4], 83);
  const roots = stage.notes.filter(([, , , level]) => level === 0.2).map(([, , midi]) => midi);
  assert.deepEqual(roots, [36, 37, 38, 39]);
  assert.ok(stage.notes.some(([, , midi]) => midi === 54));
});

test("music survives observer changes, pauses at the exact audio clock position and respects manual pause", async () => {
  const { player, context, sources, duck } = fixture();
  const closeWindow = player.subscribe(() => {});
  assert.equal(player.getSnapshot().playing, false);
  player.play();
  await settle();
  closeWindow();
  context.currentTime = 5.25;
  player.interrupt("gentle", "DUCK");
  assert.equal(player.getSnapshot().playing, true);
  assert.equal(duck.at(-1), true);
  player.interrupt("warning", "PAUSE");
  assert.equal(player.getSnapshot().position, 5.25);
  assert.equal(sources[0].stopped, true);
  player.release("warning");
  await settle();
  assert.equal(sources[1].offset, 5.25);
  player.pause();
  player.release("gentle");
  await settle();
  assert.equal(player.getSnapshot().playing, false);
});

test("held playback cannot leak across a track change, stop, or silence", async () => {
  const { player, sources, cancellations } = fixture();
  player.play();
  await settle();
  player.interrupt("directive", "HOLD");
  player.play(SOUNDTRACK[1]);
  await settle();
  assert.equal(sources.length, 1);
  player.interrupt("warning", "STOP");
  player.release("directive");
  assert.equal(player.getSnapshot().mode, "STOP");
  assert.equal(player.getSnapshot().wantsPlay, false);
  player.release("warning");
  player.play();
  player.interrupt("phase", "SILENCE");
  await settle();
  assert.equal(sources.length, 1);
  assert.equal(cancellations(), 1);
  player.release("phase");
  assert.equal(player.getSnapshot().playing, false);
  assert.equal(player.getSnapshot().track.id, "betu");
});

test("seeking, repeat, and shuffled navigation use the selected playable track", async () => {
  const { player, sources } = fixture();
  player.play();
  await settle();
  player.seek(7);
  await settle();
  assert.equal(sources.at(-1).offset, 7);
  player.toggleRepeat();
  sources.at(-1).onended();
  await settle();
  assert.equal(sources.at(-1).offset, 0);
  assert.equal(player.getSnapshot().track.id, "coneos");
  player.toggleShuffle();
  player.navigate(1);
  await settle();
  assert.notEqual(player.getSnapshot().track.id, "coneos");
  player.navigate(-1);
  await settle();
  assert.equal(player.getSnapshot().track.id, "coneos");
});

test("the master mute gates every bus while ducking changes music alone", () => {
  const { context, gainNodes } = fixture();
  const mixer = createAudioMixer();
  const buses = ["music", "system", "cosmic", "cinematic"].map((name) => mixer.bus(context, name));
  const master = gainNodes[0];
  assert.ok(buses.every((bus) => bus.target === master));
  const levels = buses.map(({ gain }) => gain.value);
  mixer.duck(true);
  assert.ok(buses[0].gain.value < levels[0]);
  assert.deepEqual(buses.slice(1).map(({ gain }) => gain.value), levels.slice(1));
  mixer.setMix({ ...DEFAULT_MIX, muted: true });
  assert.equal(master.gain.value, 0);
  mixer.setMix(DEFAULT_MIX);
  assert.ok(master.gain.value > 0);
});

test("canonical warnings map independently of the soundtrack registry", () => {
  const expected = { NORMAL_CONNECTION: "DUCK", MAJOR_NINTH: "DUCK", MINOR_MAJOR_NINTH: "PAUSE",
    TRITONE_QUIET: "PAUSE", ASCENDING_TRITONES: "STOP", TRIPLE_TRITONE: "STOP", PETRUSHKA: "HOLD" };
  for (const [id, mode] of Object.entries(expected)) {
    assert.equal(harmonicInterruption(COSMIC_HARMONICS[id]), mode);
  }
});
