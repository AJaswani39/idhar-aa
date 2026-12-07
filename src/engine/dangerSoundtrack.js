import { renderScore, tritonefinity, TRITONE_TEMPOS } from "./soundtrackRegistry.js";

const STAGE_LEVELS = [0.83, 0.91, 1, 1.09, 1.18];
const SOURCE_FADE = 0.006;

export function dangerTempo(displeasure) {
  if (displeasure < 80 || displeasure >= 100) return null;
  if (displeasure >= 98) return 160;
  if (displeasure >= 95) return 140;
  if (displeasure >= 90) return 125;
  if (displeasure >= 85) return 100;
  return 83;
}

export function createDangerSoundtrack({ mixer, enableAudio, onChange }) {
  const buffers = new Map();
  let context;
  let target = null;
  let voice;
  let nextVoice;
  let boundary;
  let pending;
  let paused = false;
  let active = false;
  let saved = { bpm: 83, bar: 0, level: STAGE_LEVELS[0] };
  let fading = false;
  let hasSounded = false;
  let unavailable = false;

  function levelAt(item, time) {
    if (item.fade && time >= item.fade.start) {
      return item.fade.level * Math.exp(-6 * (time - item.fade.start) / item.barLength);
    }
    const progress = Math.max(0, Math.min(1, (time - item.start - SOURCE_FADE) / item.barLength));
    return item.fromLevel + (item.toLevel - item.fromLevel) * progress;
  }

  function phase() {
    if (!voice) return saved;
    const elapsed = Math.max(0, context.currentTime - voice.start);
    return {
      bpm: voice.bpm, bar: (voice.bar + elapsed / voice.barLength) % 12,
      level: levelAt(voice, context.currentTime),
    };
  }

  function getLoop(bpm) {
    if (!buffers.has(bpm)) {
      const score = tritonefinity(undefined, bpm, { dangerLoop: true });
      const buffer = renderScore(context, score);
      const start = Math.round(score.loopStart * buffer.sampleRate) / buffer.sampleRate;
      buffers.set(bpm, { buffer, start, barLength: (buffer.duration - start) / 12 });
    }
    return buffers.get(bpm);
  }

  function disposeVoice(item) {
    if (!item) return;
    item.source.onended = null;
    item.source.stop();
    item.source.disconnect();
    item.gain.disconnect();
  }

  function update() {
    if (!voice || fading) return;
    const index = TRITONE_TEMPOS.indexOf(voice.bpm);
    const bpm = target ?? TRITONE_TEMPOS[Math.max(0, index - 1)];
    if (target === voice.bpm && !nextVoice) return;

    if (target === null && index === 0 && !nextVoice) {
      fading = true;
      const start = Math.max(context.currentTime, voice.start + SOURCE_FADE);
      const level = levelAt(voice, start);
      voice.fade = { start, level };
      voice.gain.gain.cancelScheduledValues(start);
      voice.gain.gain.linearRampToValueAtTime(level, start);
      voice.gain.gain.setTargetAtTime(0, start, voice.barLength / 6);
      voice.source.stop(start + voice.barLength);
      return;
    }

    // Resolve the buffer before reading the clock. A render can span a downbeat.
    getLoop(bpm);
    if (nextVoice && context.currentTime >= boundary) return;
    if (nextVoice?.bpm === bpm) return;
    disposeVoice(nextVoice);
    const live = phase();
    if (boundary === undefined) {
      const barsToDownbeat = 1 - live.bar % 1;
      boundary = context.currentTime + barsToDownbeat * voice.barLength;
    }
    const bar = Math.round(live.bar + (boundary - context.currentTime) / voice.barLength) % 12;
    nextVoice = schedule(bpm, bar, boundary, levelAt(voice, boundary));
    const fadeStart = Math.max(context.currentTime, boundary - SOURCE_FADE);
    voice.gain.gain.cancelScheduledValues(fadeStart);
    voice.gain.gain.linearRampToValueAtTime(levelAt(voice, fadeStart), fadeStart);
    voice.gain.gain.linearRampToValueAtTime(0, boundary);
    voice.source.stop(boundary);
  }

  function schedule(bpm, bar, start, fromLevel) {
    const loop = getLoop(bpm);
    const toLevel = STAGE_LEVELS[TRITONE_TEMPOS.indexOf(bpm)];
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = loop.buffer;
    source.loop = true;
    source.loopStart = loop.start;
    source.loopEnd = loop.buffer.duration;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(fromLevel, start + SOURCE_FADE);
    gain.gain.linearRampToValueAtTime(toLevel, start + SOURCE_FADE + loop.barLength);
    source.connect(gain);
    gain.connect(mixer.bus(context, "music"));
    const item = { source, gain, start, bpm, bar, barLength: loop.barLength, fromLevel, toLevel };
    source.onended = () => {
      if (voice !== item) return;
      item.source.disconnect();
      item.gain.disconnect();
      voice = nextVoice;
      nextVoice = undefined;
      boundary = undefined;
      if (fading) {
        fading = false;
        if (target === null) cancel();
        else sync();
      } else {
        update();
        onChange();
      }
    };
    source.start(start, loop.start + bar * loop.barLength);
    return item;
  }

  function halt() {
    pending = undefined;
    if (nextVoice && context.currentTime >= boundary) {
      disposeVoice(voice);
      voice = nextVoice;
      nextVoice = undefined;
    }
    saved = phase();
    disposeVoice(voice);
    disposeVoice(nextVoice);
    voice = undefined;
    nextVoice = undefined;
    boundary = undefined;
    fading = false;
  }

  function cancel() {
    halt();
    target = null;
    active = false;
    unavailable = false;
    hasSounded = false;
    saved = { bpm: 83, bar: 0, level: STAGE_LEVELS[0] };
    onChange();
  }

  function sync() {
    if (!active || paused || pending || unavailable) return;
    if (voice) {
      if (fading && target !== null) {
        // Web Audio cannot remove a stop time. Replace the fading source at
        // its current phase after disconnecting it, then retarget the tempo.
        halt();
      } else {
        update();
        return;
      }
    }
    const request = {};
    pending = request;
    Promise.resolve(enableAudio()).then((running) => {
      if (pending !== request) return;
      if (running?.state !== "running") throw new Error("Audio unavailable");
      context = running;
      const bpm = saved.bpm;
      getLoop(bpm);
      voice = schedule(bpm, saved.bar, context.currentTime, saved.level);
      hasSounded = true;
      update();
    }).catch(() => {
      if (pending === request) unavailable = true;
    }).finally(() => {
      if (pending !== request) return;
      pending = undefined;
      onChange();
    });
  }

  return {
    setTempo(bpm) {
      if (target === bpm) return;
      target = bpm;
      if (!active && bpm !== null) {
        active = true;
        saved = { bpm, bar: 0, level: STAGE_LEVELS[0] };
      }
      if (bpm === null && (!hasSounded || unavailable)) {
        cancel();
        return;
      }
      sync();
      onChange();
    },
    setPaused(value) {
      if (paused === value) return;
      paused = value;
      if (paused) halt();
      else sync();
    },
    cancel,
    dispose() {
      cancel();
      buffers.clear();
    },
    snapshot() {
      return { active, playing: Boolean(voice), error: unavailable, position: voice ? phase().bar * voice.barLength : 0 };
    },
  };
}
