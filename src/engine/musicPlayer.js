import { createDangerSoundtrack } from "./dangerSoundtrack.js";
import { SOUNDTRACK, renderScore, trackAvailability } from "./soundtrackRegistry.js";

export const INTERRUPTION = Object.freeze({ DUCK: 1, PAUSE: 2, HOLD: 3, STOP: 4, SILENCE: 5 });

const statuses = {
  DUCK: ["Playback ducked", "Cosmic communication received."],
  PAUSE: ["Playback suspended", "Instance 0 communication has priority."],
  HOLD: ["Playback held", "Awaiting operator acknowledgement."],
  STOP: ["Playback terminated", "Cosmic authority override."],
  SILENCE: ["Playback suspended", "ConeTunes is unavailable during this transmission."],
};

export function harmonicInterruption(entry) {
  if (entry.authority === "final-instruction") return "HOLD";
  if (["DOUBLE_TRITONE", "DOUBLE_TRITONE_OCTAVES", "TRIPLE_TRITONE", "ASCENDING_TRITONES"].includes(entry.id)) return "STOP";
  if (entry.priority >= 3 || ["MINOR_MAJOR_NINTH", "SUSPICIOUS_ACTIVITY"].includes(entry.id)) return "PAUSE";
  return "DUCK";
}

export function createMusicPlayer({ mixer, enableAudio, tracks = SOUNDTRACK, cancelAudio = () => {} }) {
  const listeners = new Set();
  const interruptions = new Map();
  const buffers = new Map();
  let available = tracks.filter((entry) => trackAvailability(entry) === "Playable");
  let track = available[0];
  let snapshot;
  let current;
  let queued;
  let pending;
  let preload;
  let context;
  let position = 0;
  let wantsPlay = false;
  let repeat = "off";
  let infinite = false;
  let shuffle = false;
  let error = false;
  let terminated = false;
  let manualStart = 0;
  let history = [];
  let played = new Set();
  let prospective;
  const danger = createDangerSoundtrack({ mixer, enableAudio, onChange: publish });
  const dangerTrack = tracks.find((entry) => entry.id === "tritonefinity");

  function score(entry = track) {
    return infinite && entry?.infiniteSource ? entry.infiniteSource : entry?.source;
  }

  function duration() {
    const key = track?.playbackType === "recording" ? track : score();
    return current?.buffer.duration ?? buffers.get(key)?.duration ?? score()?.duration ?? track?.duration ?? 0;
  }

  function mode() {
    return [...interruptions.values()].reduce((top, next) => INTERRUPTION[next] > (INTERRUPTION[top] ?? 0) ? next : top, null);
  }

  function publish() {
    const interruption = mode();
    const override = danger.snapshot();
    const statusMode = interruption ?? (terminated && !override.active ? "STOP" : null);
    snapshot = {
      track, position: current ? offsetOf(current) : position, duration: duration(), playing: Boolean(current), wantsPlay,
      repeat, infinite: Boolean(infinite && track?.infiniteSource), shuffle, loading: Boolean(pending), error,
      mode: statusMode, interruptionActive: Boolean(interruption),
      blocked: interruptions.has("phase") || INTERRUPTION[interruption] >= INTERRUPTION.STOP,
      status: statuses[statusMode], manualStart,
    };
    if (override.active) {
      snapshot = {
        ...snapshot, track: dangerTrack, initiator: "Instance 0", position: override.position,
        pursuitStarted: override.hasSounded, pursuitTempo: override.bpm,
        corruption: override.bpm ? override.profile * (override.bpm - 70) / 270 : 0,
        infinite: true, playing: override.playing, blocked: true, wantsPlay: true, error: override.error,
      };
    }
    for (const listener of listeners) listener();
  }

  function offsetOf(voice) {
    const elapsed = voice.offset + Math.max(0, context.currentTime - voice.start);
    if (!voice.node.loop || elapsed < voice.buffer.duration) return Math.min(voice.buffer.duration, elapsed);
    return voice.node.loopStart + (elapsed - voice.node.loopStart) % (voice.buffer.duration - voice.node.loopStart);
  }

  function disconnect(voice, stop = false) {
    if (!voice) return;
    voice.node.onended = null;
    if (stop) voice.node.stop();
    voice.node.disconnect();
    voice.gain.disconnect();
  }

  function clearQueue() {
    preload?.abort();
    preload = undefined;
    disconnect(queued, true);
    queued = undefined;
  }

  function promote() {
    if (!queued || context.currentTime < queued.start) return false;
    disconnect(current);
    history.push(track);
    current = queued;
    queued = undefined;
    track = current.entry;
    if (played.has(track)) played.clear();
    played.add(track);
    return true;
  }

  function halt() {
    pending?.abort();
    pending = undefined;
    promote();
    clearQueue();
    if (!current) return;
    position = offsetOf(current);
    disconnect(current, true);
    current = undefined;
  }

  function nextTrack(wrap) {
    if (!shuffle) {
      const next = available.indexOf(track) + 1;
      return available[next] ?? (wrap ? available[0] : undefined);
    }
    let choices = available.filter((entry) => !played.has(entry) && entry !== track);
    if (!choices.length && wrap) choices = available.length === 1 ? available : available.filter((entry) => entry !== track);
    return choices[Math.floor(Math.random() * choices.length)];
  }

  async function prepare(entry, arrangement, signal) {
    const key = entry.playbackType === "procedural" ? arrangement : entry;
    if (buffers.has(key)) return buffers.get(key);
    let buffer;
    if (entry.playbackType === "procedural") buffer = renderScore(context, arrangement);
    else {
      const response = await fetch(entry.source, { signal });
      if (!response.ok) throw new Error("Recording unavailable");
      buffer = await context.decodeAudioData(await response.arrayBuffer());
    }
    if (!signal.aborted) buffers.set(key, buffer);
    return buffer;
  }

  function schedule(entry, buffer, when, offset, loop, loopStart = 0) {
    const node = context.createBufferSource();
    node.buffer = buffer;
    node.loop = loop;
    node.loopStart = loopStart;
    node.loopEnd = buffer.duration;
    const gain = context.createGain();
    // Only manual starts and resumes need a fade. Scheduled track changes use
    // the exact previous end time and the new recording's own envelope.
    if (offset || when <= context.currentTime) {
      gain.gain.setValueAtTime(0, when);
      gain.gain.linearRampToValueAtTime(1, when + 0.025);
    }
    node.connect(gain);
    gain.connect(mixer.bus(context, "music"));
    const voice = { node, gain, entry, buffer, start: when, offset };
    node.onended = () => {
      if (current !== voice) return;
      if (promote()) {
        publish();
        void queueNext();
        return;
      }
      disconnect(voice);
      current = undefined;
      position = 0;
      const following = preload ? undefined : nextTrack(repeat === "all");
      if (following) advance(following);
      else if (!preload) {
        wantsPlay = false;
        played.clear();
        publish();
      }
    };
    node.start(when, offset);
    return voice;
  }

  function advance(entry) {
    history.push(track);
    if (played.has(entry)) played.clear();
    select(entry, true, false);
  }

  async function queueNext() {
    if (!current || current.node.loop || queued || preload) return;
    const next = nextTrack(repeat === "all");
    if (!next) return;
    const controller = new AbortController();
    preload = controller;
    const from = current;
    try {
      const buffer = await prepare(next, next.source, controller.signal);
      if (controller.signal.aborted) return;
      const when = from.start + from.buffer.duration - from.offset;
      if (current === from && context.currentTime < when) queued = schedule(next, buffer, when, 0, false);
      else if (!current && wantsPlay) {
        preload = undefined;
        advance(next);
      }
    } catch {
      if (!controller.signal.aborted && !current) {
        wantsPlay = false;
        error = true;
        publish();
      }
    } finally {
      if (preload === controller) preload = undefined;
    }
  }

  async function start() {
    if (danger.snapshot().active || !wantsPlay || !track || current || pending || preload || INTERRUPTION[mode()] >= INTERRUPTION.PAUSE) return;
    const controller = new AbortController();
    pending = controller;
    publish();
    try {
      const activeContext = await (prospective ?? enableAudio());
      if (controller.signal.aborted) return;
      if (!activeContext || activeContext.state !== "running") throw new Error("Audio unavailable");
      context = activeContext;
      const arrangement = score();
      const buffer = await prepare(track, arrangement, controller.signal);
      if (controller.signal.aborted) return;
      const loopStart = arrangement?.loopStart === undefined ? 0 :
        Math.round(arrangement.loopStart * buffer.sampleRate) / buffer.sampleRate;
      position = position >= buffer.duration ? (loopStart || 0) : position;
      current = schedule(track, buffer, context.currentTime, position, repeat === "one" || infinite, loopStart);
      played.add(track);
      error = false;
      void queueNext();
    } catch {
      if (controller.signal.aborted) return;
      wantsPlay = false;
      error = true;
    } finally {
      if (pending === controller) {
        pending = undefined;
        publish();
      }
    }
  }

  function sync() {
    const interruption = mode();
    mixer.duck(interruption === "DUCK");
    danger.setPaused(INTERRUPTION[interruption] >= INTERRUPTION.PAUSE);
    if (INTERRUPTION[interruption] >= INTERRUPTION.PAUSE) halt();
    else void start();
    publish();
  }

  function select(entry, play, resetTraversal = true) {
    if (!available.includes(entry)) return;
    halt();
    if (entry !== track) infinite = false;
    track = entry;
    position = 0;
    error = false;
    wantsPlay = play;
    if (resetTraversal) played.clear();
    sync();
  }

  function stop() {
    wantsPlay = false;
    halt();
    position = 0;
    played.clear();
  }

  function requeue() {
    promote();
    clearQueue();
    void queueNext();
  }

  publish();
  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => snapshot,
    tick() {
      if (promote()) void queueNext();
      if (current || danger.snapshot().active) publish();
    },
    setDangerTempo(bpm, options = {}) {
      const { interrupted = false } = options;
      if (!dangerTrack || interruptions.has("phase")) return;
      if (bpm !== null && !danger.snapshot().active) {
        wantsPlay = false;
        terminated = false;
        halt();
      }
      if (bpm === null && interrupted && danger.snapshot().active) danger.cancel();
      else danger.setTempo(bpm, options);
    },
    setDangerResume(style) { danger.setResumeStyle(style); },
    playReprise() {
      if (!current && !wantsPlay && !pending && !mode()) return danger.playReprise();
    },
    stopReprise: danger.stopReprise,
    setLibrary(session) {
      const next = tracks.filter((entry) => trackAvailability(entry, session) === "Playable");
      if (next.length === available.length && next.every((entry, index) => entry === available[index])) return;
      available = next;
      if (available.includes(track)) requeue();
      else if (available.length) select(available[0], false);
      else {
        stop();
        track = undefined;
        infinite = false;
      }
      publish();
    },
    play(entry = track) {
      if (!entry || !available.includes(entry) || snapshot.blocked) return;
      danger.stopReprise();
      prospective = Promise.resolve(enableAudio()).catch(() => undefined);
      manualStart += 1;
      terminated = false;
      error = false;
      if (entry !== track) select(entry, true);
      else {
        wantsPlay = true;
        sync();
      }
    },
    pause() {
      if (danger.snapshot().active) return;
      wantsPlay = false;
      halt();
      publish();
    },
    stop() {
      if (danger.snapshot().active) return;
      stop();
      terminated = false;
      publish();
    },
    seek(seconds) {
      if (danger.snapshot().active) return;
      halt();
      position = Math.max(0, Math.min(duration(), seconds));
      sync();
    },
    navigate(direction) {
      if (danger.snapshot().active) return;
      promote();
      if (!available.length) return;
      history = history.filter((entry) => available.includes(entry));
      const index = available.indexOf(track);
      const next = shuffle
        ? (direction < 0 ? history.pop() : nextTrack(true))
        : available[(index + direction + available.length) % available.length];
      if (next) {
        if (shuffle && direction > 0) history.push(track);
        select(next, wantsPlay);
      }
      publish();
    },
    setRepeat(value) {
      if (!["off", "all", "one"].includes(value) || repeat === value) return;
      const loopChanged = !infinite && (repeat === "one" || value === "one");
      if (loopChanged) halt();
      repeat = value;
      if (!loopChanged) requeue();
      sync();
    },
    setInfinite(value) {
      promote();
      if (!track?.infiniteSource || infinite === value || snapshot.blocked) return;
      halt();
      infinite = value;
      const peakStart = track.infiniteSource.loopStart;
      if (!value && position >= peakStart) {
        const finalBar = 240 / track.bpm.at(-1);
        position = peakStart - finalBar + (position - peakStart) % finalBar;
      } else if (value && position >= peakStart) {
        position = peakStart;
      }
      sync();
    },
    toggleShuffle() {
      promote();
      shuffle = !shuffle;
      history = [];
      played = new Set(track ? [track] : []);
      requeue();
      publish();
    },
    interrupt(key, interruption) {
      interruptions.set(key, interruption);
      danger.stopReprise();
      if (key === "phase" || interruption === "SILENCE") danger.cancel();
      if (interruption === "STOP" && !danger.snapshot().active) {
        stop();
        terminated = true;
      }
      if (interruption === "SILENCE") {
        wantsPlay = false;
        cancelAudio();
      }
      sync();
    },
    release(key) {
      if (interruptions.delete(key)) sync();
    },
    requiresPlay() {
      wantsPlay = false;
      halt();
      publish();
    },
    dispose() {
      danger.dispose();
      stop();
      terminated = false;
      repeat = "off";
      infinite = false;
      interruptions.clear();
      buffers.clear();
      mixer.duck(false);
      publish();
    },
  };
}
