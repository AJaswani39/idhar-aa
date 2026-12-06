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
  let context;
  let source;
  let sourceGain;
  let startedAt = 0;
  let position = 0;
  let wantsPlay = false;
  let repeat = false;
  let shuffle = false;
  let loading = false;
  let error = false;
  let terminated = false;
  let request = 0;
  let manualStart = 0;
  let history = [];
  let prospective = null;
  let loadController;

  function duration() {
    return buffers.get(track?.id)?.duration ?? track?.duration ?? 0;
  }

  function currentTime() {
    return source ? Math.min(duration(), context.currentTime - startedAt) : position;
  }

  function interruption() {
    return [...interruptions.values()].reduce((top, mode) => INTERRUPTION[mode] > (INTERRUPTION[top] ?? 0) ? mode : top, null);
  }

  function publish() {
    const mode = interruption() ?? (terminated ? "STOP" : null);
    snapshot = {
      track, position: currentTime(), duration: duration(), playing: Boolean(source), wantsPlay,
      repeat, shuffle, loading, error, mode,
      blocked: interruptions.has("phase") || INTERRUPTION[interruption()] >= INTERRUPTION.STOP,
      status: statuses[mode], manualStart,
    };
    for (const listener of listeners) listener();
  }

  function halt() {
    request += 1;
    loadController?.abort();
    loadController = undefined;
    loading = false;
    if (!source) return;
    position = currentTime();
    source.onended = null;
    source.stop();
    source.disconnect();
    sourceGain.disconnect();
    source = undefined;
    sourceGain = undefined;
  }

  function navigate(direction) {
    if (!available.length) return;
    let next;
    history = history.filter((entry) => available.includes(entry));
    if (shuffle && direction < 0 && history.length) next = history.pop();
    else if (shuffle && direction > 0 && available.length > 1) {
      const alternatives = available.filter((entry) => entry !== track);
      next = alternatives[Math.floor(Math.random() * alternatives.length)];
      history.push(track);
    } else {
      const index = available.indexOf(track);
      next = available[(index + direction + available.length) % available.length];
    }
    select(next, wantsPlay);
  }

  async function start() {
    if (!wantsPlay || !track || source || loading || INTERRUPTION[interruption()] >= INTERRUPTION.PAUSE) return;
    const attempt = ++request;
    const selected = track;
    loading = true;
    publish();
    try {
      const activeContext = await (prospective ?? enableAudio());
      if (attempt !== request) return;
      if (!activeContext || activeContext.state !== "running") throw new Error("Audio unavailable");
      context = activeContext;
      let buffer = buffers.get(track.id);
      if (!buffer) {
        if (track.playbackType === "procedural") {
          buffer = renderScore(context, track.source);
        } else {
          loadController = new AbortController();
          const response = await fetch(track.source, { signal: loadController.signal });
          if (!response.ok) throw new Error("Recording unavailable");
          buffer = await context.decodeAudioData(await response.arrayBuffer());
        }
        if (attempt !== request) return;
        buffers.set(selected.id, buffer);
      }
      position = position >= buffer.duration ? 0 : position;
      const node = context.createBufferSource();
      node.buffer = buffer;
      const fade = context.createGain();
      fade.gain.setValueAtTime(0, context.currentTime);
      fade.gain.linearRampToValueAtTime(1, context.currentTime + 0.025);
      node.connect(fade);
      fade.connect(mixer.bus(context, "music"));
      node.onended = () => {
        if (source !== node) return;
        node.disconnect();
        fade.disconnect();
        source = undefined;
        sourceGain = undefined;
        position = 0;
        if (repeat) void start();
        else navigate(1);
      };
      node.start(0, position);
      source = node;
      sourceGain = fade;
      startedAt = context.currentTime - position;
      error = false;
    } catch {
      if (attempt !== request) return;
      wantsPlay = false;
      error = true;
    } finally {
      if (attempt === request) {
        loadController = undefined;
        loading = false;
        publish();
      }
    }
  }

  function sync() {
    const mode = interruption();
    mixer.duck(mode === "DUCK");
    if (INTERRUPTION[mode] >= INTERRUPTION.PAUSE) halt();
    else void start();
    publish();
  }

  function select(entry, play) {
    if (!available.includes(entry)) return;
    halt();
    track = entry;
    position = 0;
    error = false;
    wantsPlay = play;
    sync();
  }

  function stop() {
    wantsPlay = false;
    halt();
    position = 0;
    terminated = true;
  }

  publish();
  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => snapshot,
    tick() { if (source) publish(); },
    setLibrary(session) {
      available = tracks.filter((entry) => trackAvailability(entry, session) === "Playable");
      if (!available.includes(track)) select(available[0], false);
      if (!available.length) {
        halt();
        track = undefined;
        position = 0;
        wantsPlay = false;
        publish();
      }
    },
    play(entry = track) {
      if (!entry || !available.includes(entry) || snapshot.blocked) return;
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
      wantsPlay = false;
      halt();
      publish();
    },
    seek(seconds) {
      halt();
      position = Math.max(0, Math.min(duration(), seconds));
      sync();
    },
    navigate,
    toggleRepeat() { repeat = !repeat; publish(); },
    toggleShuffle() { shuffle = !shuffle; history = []; publish(); },
    interrupt(key, mode) {
      interruptions.set(key, mode);
      if (mode === "STOP") stop();
      if (mode === "SILENCE") {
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
      sync();
    },
    dispose() {
      stop();
      terminated = false;
      interruptions.clear();
      buffers.clear();
      mixer.duck(false);
      publish();
    },
  };
}
