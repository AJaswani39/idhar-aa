import { chooseEntrance, createCorruptionScore, entranceLength, REPRISE_SCORE } from "./tritoneCorruption.js";
import { renderScore, TRITONE_TEMPOS } from "./soundtrackRegistry.js";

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
  let profile = 0;
  let previousEntrance;
  let resumeStyle;
  let reprise;
  let repriseRequest;

  function levelAt(item, time) {
    if (item.fade && time >= item.fade.start) {
      return item.fade.level * Math.exp(-6 * (time - item.fade.start) / item.barLength);
    }
    const progress = Math.max(0, Math.min(1, (time - item.start - item.attack) / item.barLength));
    return item.fromLevel + (item.toLevel - item.fromLevel) * progress;
  }

  function phase() {
    if (!voice) return saved;
    const elapsed = Math.max(0, context.currentTime - voice.start);
    return {
      bpm: voice.bpm, bar: (voice.bar + elapsed / voice.barLength) % 12,
      level: levelAt(voice, context.currentTime), profile: voice.profile, entrance: voice.entrance,
    };
  }

  function getLoop(bpm, scope, entrance) {
    const key = `${bpm}:${scope}:${entrance}`;
    if (!buffers.has(key)) {
      const score = createCorruptionScore(bpm, scope, entrance);
      const buffer = renderScore(context, score);
      const start = Math.round(score.loopStart * buffer.sampleRate) / buffer.sampleRate;
      if (buffers.size >= 8) buffers.delete(buffers.keys().next().value);
      buffers.set(key, { buffer, start, barLength: (buffer.duration - start) / 12 });
    }
    return buffers.get(key);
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
    if (target === voice.bpm && voice.profile === profile && !nextVoice) return;

    if (target === null && index === 0 && !nextVoice) {
      fading = true;
      const start = Math.max(context.currentTime, voice.start + voice.attack);
      const level = levelAt(voice, start);
      voice.fade = { start, level };
      voice.gain.gain.cancelScheduledValues(start);
      voice.gain.gain.linearRampToValueAtTime(level, start);
      voice.gain.gain.setTargetAtTime(0, start, voice.barLength / 6);
      voice.source.stop(start + voice.barLength);
      return;
    }

    // Resolve the buffer before reading the clock. A render can span a downbeat.
    const scope = target === null ? Math.min(profile, Math.max(0, voice.profile - 1)) : profile;
    getLoop(bpm, scope, "A");
    if (nextVoice && context.currentTime >= boundary) return;
    if (nextVoice?.bpm === bpm && nextVoice.profile === scope) return;
    disposeVoice(nextVoice);
    const live = phase();
    if (boundary === undefined) {
      const barsToDownbeat = Math.floor(live.bar) + 1 - live.bar;
      boundary = context.currentTime + barsToDownbeat * voice.barLength;
    }
    const bar = Math.max(0, Math.round(live.bar + (boundary - context.currentTime) / voice.barLength)) % 12;
    nextVoice = schedule(bpm, bar, boundary, levelAt(voice, boundary), scope);
    const fadeStart = Math.max(context.currentTime, boundary - SOURCE_FADE);
    voice.gain.gain.cancelScheduledValues(fadeStart);
    voice.gain.gain.linearRampToValueAtTime(levelAt(voice, fadeStart), fadeStart);
    voice.gain.gain.linearRampToValueAtTime(0, boundary);
    voice.source.stop(boundary);
  }

  function schedule(bpm, bar, start, fromLevel, scope, entrance = "A", attack = SOURCE_FADE) {
    const loop = getLoop(bpm, scope, entrance);
    const toLevel = STAGE_LEVELS[TRITONE_TEMPOS.indexOf(bpm)];
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = loop.buffer;
    source.loop = true;
    source.loopStart = loop.start;
    source.loopEnd = loop.buffer.duration;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(fromLevel, start + attack);
    gain.gain.linearRampToValueAtTime(toLevel, start + attack + loop.barLength);
    source.connect(gain);
    gain.connect(mixer.bus(context, "music"));
    const item = { source, gain, start, bpm, bar, barLength: loop.barLength, fromLevel, toLevel, profile: scope, entrance, attack };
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
    const beginning = entrance !== "A" && bar === -entranceLength(entrance, scope);
    source.start(start, beginning ? 0 : Math.max(0, loop.start + bar * loop.barLength));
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

  function stopReprise() {
    repriseRequest = undefined;
    disposeVoice(reprise);
    reprise = undefined;
  }

  function cancel() {
    halt();
    stopReprise();
    resumeStyle = undefined;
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
      const scope = saved.profile ?? profile;
      const entrance = saved.bar < 0 ? saved.entrance : "A";
      const bar = resumeStyle === "pulse" ? Math.ceil(saved.bar * 12) / 12 % 12 : saved.bar;
      const attack = resumeStyle === "fade" ? 0.72 : SOURCE_FADE;
      resumeStyle = undefined;
      getLoop(bpm, scope, entrance);
      voice = schedule(bpm, bar, context.currentTime, saved.level, scope, entrance, attack);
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
    setTempo(bpm, options = {}) {
      const scope = options.profile ?? profile;
      if (target === bpm && profile === scope) return;
      target = bpm;
      profile = scope;
      if (!active && bpm !== null) {
        active = true;
        stopReprise();
        const entrance = options.entrance ?? chooseEntrance(profile, options, previousEntrance);
        previousEntrance = entrance;
        saved = { bpm, bar: -entranceLength(entrance, profile), level: STAGE_LEVELS[0], profile, entrance };
      }
      if (bpm === null && (!hasSounded || unavailable)) {
        cancel();
        return;
      }
      sync();
      onChange();
    },
    setResumeStyle(style) { resumeStyle = style; },
    async playReprise() {
      if (active || paused || reprise || repriseRequest) return;
      const request = {};
      repriseRequest = request;
      try {
        const running = await enableAudio();
        if (repriseRequest !== request || running?.state !== "running") return;
        const source = running.createBufferSource();
        const gain = running.createGain();
        source.buffer = renderScore(running, REPRISE_SCORE);
        source.connect(gain);
        gain.connect(mixer.bus(running, "music"));
        reprise = { source, gain };
        source.onended = () => {
          source.disconnect();
          gain.disconnect();
          if (reprise?.source === source) reprise = undefined;
        };
        source.start(running.currentTime);
      } catch {
        // Atmosphere is optional if the browser cannot start audio.
      } finally {
        if (repriseRequest === request) repriseRequest = undefined;
      }
    },
    stopReprise,
    setPaused(value) {
      if (paused === value) return;
      paused = value;
      if (paused) { halt(); stopReprise(); }
      else sync();
    },
    cancel,
    dispose() {
      cancel();
      buffers.clear();
    },
    snapshot() {
      return { active, hasSounded, bpm: voice?.bpm, profile: voice?.profile ?? profile, entrance: previousEntrance, playing: Boolean(voice), error: unavailable, position: voice ? phase().bar * voice.barLength : 0 };
    },
  };
}
