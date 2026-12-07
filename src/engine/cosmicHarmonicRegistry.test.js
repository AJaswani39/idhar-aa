import { test } from "node:test";
import assert from "node:assert/strict";
import { AUDIO_CONTEXT, COSMIC_HARMONICS, COSMIC_SOURCE } from "./cosmicHarmonicRegistry.js";
import { createCosmicAudioPlayer, getHarmonicPlan, midiToFrequency, playCosmicCue } from "./soundEngine.js";
import { createRunState, GAME_PHASES, getRunAudioContext, getSceneDuration, reduceGamePhase } from "./gamePhaseEngine.js";
import { COSMIC_ACTIONS } from "./cosmicEngine.js";
import { selectGameplayCue } from "./harmonicNarrative.js";
import { NZ_STAGE } from "./nullZoneEngine.js";
import { SUMMONING_CHOICES } from "./consequenceEngine.js";

function fakeAudio() {
  const voices = [];
  const gains = [];
  const context = {
    state: "running",
    currentTime: 4,
    createOscillator() {
      const voice = {
        frequency: {},
        connect() {},
        disconnect() { this.disconnected = true; },
        start(time) { this.startTime = time; },
        stop(time) { (this.stops ??= []).push(time); },
      };
      voices.push(voice);
      return voice;
    },
    createGain() {
      const node = {
        gain: {
          setValueAtTime(value) { this.lastValue = value; },
          linearRampToValueAtTime(peak, time) { this.peak = peak; this.attackEnd = time; },
          exponentialRampToValueAtTime() {},
        },
        connect() {},
        disconnect() { this.disconnected = true; },
      };
      gains.push(node);
      return node;
    },
  };
  return { context, voices, gains };
}

test("canonical definitions cover all families and keep authority separate from pitches", () => {
  const entries = Object.values(COSMIC_HARMONICS);
  assert.equal(entries.length, 39);
  assert.equal(new Set(entries.map((entry) => entry.id)).size, entries.length);
  for (const entry of entries) {
    assert.ok(entry.meaning && entry.fontRegister && entry.pitchClasses.length);
    assert.ok(entry.duration > 0 && entry.attack > 0 && entry.release > 0 && entry.peak <= 0.08);
    assert.ok(entry.midiGroups.flat().every(Number.isInteger));
    assert.ok(Array.isArray(entry.contexts));
    if (entry.authority === "cosmic-tritone") assert.equal(entry.source, COSMIC_SOURCE);
  }
  assert.equal(entries.filter(({ designation }) => designation === "experimental").length, 3);
  const { MYSTIC, PETRUSHKA, TRIPLE_TRITONE, MAJOR_NINTH, ANOMALOUS_CONNECTION } = COSMIC_HARMONICS;
  assert.deepEqual(MYSTIC.voicings[0], ["C3", "F#3", "Bb3", "E4", "A4", "D5"]);
  assert.deepEqual(TRIPLE_TRITONE.voicings[0], ["C3", "Db3", "D3", "F#3", "G3", "Ab3"]);
  assert.deepEqual(MAJOR_NINTH.pitchClasses, ["C", "G", "E", "B", "D"]);
  assert.equal(PETRUSHKA.authority, "final-instruction");
  assert.equal(ANOMALOUS_CONNECTION.authority, "communication");
});

test("pitch conversion, transposition, closed position and interval scheduling preserve relationships", () => {
  const { PETRUSHKA, ASCENDING_TRITONES, VOID_PRELUDE, NORMAL_CONNECTION } = COSMIC_HARMONICS;
  assert.equal(midiToFrequency(69), 440);
  assert.ok(Math.abs(midiToFrequency(24) - 32.70) < 0.01);

  const [original] = getHarmonicPlan(PETRUSHKA);
  const [transposed] = getHarmonicPlan(PETRUSHKA, { semitones: 2, octave: 1 });
  assert.deepEqual(transposed.midi, original.midi.map((note) => note + 14));
  assert.deepEqual(transposed.midi.slice(0, 3).map((note, index) => (transposed.midi[index + 3] - note) % 12), [6, 6, 6]);
  const [closed] = getHarmonicPlan(PETRUSHKA, { voicing: "closed" });
  assert.ok(Math.max(...closed.midi) - Math.min(...closed.midi) < 12);

  const ascent = getHarmonicPlan(ASCENDING_TRITONES);
  assert.deepEqual(ascent.map(({ midi }) => midi[0]), [48, 49, 50, 51]);
  assert.ok(ascent.every(({ midi }) => midi[1] - midi[0] === 6));
  assert.deepEqual(ascent.map(({ offset }) => offset), [0, 0.48, 0.96, 1.44]);
  assert.ok(ascent.every((cue, index) => index === 0 || cue.attack < ascent[index - 1].attack));
  assert.deepEqual(getHarmonicPlan(NORMAL_CONNECTION).map(({ frequencies }) => frequencies[0]), [523.25, 659.25, 783.99]);

  const prelude = getHarmonicPlan(VOID_PRELUDE);
  assert.equal(prelude.length, 2);
  assert.equal(prelude[0].frequencies.length, 4);
  assert.equal(prelude[1].offset, prelude[0].duration);
  assert.deepEqual(prelude[1].midi, [24]);
  assert.equal(prelude[1].offset + prelude[1].duration, VOID_PRELUDE.duration);
});

