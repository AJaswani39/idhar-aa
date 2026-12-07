export const TRITONE_TEMPOS = [83, 100, 125, 140, 160];

const DEFAULT_REPETITIONS = [4, 4, 4, 4, 4];
const BASS_STEPS = [0, 2, 3, 5, 6, 8, 9, 11];
const BASS_INTERVALS = [0, 7, 0, 6, 0, 7, 0, 6];
const LEAD_MOTIF = [7, 3, 4, 7, 3, 4, 10, 9, 7, 6, 3, 1];
const TRITONEFINITY_LEVELS = { kick: 1.65, snare: 1.75, bass: 1.55, sub: 1.4, fill: 1.15 };
const PETRUSHKA_FINALE = [48, 52, 55, 54, 58, 61, 72, 78];

export function tritonefinity(repetitions = DEFAULT_REPETITIONS, onlyTempo, { infinite = false, dangerLoop = false } = {}) {
  const notes = [];
  let time = 0;
  let measure = 0;
  function addBar(bpm) {
    const eighth = 20 / bpm;
    const bassRoot = 36 + measure % 4 * 3;
    const transposition = measure * 2 % 12;
    for (let pulse = 0; pulse < 12; pulse += 1) {
      const at = time + pulse * eighth;
      const downbeat = pulse % 3 === 0;
      const accent = downbeat ? 1 : 0.72;
      // The organ traverses all twelve chromatic pairs in each bar.
      notes.push([at, eighth * 0.76 + 0.055, 48 + pulse, 0.048 * accent * 0.7, "organ"]);
      notes.push([at, eighth * 0.76 + 0.055, 54 + pulse, 0.043 * accent * 0.7, "organ"]);
      const bassIndex = BASS_STEPS.indexOf(pulse);
      if (bassIndex >= 0) {
        const midi = bassRoot + BASS_INTERVALS[bassIndex];
        notes.push([at, eighth * 1.1 + 0.055, midi, 0.105 * 0.8, "bass"]);
        notes.push([at, eighth * 0.85 + 0.06, midi - 12, 0.036 * 0.8, "sub"]);
      }
      if ([0, 5, 6, 8, 11].includes(pulse)) {
        notes.push([at, 0.24, 0, (pulse === 0 || pulse === 6 ? 0.18 : 0.11) * 0.8, "kick"]);
      }
      if (pulse === 3 || pulse === 9) {
        notes.push([at, 0.14, 0, 0.15 * 0.8, "snare"]);
        notes.push([at, 0.105, 50, 0.035 * 0.8, "bass"]);
      }
      notes.push([at, downbeat ? 0.075 : 0.04, 0, (downbeat ? 0.064 : 0.031) * 0.8, "hat"]);
      if (measure % 4 === 3 && pulse >= 9) notes.push([at, 0.09, 0, 0.07 * 0.8, "fill"]);
      if (pulse % 3 === 1) {
        const chordRoot = 53 + (measure * 3 + Math.floor(pulse / 3) * 3) % 12;
        for (const interval of [0, 4, 10, 13]) {
          notes.push([at, eighth * 0.43 + 0.07, chordRoot + interval, 0.027 * 0.55, "comping"]);
        }
      }
      if (bpm >= 125 || (pulse !== 5 && pulse !== 11)) {
        notes.push([at, eighth * 0.65 + 0.07, 72 + (LEAD_MOTIF[pulse] + transposition) % 17, 0.047 * 0.6, "lead"]);
      }
    }
    time += eighth * 12;
    measure += 1;
  }

  if (dangerLoop) {
    // Render a preceding bar so the wrapped downbeat includes the same tails.
    measure = 11;
    addBar(onlyTempo);
    const loopStart = time;
    measure = 0;
    for (let bar = 0; bar < 12; bar += 1) addBar(onlyTempo);
    return { notes, duration: time, loopStart, tritonefinityMix: true };
  }

  for (const [stage, bpm] of TRITONE_TEMPOS.entries()) {
    if (onlyTempo && onlyTempo !== bpm) continue;
    for (let bar = 0; bar < repetitions[stage]; bar += 1) addBar(bpm);
  }
  if (onlyTempo) return { notes, duration: time, tritonefinityMix: true };

  const endOfBuildup = time;
  if (infinite) {
    // Four-bar comping/fills and six-bar lead transposition realign every 12 bars.
    for (let bar = 0; bar < 12; bar += 1) addBar(TRITONE_TEMPOS.at(-1));
    return { notes, duration: time, loopStart: endOfBuildup, tritonefinityMix: true };
  }

  for (const pitch of PETRUSHKA_FINALE) notes.push([time + 0.07, 1, pitch, 0.045, "finale"]);
  return { notes, duration: time + 1.2, finaleStart: endOfBuildup, tritonefinityMix: true };
}

