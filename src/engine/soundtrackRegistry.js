export const TRITONE_TEMPOS = [83, 100, 125, 140, 160];

export function tritonefinity(repetitions = [3, 3, 3, 3, 3], onlyTempo) {
  const notes = [];
  let time = 0;
  let measure = 0;
  for (const [stage, bpm] of TRITONE_TEMPOS.entries()) {
    if (onlyTempo && onlyTempo !== bpm) continue;
    const beat = 60 / bpm;
    for (let bar = 0; bar < repetitions[stage]; bar += 1, measure += 1) {
      const root = 48 + measure % 12;
      notes.push([time, beat * 3.8, root - 12, 0.2]);
      for (const [step, offset, length] of [[0, 0, 2.6], [3, 6, 2], [6, 12, 2], [9, 6, 2.5]]) {
        notes.push([time + step * beat / 3, length * beat / 3, root + offset, 0.29]);
      }
      notes.push([time + beat * 2, beat * 1.9, root + 6, 0.13]);
      if (stage >= 2) notes.push([time + beat * 7 / 3, beat / 3, root + 18, 0.15]);
      if (stage >= 3) notes.push([time + beat * 11 / 3, beat / 3, root + 13, 0.15]);
      if (stage === 4) notes.push([time + beat, beat * 2.8, root + 1, 0.13]);
      time += beat * 4;
    }
  }
  return { notes, duration: time };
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
  track("tritonefinity", "Tritonefinity", "An accelerating chromatic ascent in compound quadruple meter.",
    procedural(tritonefinity(), TRITONE_TEMPOS, "12/8")),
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

export function renderScore(context, { notes, duration }) {
  const rate = 22050;
  const buffer = context.createBuffer(1, Math.ceil(duration * rate), rate);
  const data = buffer.getChannelData(0);
  for (const [time, length, midi, volume] of notes) {
    const start = Math.round(time * rate);
    const count = Math.min(data.length - start, Math.round(length * rate));
    const frequency = 2 * Math.PI * 440 * 2 ** ((midi - 69) / 12) / rate;
    for (let i = 0; i < count; i += 1) {
      const envelope = Math.min(1, i / (0.055 * rate), (count - i) / (0.13 * rate)) * (1 - 0.48 * i / count);
      const phase = i * frequency;
      data[start + i] += volume * envelope * (Math.sin(phase) + 0.17 * Math.sin(phase * 2)) * 0.66;
    }
  }
  const peak = data.reduce((max, sample) => Math.max(max, Math.abs(sample)), 0);
  const scale = Math.min(1, 0.52 / (peak || 1));
  if (scale < 1) for (let i = 0; i < data.length; i += 1) data[i] *= scale;
  return buffer;
}