test("playback validates source, normalizes chords, and deduplicates each narrative occurrence", () => {
  const { context, voices, gains } = fakeAudio();
  const player = createCosmicAudioPlayer();
  player.setMode(AUDIO_CONTEXT.GAMEPLAY);
  assert.equal(player.play(context, "TRITONE_QUIET", { source: "ConeOS" }), false);
  assert.equal(playCosmicCue(player, context, "TRITONE_QUIET"), true);
  assert.equal(playCosmicCue(player, context, "TRITONE_QUIET", "new-event"), false);
  assert.equal(voices.length, 2);
  assert.equal(voices[0].startTime, voices[1].startTime);
  assert.equal(gains[1].gain.peak + gains[2].gain.peak, COSMIC_HARMONICS.TRITONE_QUIET.peak);
  player.setMix(0.25, false);
  assert.equal(gains[0].gain.lastValue, 0.25);
  player.setMix(0.25, true);
  assert.equal(gains[0].gain.lastValue, 0);
  assert.ok(voices.every((voice) => voice.disconnected && voice.stops.length === 2));
  player.setMix(0.25, false);
  assert.equal(playCosmicCue(player, context, "NORMAL_CONNECTION", "reconnect-1"), true);
  assert.equal(playCosmicCue(player, context, "NORMAL_CONNECTION", "reconnect-1"), false);
  assert.deepEqual(voices.slice(2).map((voice) => voice.startTime), [4, 4.18, 4.36]);
  player.cancel();
  player.cancel();
  assert.ok(voices.every((voice) => voice.onended === null && voice.stops.length === 2));
  player.dispose();
  assert.ok(gains.every((node) => node.disconnected));
});

test("major cues stop lower-priority scheduled sounds and silent modes reject gameplay and preview-only cues", () => {
  const { context, voices } = fakeAudio();
  const player = createCosmicAudioPlayer();
  player.setMode(AUDIO_CONTEXT.GAMEPLAY);
  assert.equal(playCosmicCue(player, context, "NORMAL_CONNECTION", "boot"), true);
  assert.equal(playCosmicCue(player, context, "PETRUSHKA"), true);
  assert.ok(voices.slice(0, 3).every((voice) => voice.disconnected));
  assert.equal(voices[3].startTime, 4);
  assert.equal(playCosmicCue(player, context, "TRIPLE_TRITONE"), false);
  player.setMode(AUDIO_CONTEXT.SILENT);
  assert.equal(playCosmicCue(player, context, "NORMAL_CONNECTION", "late"), false);
  assert.equal(playCosmicCue(player, context, "VOID_PRELUDE"), false);

  context.currentTime = 10;
  player.setMode(AUDIO_CONTEXT.PRELUDE);
  assert.equal(playCosmicCue(player, context, "VOID_PRELUDE"), true);
  assert.equal(playCosmicCue(player, context, "VOID_PRELUDE"), false);
  assert.equal(playCosmicCue(player, context, "NORMAL_CONNECTION"), false);
  assert.deepEqual(voices.slice(-4).map((voice) => voice.startTime), Array(4).fill(11.2));
  player.setMode(AUDIO_CONTEXT.SILENT);
  assert.ok(voices.every((voice) => voice.disconnected));
});

test("audio phase policy preserves actual silence, initial isolation and one explicit prelude", () => {
  const finish = (run) => reduceGamePhase(run, { type: "scene-complete", phase: run.phase, scene: run.scene });
  let run = createRunState(true);
  assert.equal(getRunAudioContext(run), AUDIO_CONTEXT.GAMEPLAY);
  for (let i = 0; i < 4; i += 1) {
    run = reduceGamePhase(run, { type: "session", action: { type: "displeasure", change: COSMIC_ACTIONS.TERMINATE_INSTANCE } });
  }
  assert.equal(run.phase, GAME_PHASES.COSMIC_SILENCE);
  assert.equal(getRunAudioContext(run), AUDIO_CONTEXT.SILENT);
  run = finish(run);
  assert.equal(run.phase, GAME_PHASES.COSMIC_VENGEANCE);
  assert.equal(getRunAudioContext(run), AUDIO_CONTEXT.SILENT);
  run = finish(run);
  assert.equal(getRunAudioContext(run), AUDIO_CONTEXT.SILENT);
  run = reduceGamePhase(run, { type: "summon", choice: SUMMONING_CHOICES.STAY_SEATED });
  assert.equal(getRunAudioContext(run), AUDIO_CONTEXT.PRELUDE);
  assert.ok(getSceneDuration(run) > COSMIC_HARMONICS.VOID_PRELUDE.duration * 1000);
  run = finish(run);
  assert.equal(run.phase, GAME_PHASES.DEEP_BLACK_SILENCE);
  assert.equal(getRunAudioContext(run), AUDIO_CONTEXT.SILENT);
  assert.equal(getRunAudioContext(finish(run)), AUDIO_CONTEXT.SILENT);
  assert.equal(getRunAudioContext({ ...createRunState(), phase: GAME_PHASES.NULL_ZONE }), AUDIO_CONTEXT.SILENT);
  const isolated = createRunState();
  isolated.session.nullZone.stage = NZ_STAGE.CONNECTED;
  assert.equal(getRunAudioContext({ ...isolated, phase: GAME_PHASES.NULL_ZONE }), AUDIO_CONTEXT.MANIFESTATION);
});