function ambient(bpm, chords, arpeggio) {
  const beat = 60 / bpm;
  const notes = [];
  for (let bar = 0; bar < 12; bar += 1) {
    const chord = chords[bar % chords.length];
    const time = bar * 4 * beat;
    chord.forEach((midi, voice) => {
      notes.push([time, beat * 3.99, midi, voice === 0 ? 0.17 : 0.075]);
    });
    arpeggio.forEach((voice, step) => {
      notes.push([time + step * beat, beat * 0.96, chord[voice] + 12, 0.21]);
    });
  }
  return { notes, duration: 48 * beat };
}

function track(id, title, description, options = {}) {
  return Object.freeze({
    id, title, description, artist: "IDHAR AA", album: "Cosmic Audio Interference",
    source: null, duration: null, bpm: null, timeSignature: null, unlock: {},
    playbackType: "pending", restrictions: "ConeOS only", ...options,
  });
}

function procedural(score, bpm, timeSignature) {
  return { source: score, playbackType: "procedural", duration: score.duration, bpm, timeSignature };
}

export const SOUNDTRACK = Object.freeze([
  track("coneos", "ConeOS Theme", "Soft electronic pads and a rising workstation motif.",
    procedural(ambient(84, [[48, 55, 59, 64], [45, 52, 55, 60], [41, 53, 57, 64], [43, 55, 57, 62]], [1, 2, 3, 2]), 84, "4/4")),
  track("betu", "Betu’s Lullaby", "A gentle melody over major ninth and 6/9 harmonies.",
    procedural(ambient(72, [[48, 55, 59, 64, 62], [48, 55, 57, 64, 62]], [3, 4, 2, 1]), 72, "4/4")),
  track("moochh", "Moochh Groove", "Playful jazz-inspired instrumental."),
  track("instance", "Instance 0", "Mysterious quartal harmonies."),
  track("null-zone", "Null Zone", "Sparse ambient textures. Reserved for listening in ConeOS."),
  track("tritonefinity", "Tritonefinity", "A 12/8 fusion buildup with chromatic organ tritones and a Petrushka finale.",
    {
      ...procedural(tritonefinity(), TRITONE_TEMPOS, "12/8"),
      artist: "Big Moochh", album: "The Keenchh Sessions",
      infiniteSource: tritonefinity(undefined, undefined, { infinite: true }),
    }),
  track("bittersweet", "Bittersweet", "Reserved for an original piano composition."),
  track("recording", "Unidentified Recording", "Restricted narrative recording.", {
    unlock: { event: "unidentified-recording-recovered" }, restrictions: "Reserved for a future narrative event",
  }),
]);

export function trackAvailability(entry, session = {}) {
  if ((entry.unlock.chapter && (session.story?.chapter ?? 0) < entry.unlock.chapter) ||
      (entry.unlock.event && !session.triggeredEvents?.includes(entry.unlock.event))) return "Locked";
  if (!entry.source || !["procedural", "recording"].includes(entry.playbackType)) return "Awaiting original recording";
  return "Playable";
}

// Smooth spectral weighting lets the sweep wrap each octave without a hard edge.
function shepardSample(seconds) {
  const position = seconds / 2.4;
  let sample = 0;
  for (let octave = 0; octave < 4; octave += 1) {
    const pitch = octave + position;
    const weight = Math.sin(Math.PI * Math.min(1, pitch / 4)) ** 2;
    const cycles = 32.7 * 2 ** octave * 2.4 * Math.expm1(Math.LN2 * position) / Math.LN2;
    sample += weight * Math.sin(2 * Math.PI * cycles);
  }
  return sample * 0.45;
}

