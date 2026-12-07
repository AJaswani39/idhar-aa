import { tritonefinity, TRITONE_TEMPOS } from "./soundtrackRegistry.js";

const PROFILES = { ATMOSPHERIC: 0, STANDARD: 1, COSMIC: 2, VENGEANCE: 3 };

export function corruptionProfile(settings) {
  return Math.min(settings.disableJumpscares ? 1 : 3, PROFILES[settings.intensity] ?? 1);
}

export function chooseEntrance(profile, { recentOffenses = 0, roll = 0 } = {}, previous) {
  const choices = [["A"], ["A", "B"], ["A", "B", "C"], ["A", "B", "C", "D"]][profile];
  const alternatives = choices.length > 1 ? choices.filter((id) => id !== previous) : choices;
  return alternatives[(Math.floor(roll * alternatives.length) + recentOffenses) % alternatives.length];
}

export function entranceLength(entrance, profile) {
  return entrance === "A" ? 0 : profile === 3 && entrance !== "D" ? 2 : 1;
}

const RHYTHM = new Set(["bass", "sub", "kick", "snare", "hat", "fill"]);
const KIT = new Set(["kick", "snare", "hat", "fill"]);

export function createCorruptionScore(bpm, profile, entrance = "A") {
  const core = tritonefinity(undefined, bpm, { dangerLoop: true });
  if (profile === 0 && entrance === "A") return core;
  const stage = TRITONE_TEMPOS.indexOf(bpm);
  const barLength = core.loopStart;
  const eighth = barLength / 12;
  const introBars = entranceLength(entrance, profile);
  const shift = Math.max(0, introBars - 1) * barLength;
  const loopStart = core.loopStart + shift;
  const notes = core.notes.flatMap(([time, duration, midi, volume, voice]) => {
    if (introBars && time < core.loopStart) return [];
    const bar = Math.floor((time + 1e-8) / barLength) - 1;
    const pulse = Math.round(time / eighth) % 12;
    const disrupted = stage >= 3 && profile >= 2 && bar === 7 && pulse === 0 && KIT.has(voice);
    const interrupted = stage === 4 && profile === 3 && bar === 10 && pulse >= 9 && KIT.has(voice);
    if (disrupted || interrupted) return [];
    const softenedDownbeat = stage >= 3 && profile === 1 && bar === 7 && pulse === 0 && KIT.has(voice);
    const accent = softenedDownbeat ? 0.7 : stage >= 1 && RHYTHM.has(voice) ? 1 + 0.06 * profile : 1;
    return [[time + shift, duration, midi, volume * accent, voice]];
  });

  for (let bar = -1; bar < 12; bar += 1) {
    const time = loopStart + bar * barLength;
    if (introBars && bar < 0) continue;
    notes.push([time, barLength, 29, 0.008 + profile * 0.003, "sub"]);
    if (stage >= 1 && bar % 4 === 2) notes.push([time + eighth * 10, 0.10, 0, 0.024 * profile, "fill"]);
    if (stage >= 2) {
      for (const pulse of [0, 3, 6, 9]) {
        const start = time + pulse * eighth;
        const detune = Math.sin(bar * 3 + pulse) * profile / 3 * (stage === 4 ? 0.24 : 0.09);
        const root = 36 + pulse - (profile === 3 && bar % 3 === 0 ? 12 : 0);
        for (const interval of [0, 6]) notes.push([start, eighth * 1.15, root + interval + detune, 0.008 * profile, "organ"]);
      }
      if (bar % 4 === 1) notes.push([time + 7 * eighth, 3 * eighth, 46.13, 0.009 * profile, "shadow"]);
    }
    if (stage >= 3 && (profile >= 2 || bar % 3 === 1)) {
      const descending = profile >= 2 ? [2, 5, 8, 11] : [5, 11];
      for (const pulse of descending) {
        for (const interval of [0, 6]) {
          notes.push([time + pulse * eighth, eighth * 0.8, 59 - pulse + interval, 0.006 * profile, "organ"]);
        }
      }
      notes.push([time, barLength, 24, (stage === 4 ? 0.012 : 0.008) * profile, "shepard"]);
      if (bar % 3 === 1) notes.push([time + 4 * eighth, 0.08, 0, 0.018 * profile, "hat"]);
    }
  }

  if (introBars) {
    const firstBar = core.notes.filter(([time]) => time >= core.loopStart && time < core.loopStart * 2);
    for (let bar = 0; bar < introBars; bar += 1) {
      for (const [time, duration, midi, volume, voice] of firstBar) {
        const at = time - core.loopStart;
        const pulse = Math.round(at / eighth);
        const opening = entrance === "B" ? voice === "organ" :
          entrance === "C" ? ["bass", "sub", "organ"].includes(voice) : voice === "organ" && pulse < 4;
        const joins = entrance !== "D" && pulse >= (bar > 0 ? 3 : 6) && (RHYTHM.has(voice) || bar > 0);
        if (opening || joins) {
          const gain = entrance === "D" ? 0.72 : (0.36 + (bar * 12 + pulse) / (introBars * 22));
          notes.push([bar * barLength + at, duration, midi, volume * gain, voice]);
        }
      }
    }
  }
  return { ...core, notes, duration: core.duration + shift, loopStart };
}

export const REPRISE_SCORE = {
  duration: 2.15,
  notes: [0, 1, 2].flatMap((pulse) => [0, 6].map((interval) =>
    [pulse * 0.37, 0.58, 36 + pulse + interval, 0.020 - pulse * 0.004, "shadow"])),
};
