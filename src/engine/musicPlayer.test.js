import assert from "node:assert/strict";
import { setImmediate as settle } from "node:timers/promises";
import test from "node:test";
import { createMusicPlayer, harmonicInterruption } from "./musicPlayer.js";
import { dangerTempo } from "./dangerSoundtrack.js";
import { createAudioMixer, DEFAULT_MIX } from "./audioMixer.js";
import { COSMIC_HARMONICS } from "./cosmicHarmonicRegistry.js";
import { SOUNDTRACK, trackAvailability, tritonefinity, TRITONE_TEMPOS } from "./soundtrackRegistry.js";

function fixture(enableAudio) {
  const sources = [];
  const duck = [];
  const gainNodes = [];
  let canceled = 0;
  const context = {
    state: "running", currentTime: 0, destination: {},
    createBuffer(_channels, length, rate) {
      return { duration: length / rate, sampleRate: rate, getChannelData: () => new Float32Array(length) };
    },
    createBufferSource() {
      const node = {
        connect(target) { this.target = target; }, disconnect() { this.target = null; },
        stop(when) { this.stopped = true; this.stopTime = when; }, start(when, offset) { this.when = when; this.offset = offset; },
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
  const player = createMusicPlayer({ mixer, enableAudio: enableAudio ?? (async () => context), cancelAudio: () => canceled++ });
  return { player, context, sources, duck, gainNodes, cancellations: () => canceled };
}

test("registry lists playable and reserved entries and composes configurable dotted-quarter stages", () => {
  assert.equal(new Set(SOUNDTRACK.map(({ id }) => id)).size, SOUNDTRACK.length);
  assert.deepEqual(SOUNDTRACK.filter((entry) => trackAvailability(entry) === "Playable").map(({ id }) => id),
    ["coneos", "betu", "tritonefinity"]);
  assert.equal(trackAvailability(SOUNDTRACK.find(({ id }) => id === "recording")), "Locked");
  const score = tritonefinity([1, 1, 1, 1, 1]);
  assert.ok(Math.abs(score.finaleStart - TRITONE_TEMPOS.reduce((length, bpm) => length + 240 / bpm, 0)) < 1e-9);
  const stage = tritonefinity([4, 4, 4, 4, 4], 83);
  const organ = stage.notes.filter((note) => note[4] === "organ");
  assert.deepEqual(organ.slice(0, 8).map((note) => note[2]), [48, 54, 49, 55, 50, 56, 51, 57]);
  assert.equal(organ.length, 4 * 12 * 2);
  const finale = score.notes.filter((note) => note[4] === "finale");
  assert.deepEqual(finale.map((note) => note[2]), [48, 52, 55, 54, 58, 61, 72, 78]);
  assert.ok(finale.every(([time]) => time === score.finaleStart + 0.07));
  assert.ok(stage.notes.every((note) => note[4] !== "finale"));
});

test("music survives observer changes, pauses at the exact audio clock position and respects manual pause", async () => {
  const { player, context, sources, duck } = fixture();
  player.setRepeat("one");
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
  player.setRepeat("one");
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

test("repeat off schedules the remaining tracks once, while repeat all wraps without a gap", async () => {
  const { player, context, sources } = fixture();
  player.play(SOUNDTRACK[1]);
  await settle();
  const [lullaby, tritone] = sources;
  assert.equal(tritone.when, lullaby.when + lullaby.buffer.duration);
  context.currentTime = tritone.when;
  lullaby.onended();
  await settle();
  assert.equal(player.getSnapshot().track.id, "tritonefinity");
  assert.equal(sources.length, 2);
  context.currentTime += tritone.buffer.duration;
  tritone.onended();
  assert.equal(player.getSnapshot().playing, false);

  player.setRepeat("all");
  player.play(SOUNDTRACK[5]);
  await settle();
  const [last, first] = sources.slice(-2);
  assert.equal(first.when, last.when + last.buffer.duration);
  context.currentTime = first.when;
  last.onended();
  await settle();
  assert.equal(player.getSnapshot().track.id, "coneos");
  player.interrupt("phase", "SILENCE");
  assert.equal(first.stopped, true);
  assert.equal(sources.at(-1).stopped, true);
  player.release("phase");
  await settle();
  assert.equal(player.getSnapshot().playing, false);
});

test("repeat one uses a single native loop and manual seek, shuffle, and stop remain available", async () => {
  const { player, context, sources } = fixture();
  player.setRepeat("one");
  player.play();
  await settle();
  assert.equal(sources.length, 1);
  assert.equal(sources[0].loop, true);
  assert.equal(sources[0].loopStart, 0);
  context.currentTime = sources[0].buffer.duration + 4;
  player.tick();
  assert.equal(player.getSnapshot().position, 4);
  player.seek(7);
  await settle();
  assert.equal(sources.at(-1).offset, 7);
  player.toggleShuffle();
  player.navigate(1);
  await settle();
  assert.notEqual(player.getSnapshot().track.id, "coneos");
  player.navigate(-1);
  await settle();
  assert.equal(player.getSnapshot().track.id, "coneos");
  player.stop();
  assert.equal(player.getSnapshot().position, 0);
  assert.equal(player.getSnapshot().playing, false);
});

test("the 160 BPM continuation has every voice, follows the intro's chromatic phase and resumes on the shared clock", async () => {
  const entry = SOUNDTRACK.find(({ id }) => id === "tritonefinity");
  const extended = entry.infiniteSource;
  assert.equal(extended.loopStart, entry.source.finaleStart);
  assert.ok(Math.abs(extended.duration - extended.loopStart - 18) < 1e-8);
  const buildup = entry.source.notes.filter((note) => note[4] !== "finale");
  assert.deepEqual(extended.notes.slice(0, buildup.length), buildup);
  const tail = extended.notes.slice(buildup.length);
  assert.deepEqual([...new Set(tail.map((note) => note[4]))].sort(),
    ["bass", "comping", "fill", "hat", "kick", "lead", "organ", "snare", "sub"]);
  assert.equal(tail.filter((note) => note[4] === "organ").length, 12 * 12 * 2);
  assert.deepEqual(tail.filter((note) => note[4] === "organ").slice(-4).map((note) => note[2]), [58, 64, 59, 65]);

  const { player, context, sources } = fixture();
  player.navigate(-1);
  player.setInfinite(true);
  player.play();
  await settle();
  const voice = sources[0];
  assert.equal(voice.loop, true);
  assert.ok(Math.abs(voice.loopEnd - voice.loopStart - 18) < 1e-8);
  context.currentTime = voice.loopEnd + 3 * 18 + 0.375;
  player.interrupt("cosmic", "PAUSE");
  const saved = player.getSnapshot().position;
  assert.ok(Math.abs(saved - voice.loopStart - 0.375) < 1e-8);
  player.release("cosmic");
  await settle();
  assert.equal(sources.length, 2);
  assert.equal(sources[1].offset, saved);
  player.interrupt("phase", "SILENCE");
  player.release("phase");
  await settle();
  assert.equal(sources.length, 2);
  assert.equal(sources[1].stopped, true);
  assert.equal(player.getSnapshot().position, saved);
  player.setInfinite(false);
  const finiteOffset = player.getSnapshot().position;
  assert.ok(Math.abs(finiteOffset - (entry.source.finaleStart - 1.5 + 0.375)) < 0.0001);
  player.seek(entry.source.finaleStart + 0.6);
  player.setInfinite(true);
  assert.equal(player.getSnapshot().position, entry.infiniteSource.loopStart);
});

test("danger tempo selects every band without revealing hidden displeasure", () => {
  assert.deepEqual([0, 79, 80, 84, 85, 89, 90, 94, 95, 97, 98, 99, 100].map(dangerTempo),
    [null, null, 83, 83, 100, 100, 125, 125, 140, 140, 160, 160, null]);
});

test("Instance 0 takes over once, retargets the next measure, and yields to genuine warnings", async () => {
  const { player, sources, context, cancellations } = fixture();
  player.setRepeat("one");
  player.play();
  await settle();
  context.currentTime = 2;
  player.setDangerTempo(83);
  await settle();
  const [ordinary, first] = sources;
  assert.equal(ordinary.stopped, true);
  assert.equal(player.getSnapshot().initiator, "Instance 0");
  assert.equal(player.getSnapshot().track.id, "tritonefinity");
  assert.equal(first.loop, true);
  player.setDangerTempo(83);
  await settle();
  assert.equal(sources.length, 2);

  context.currentTime += 0.5;
  player.setDangerTempo(100);
  assert.ok(Math.abs(sources[2].when - 2 - 240 / 83) < 0.0001);
  player.setDangerTempo(160);
  const [retired, following] = sources.slice(-2);
  assert.equal(retired.stopped, true);
  assert.equal(retired.when, following.when);
  assert.equal(first.stopTime, following.when);
  assert.ok(Math.abs(following.offset - 3) < 0.0001);
  context.currentTime = following.when;
  first.onended();
  context.currentTime += 0.25;
  player.interrupt("genuine-warning", "STOP");
  assert.equal(following.stopped, true);
  assert.equal(player.getSnapshot().playing, false);
  player.release("genuine-warning");
  await settle();
  assert.ok(Math.abs(sources.at(-1).offset - 3.25) < 0.0001);
  player.setDangerTempo(140);
  player.interrupt("phase", "SILENCE");
  assert.equal(sources.at(-1).stopTime, undefined);
  assert.equal(sources.at(-2).stopTime, undefined);
  player.setDangerTempo(160);
  player.release("phase");
  await settle();
  assert.equal(player.getSnapshot().playing, false);
  assert.equal(player.getSnapshot().initiator, undefined);
  assert.equal(cancellations(), 1);
});

test("reconciliation steps down the soundtrack and fades it out without restarting ordinary music", async () => {
  const { player, sources, context } = fixture();
  player.setDangerTempo(125);
  await settle();
  const initial = sources[0];
  context.currentTime = 0.2;
  player.setDangerTempo(null);
  const middle = sources[1];
  assert.ok(Math.abs(middle.loopStart - 2.4) < 0.0001);
  context.currentTime = middle.when;
  initial.onended();
  const low = sources[2];
  assert.ok(Math.abs(low.loopStart - 240 / 83) < 0.0001);
  context.currentTime = low.when;
  middle.onended();
  assert.ok(low.stopTime > context.currentTime);
  low.onended();
  assert.equal(player.getSnapshot().initiator, undefined);
  assert.equal(player.getSnapshot().playing, false);
  assert.equal(player.getSnapshot().track.id, "coneos");
});

test("reconciliation and the Death Gate invalidate an unresolved audio start", async () => {
  let resolveContext;
  const { player, sources, context } = fixture(() => new Promise((resolve) => { resolveContext = resolve; }));
  player.setDangerTempo(83);
  player.setDangerTempo(null);
  resolveContext(context);
  await settle();
  assert.equal(sources.length, 0);
  player.setDangerTempo(125);
  player.interrupt("phase", "SILENCE");
  resolveContext(context);
  await settle();
  assert.equal(sources.length, 0);
  assert.equal(player.getSnapshot().initiator, undefined);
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

test("scoped horror pauses preserve adaptive phase and reconciliation can cancel a suspended override", async () => {
  const { player, context, sources } = fixture();
  player.setDangerTempo(160);
  await settle();
  context.currentTime += 0.25;
  player.interrupt("horror", "PAUSE");
  const initial = sources[0];
  assert.equal(initial.stopped, true);
  player.release("horror");
  await settle();
  assert.ok(Math.abs(sources[1].offset - initial.offset - 0.25) < 0.0001);
  player.interrupt("horror", "PAUSE");
  player.setDangerTempo(null, { interrupted: true });
  player.release("horror");
  await settle();
  assert.equal(sources.length, 2);
  assert.equal(player.getSnapshot().initiator, undefined);
  assert.equal(player.getSnapshot().playing, false);
});

test("Death Gate invalidates an unresolved reprise and a scheduled corruption tempo step", async () => {
  let resolveContext;
  const mocked = fixture(() => new Promise((resolve) => { resolveContext = resolve; }));
  const pending = mocked.player.playReprise();
  mocked.player.interrupt("phase", "SILENCE");
  resolveContext(mocked.context);
  await pending;
  assert.equal(mocked.sources.length, 0);

  const live = fixture();
  live.player.setDangerTempo(83, { profile: 3, entrance: "D" });
  await settle();
  assert.equal(live.sources[0].offset, 0);
  assert.ok(live.sources[0].loopStart > 2.8);
  live.player.setDangerTempo(160, { profile: 3 });
  assert.equal(live.sources.length, 2);
  assert.equal(live.sources[0].stopTime, live.sources[1].when);
  live.player.interrupt("phase", "SILENCE");
  await settle();
  assert.ok(live.sources.every((source) => source.stopped && source.stopTime === undefined));
  assert.equal(live.player.getSnapshot().initiator, undefined);
});