function voiceSample(voice, phase, seconds, noise, previousNoise) {
  switch (voice) {
    case "organ": return Math.sin(phase) + 0.27 * Math.sin(phase * 2) + 0.12 * Math.sin(phase * 3);
    case "sub": return Math.sin(phase);
    case "shadow": return Math.sin(phase) + 0.22 * Math.sin(phase * 2);
    case "shepard": return shepardSample(seconds);
    case "bass":
    case "comping":
    case "lead":
    case "finale": return (Math.sin(phase) - Math.sin(phase * 3) / 9 + Math.sin(phase * 5) / 25) * 0.85;
    case "kick": return Math.sin(2 * Math.PI * (47 * seconds + 2.5 * (1 - Math.exp(-36 * seconds)))) * Math.exp(-17 * seconds);
    case "fill": return (noise - previousNoise * 0.35) * Math.exp(-30 * seconds);
    case "snare": return (0.75 * noise + 0.25 * Math.sin(2 * Math.PI * 174 * seconds)) * Math.exp(-23 * seconds);
    case "hat": return (noise - previousNoise) * 0.6 * Math.exp(-39 * seconds);
    default: return Math.sin(phase) + 0.17 * Math.sin(phase * 2);
  }
}

function renderVoice(rate, frames, midi, voice) {
  const data = new Float32Array(frames);
  const frequency = 2 * Math.PI * 440 * 2 ** ((midi - 69) / 12) / rate;
  const percussive = ["kick", "snare", "hat", "fill"].includes(voice);
  const attack = rate * (percussive ? 0.002 : voice ? 0.009 : 0.055);
  const release = rate * (percussive ? 0.015 : voice === "finale" ? 0.3 : voice ? 0.06 : 0.13);
  let seed = 12839;
  let previousNoise = 0;
  let filtered = 0;
  const shadowFilter = 1 - Math.exp(-2 * Math.PI * 180 / rate);
  for (let i = 0; i < frames; i += 1) {
    const envelope = Math.min(1, i / attack, (frames - 1 - i) / release) * (1 - 0.48 * i / frames);
    if (percussive) seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const noise = seed / 2147483648 - 1;
    const sample = voiceSample(voice, i * frequency, i / rate, noise, previousNoise);
    if (voice === "shadow") filtered += shadowFilter * (sample - filtered);
    data[i] = envelope * (voice === "shadow" ? filtered : sample);
    previousNoise = noise;
  }
  return data;
}

function masterTritonefinity(data, rate, loopStart) {
  const attack = Math.exp(-1 / (0.008 * rate));
  const release = Math.exp(-1 / (0.085 * rate));
  const threshold = 0.14;
  const knee = 0.48;
  const ceiling = 0.65;
  let envelope = 0;

  function detect(peak) {
    const smoothing = peak > envelope ? attack : release;
    envelope = peak + smoothing * (envelope - peak);
  }

  function process(start, end) {
    for (let i = start; i < end; i += 1) {
      const sample = data[i];
      detect(Math.abs(sample));
      // A 3:1 compressor followed by makeup gain and a bounded soft peak limiter.
      const compression = envelope > threshold ? (threshold / envelope) ** (2 / 3) : 1;
      const output = sample * compression * 1.4;
      const excess = Math.max(0, Math.abs(output) - knee);
      data[i] = excess ? Math.sign(output) * (knee + excess / (1 + excess / (ceiling - knee))) : output;
    }
  }

  if (loopStart === undefined) {
    process(0, data.length);
    return;
  }
  const seam = Math.round(loopStart * rate);
  process(0, seam);
  // Seed the detector with the previous cycle's tail so the loop downbeat
  // retains its compression state when the native source wraps.
  envelope = 0;
  const warmup = Math.round(rate * 0.85);
  for (let i = Math.max(seam, data.length - warmup); i < data.length; i += 1) detect(Math.abs(data[i]));
  process(seam, data.length);
}

export function renderScore(context, { notes, duration, loopStart, tritonefinityMix }) {
  const rate = 22050;
  const buffer = context.createBuffer(1, Math.round(duration * rate), rate);
  const data = buffer.getChannelData(0);
  const voices = new Map();
  for (const [time, length, midi, volume, voice] of notes) {
    const start = Math.round(time * rate);
    const frames = Math.round(length * rate);
    const key = `${voice}:${midi}:${frames}`;
    if (!voices.has(key)) voices.set(key, renderVoice(rate, frames, midi, voice));
    const samples = voices.get(key);
    const count = Math.min(data.length - start, frames);
    const level = volume * (tritonefinityMix ? (TRITONEFINITY_LEVELS[voice] ?? 1) : 0.66);
    for (let i = 0; i < count; i += 1) data[start + i] += level * samples[i];
  }
  if (tritonefinityMix) {
    masterTritonefinity(data, rate, loopStart);
    return buffer;
  }
  const peak = data.reduce((max, sample) => Math.max(max, Math.abs(sample)), 0);
  const scale = Math.min(1, 0.52 / (peak || 1));
  if (scale < 1) for (let i = 0; i < data.length; i += 1) data[i] *= scale;
  return buffer;
}