test("preview replay has independent audio and does not consume the narrative event or change the run", () => {
  const { context } = fakeAudio();
  const preview = createCosmicAudioPlayer({ preview: true });
  const gameplay = createCosmicAudioPlayer();
  const run = createRunState(true);
  const before = JSON.stringify(run);
  assert.equal(preview.play(context, "TRIPLE_TRITONE"), true);
  assert.equal(preview.play(context, "PETRUSHKA", { semitones: 1 }), true);
  preview.cancel();
  gameplay.setMode(AUDIO_CONTEXT.GAMEPLAY);
  assert.equal(playCosmicCue(gameplay, context, "PETRUSHKA"), true);
  assert.deepEqual(selectGameplayCue(run.session, "sealed-directive"), { id: "PETRUSHKA", event: "sealed-directive" });
  assert.equal(JSON.stringify(run), before);
  assert.equal(selectGameplayCue({ ...run.session, displeasure: 85 }, undefined), null);
});

test("controlled samples can replay without live authority and cancel when an actual warning takes priority", () => {
  const { context, voices } = fakeAudio();
  const player = createCosmicAudioPlayer();
  assert.equal(player.play(context, "TRITONE_QUIET", { diagnostic: true }), false);
  player.setMode(AUDIO_CONTEXT.DIAGNOSTICS);
  assert.equal(playCosmicCue(player, context, "TRITONE_QUIET"), false);
  assert.equal(player.play(context, "TRITONE_QUIET", { diagnostic: true }), true);
  assert.equal(player.play(context, "TRITONE_QUIET", { diagnostic: true }), true);
  assert.ok(voices.slice(0, 2).every((voice) => voice.disconnected));
  player.setMode(AUDIO_CONTEXT.FAILSAFE);
  assert.ok(voices.every((voice) => voice.disconnected));
  assert.equal(player.play(context, "PETRUSHKA", { diagnostic: true }), false);
  assert.equal(playCosmicCue(player, context, "TRITONE_QUIET", "renderer-live-warning"), true);
  player.setMode(AUDIO_CONTEXT.SILENT);
  assert.ok(voices.every((voice) => voice.disconnected));
  assert.equal(playCosmicCue(player, context, "MAJOR_NINTH", "renderer-corrupted-call"), false);
});

test("scripted Chapter V cues deduplicate by event and yield to genuine warnings", () => {
  const { context, voices } = fakeAudio();
  const player = createCosmicAudioPlayer();
  player.setMode(AUDIO_CONTEXT.GAMEPLAY);
  let interruptions = 0;
  const accepted = () => { interruptions += 1; return () => { interruptions -= 1; }; };
  assert.equal(playCosmicCue(player, context, "SIX_NINE", "assessment-comfort"), true);
  assert.equal(playCosmicCue(player, context, "SIX_NINE", "instance-room-open", accepted, true), true);
  assert.equal(playCosmicCue(player, context, "SIX_NINE", "instance-room-open", accepted, true), false);
  assert.equal(playCosmicCue(player, context, "MINOR_NINTH", "instance-recovery", accepted, true), true);
  assert.equal(interruptions, 2);
  const queued = [...voices];
  assert.equal(playCosmicCue(player, context, "TRITONE_QUIET", "genuine-warning", accepted), true);
  assert.ok(queued.every((voice) => voice.disconnected));
  assert.equal(interruptions, 1);
  player.setMode(AUDIO_CONTEXT.CINEMATIC);
  assert.equal(interruptions, 0);
  assert.equal(playCosmicCue(player, context, "MINOR_NINTH", "instance-recovery"), false);
  assert.equal(playCosmicCue(player, context, "NORMAL_CONNECTION", "instance-zero-conclusion"), true);
  assert.equal(playCosmicCue(player, context, "NORMAL_CONNECTION", "instance-zero-conclusion"), false);
});
