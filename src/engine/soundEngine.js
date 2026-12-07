import { DIAGNOSTIC_SAMPLES } from "./rendererEngine.js";
import { ARTICULATIONS, AUDIO_CONTEXT, COSMIC_HARMONICS, COSMIC_SOURCE } from "./cosmicHarmonicRegistry.js";

export function midiToFrequency(note) {
  return 440 * 2 ** ((note - 69) / 12);
}

export function getHarmonicPlan(entry, options = {}) {
  const { semitones = 0, octave = 0, articulation, voicing = "canonical" } = options;
  if (entry.sequence) {
    let offset = 0;
    return entry.sequence.flatMap((id) => {
      const part = COSMIC_HARMONICS[id];
      const cues = getHarmonicPlan(part, options).map((cue) => ({ ...cue, offset: cue.offset + offset }));
      offset += part.duration;
      return cues;
    });
  }

  const envelope = ARTICULATIONS[articulation] ?? entry;
  return entry.midiGroups.map((group, index) => {
    // Closed position folds that group into the octave above its lowest voice.
    const notes = voicing === "closed"
      ? group.map((note) => group[0] + ((note - group[0]) % 12 + 12) % 12)
      : group;
    const midi = [...new Set(notes)].map((note) => note + semitones + 12 * octave);
    const shift = semitones + 12 * octave;
    const frequencies = entry.referenceFrequencies && voicing !== "closed"
      ? midi.map((_, voice) => entry.referenceFrequencies[entry.midiGroups.length === 1 ? voice : index] * 2 ** (shift / 12))
      : midi.map(midiToFrequency);
    const attack = Math.min(envelope.attack * (entry.crescendo ? 1.6 - index * 0.26 : 1), entry.duration * 0.45);
    return {
      midi,
      frequencies,
      offset: index * entry.spacing,
      duration: entry.duration,
      attack,
      release: Math.min(envelope.release, entry.duration - attack),
      peak: entry.peak * (entry.crescendo ? 0.55 + 0.15 * index : 1),
      partials: entry.partials ?? [[1, 1]],
      legacy: entry.timing === "legacy" && !articulation,
    };
  });
}

function scheduleVoice(context, bus, cue, frequency, weight, start, onEnd) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const end = start + cue.duration;
  const peak = cue.peak * weight / cue.frequencies.length;
  const attackEnd = start + cue.attack;
  oscillator.type = "sine";
  oscillator.frequency.value = frequency;

  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(peak, attackEnd);
  if (cue.legacy) {
    gain.gain.exponentialRampToValueAtTime(0.001, end - 0.1);
  } else {
    gain.gain.setValueAtTime(peak, Math.max(attackEnd, end - cue.release));
    gain.gain.exponentialRampToValueAtTime(0.00001, end);
  }

  oscillator.connect(gain);
  gain.connect(bus);
  oscillator.onended = () => {
    oscillator.onended = null;
    oscillator.disconnect();
    gain.disconnect();
    onEnd();
  };
  oscillator.start(start);
  oscillator.stop(end);

  return () => {
    if (!oscillator.onended) return;
    oscillator.onended = null;
    gain.disconnect();
    oscillator.disconnect();
    oscillator.stop();
  };
}

const DIAGNOSTIC_SIGNATURES = new Set(DIAGNOSTIC_SAMPLES.map(({ communication }) => communication.harmonic));

export function createCosmicAudioPlayer({ preview = false, mixer } = {}) {
  const active = new Set();
  const emitted = new Set();
  let mode = AUDIO_CONTEXT.SILENT;
  let nextStart = 0;
  let nextHarmonic = 0;
  let volume = 1;
  let muted = false;
  let bus;
  let busContext;

  function cancel() {
    for (const sound of active) {
      sound.stops.forEach((stop) => stop());
      sound.release?.();
    }
    active.clear();
    nextStart = 0;
  }

  function updateGain() {
    if (bus) bus.gain.setValueAtTime(muted ? 0 : volume, busContext.currentTime);
  }

  return {
    setMode(next) {
      if (mode === next) return;
      cancel();
      mode = next;
    },
    setMix(level, isMuted) {
      volume = Math.max(0, Math.min(1, level));
      if (isMuted && !muted && !mixer) cancel();
      muted = isMuted;
      updateGain();
    },
    play(context, id, options = {}) {
      const entry = COSMIC_HARMONICS[id];
      if (!entry || context?.state !== "running") return false;

      if (options.diagnostic) {
        if (preview || mode !== AUDIO_CONTEXT.DIAGNOSTICS || !DIAGNOSTIC_SIGNATURES.has(id) || muted) return false;
        cancel();
      } else if (!preview) {
        if (!entry.contexts.includes(mode) || entry.source !== options.source) return false;
        const key = !options.dialogue && entry.repetition === "once-per-run" ? `${mode}:${id}` : options.event;
        if (key && emitted.has(key)) return false;
        if (key) emitted.add(key);
        if (muted && (!mixer || !options.onAccepted)) return false;
        if (mode === AUDIO_CONTEXT.GAMEPLAY && entry.priority < 3 && !options.dialogue && entry.cooldown && context.currentTime < nextHarmonic) return false;
        if ([...active].some((sound) => sound.priority > entry.priority)) return false;
        if ([...active].some((sound) => sound.priority < entry.priority)) cancel();
      } else {
        cancel();
      }

      if (!mixer && busContext !== context) {
        cancel();
        bus?.disconnect();
        busContext = context;
        bus = context.createGain();
        bus.connect(context.destination);
        updateGain();
      }

      const output = mixer
        ? mixer.bus(context, [AUDIO_CONTEXT.PRELUDE, AUDIO_CONTEXT.CINEMATIC].includes(mode) ? "cinematic" :
          entry.source === COSMIC_SOURCE ? "cosmic" : "system")
        : bus;
      const tunable = mode !== AUDIO_CONTEXT.PRELUDE;
      const cues = getHarmonicPlan(entry, preview ? options : tunable
        ? { semitones: options.semitones, octave: options.octave }
        : {});
      const start = Math.max(context.currentTime, nextStart);
      const end = start + Math.max(...cues.map((cue) => cue.offset + cue.duration));
      const sound = { priority: entry.priority, stops: [], release: options.onAccepted?.(entry) };
      const finish = () => {
        active.delete(sound);
        sound.release?.();
      };
      if (muted) {
        const timer = setTimeout(finish, (end - context.currentTime) * 1000);
        sound.stops.push(() => clearTimeout(timer));
      } else {
        let remaining = cues.reduce((count, cue) => count + cue.frequencies.length * cue.partials.length, 0);
        for (const cue of cues) {
          for (const frequency of cue.frequencies) {
            for (const [multiple, weight] of cue.partials) {
              sound.stops.push(scheduleVoice(context, output, cue, frequency * multiple, weight, start + cue.offset, () => {
                if (--remaining === 0) finish();
              }));
            }
          }
        }
      }
      active.add(sound);
      nextStart = end;
      if (mode === AUDIO_CONTEXT.GAMEPLAY && entry.cooldown && !options.diagnostic) nextHarmonic = nextStart + entry.cooldown / 1000;
      return true;
    },
    cancel,
    dispose() {
      cancel();
      bus?.disconnect();
      bus = undefined;
      busContext = undefined;
    },
  };
}

export function playCosmicCue(player, context, id, event = id, onAccepted, dialogue = false) {
  return player.play(context, id, {
    event, onAccepted, dialogue,
    source: COSMIC_HARMONICS[id]?.source ?? COSMIC_SOURCE,
  });
}
