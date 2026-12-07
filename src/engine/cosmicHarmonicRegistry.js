export const COSMIC_SOURCE = "mummyjaan.exe";

export const AUDIO_CONTEXT = Object.freeze({
  GAMEPLAY: "gameplay",
  RENDERER: "renderer",
  FAILSAFE: "failsafe",
  DIAGNOSTICS: "diagnostics",
  MANIFESTATION: "manifestation",
  HORROR: "horror",
  PRESENCE: "presence",
  CINEMATIC: "cinematic",
  PRELUDE: "deep-black-prelude",
  SILENT: "silent",
});

export const ARTICULATIONS = Object.freeze({
  gentle: { attack: 0.12, release: 0.95 },
  sustained: { attack: 0.28, release: 1.3 },
  marcato: { attack: 0.045, release: 0.58 },
  bell: { attack: 0.035, release: 2.65 },
});

const pitchClasses = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

function toMidi(note) {
  const [, letter, accidental, octave] = /^([A-G])([b#]?)(-?\d+)$/.exec(note);
  return (Number(octave) + 1) * 12 + pitchClasses[letter] +
    (accidental === "#" ? 1 : accidental === "b" ? -1 : 0);
}

function define(id, name, meaning, groups, options = {}) {
  const articulation = options.articulation ?? "gentle";
  const voicings = groups.map((group) => group.split(" "));
  const pitches = voicings.flat();
  return {
    id, name, meaning, voicings,
    pitchClasses: [...new Set(pitches.map((note) => note.replace(/-?\d+$/, "")))],
    midiGroups: voicings.map((group) => group.map(toMidi)),
    articulation,
    dynamics: "soft",
    peak: 0.054,
    duration: 1.55,
    spacing: 0.32,
    playback: groups.length === 1 ? "simultaneous" : "sequential",
    contexts: [],
    priority: 1,
    cooldown: 4500,
    repetition: "once-per-run",
    designation: "canonical",
    source: COSMIC_SOURCE,
    fontRegister: "betu",
    authority: "communication",
    ...ARTICULATIONS[articulation],
    ...options,
  };
}

const play = [AUDIO_CONTEXT.GAMEPLAY];
const warning = { contexts: play, priority: 3, fontRegister: "cosmic" };
const severe = { ...warning, priority: 4, fontRegister: "cosmic-caps" };
const tritone = { authority: "cosmic-tritone", priority: 4, fontRegister: "exasperation" };
const connectionFrequencies = [523.25, 659.25, 783.99];
const legacyChime = {
  playback: "arpeggiated", articulation: "gentle", attack: 0.03, release: 1.17,
  timing: "legacy", referenceFrequencies: connectionFrequencies, spacing: 0.18, duration: 1.3, peak: 0.08, cooldown: 0,
  repetition: "per-event",
};

const entries = [
  define("NORMAL_CONNECTION", "C major", "Connection and recognition", ["C5", "E5", "G5"],
    { ...legacyChime, contexts: [...play, AUDIO_CONTEXT.CINEMATIC, AUDIO_CONTEXT.HORROR, AUDIO_CONTEXT.PRESENCE] }),
  define("MAJOR_NINTH", "Cmaj9", "Deep maternal affection", ["C3 G3 E4 B4 D5"], { contexts: [...play, AUDIO_CONTEXT.FAILSAFE, AUDIO_CONTEXT.HORROR, AUDIO_CONTEXT.PRESENCE], repetition: "per-event" }),
  define("MAJOR_THIRTEENTH", "Cmaj13", "Complete maternal contentment", ["C3 G3 B3 E4 D5 A5"], { articulation: "sustained", duration: 1.9 }),
  define("SIX_NINE", "C6/9", "Warmth, comfort and home", ["C3 G3 E4 A4 D5"], { contexts: [...play, AUDIO_CONTEXT.FAILSAFE, AUDIO_CONTEXT.PRESENCE] }),
  define("MINOR_NINTH", "Cm9", "Empathy", ["C3 G3 Eb4 Bb4 D5"], { contexts: play }),
  define("MINOR_ELEVENTH", "Cm11", "Understanding", ["C3 G3 Eb4 Bb4 D5 F5"], { contexts: play }),
  define("MINOR_MAJOR_NINTH", "Cm(maj9)", "Affection mixed with suspicion", ["C3 G3 Eb4 B4 D5"], { contexts: play }),
  define("MAJOR_SHARP_ELEVEN", "Cmaj7#11", "Cosmic wonder", ["C3 G3 E4 B4 F#5"]),
  define("SANCTUARY", "Stacked perfect fourths", "Cosmic sanctuary and protection", ["C3 F3 Bb3 Eb4 Ab4"], { articulation: "sustained", duration: 1.9 }),
  define("MINOR_NINE_FLAT_FIVE", "Cm9b5", "Concern", ["C3 Gb3 Eb4 Bb4 D5"]),
  define("MINOR_MAJOR_SEVEN_FLAT_FIVE", "Cm(maj7)b5", "Ominous realization", ["C3 Gb3 Eb4 B4"]),
  define("AUGMENTED", "Caug", "Disbelief", ["C3 E4 G#4"]),
  define("MAJOR_SEVEN_SHARP_FIVE", "Cmaj7#5", "Heightened disbelief", ["C3 E4 G#4 B4"]),
  define("MAJOR_SEVEN_FLAT_FIVE", "Cmaj7b5", "Uneasy affection", ["C3 Gb3 E4 B4"]),
  define("DOMINANT_SEVEN", "C7", "Enough, betu", ["C3 G3 E4 Bb4"]),
  define("DOMINANT_SUS_FOUR", "C7sus4", "Patience running thin", ["C3 G3 F4 Bb4"], warning),
  define("DOMINANT_FLAT_NINE", "C7b9", "Do not do that again", ["C3 G3 E4 Bb4 Db5"]),
  define("DOMINANT_SHARP_NINE", "C7#9", "Intensified exasperation", ["C3 G3 E4 Bb4 D#5"]),
  define("DOMINANT_SHARP_ELEVEN", "C7#11", "Suspicion", ["C3 G3 E4 Bb4 F#5"]),
  define("DOMINANT_SHARP_FIVE", "C7#5", "Frustration", ["C3 E4 G#4 Bb4"], { ...warning, contexts: [...play, AUDIO_CONTEXT.HORROR] }),
  define("DOMINANT_FLAT_FIVE", "C7b5", "Confrontation", ["C3 Gb3 E4 Bb4"]),
  define("THIRTEEN_FLAT_NINE", "C13b9", "Affection with firm correction", ["C3 G3 E4 Bb4 Db5 A5"], { contexts: play }),
  define("MINOR_OVER_D", "C minor over D major", "Disappointed but understanding", ["D3 F#3 A3 C4 Eb4 G4"]),
  define("MAJOR_OVER_DB", "C major over D-flat major", "Severe disapproval", ["Db3 F3 Ab3 C4 E4 G4"]),
  define("MYSTIC", "Mystic chord", "Cosmic omniscience. Mummy already knows", ["C3 F#3 Bb3 E4 A4 D5"],
    { contexts: [...play, AUDIO_CONTEXT.PRESENCE], peak: 0.043, fontRegister: "cosmic" }),
  define("TRITONE_QUIET", "Single Cosmic Tritone · sustained", "You are in trouble", ["C3 F#3"],
    { ...tritone, articulation: "sustained", duration: 1.8, peak: 0.04, contexts: [...play, AUDIO_CONTEXT.FAILSAFE], priority: 3 }),
  define("TRITONE_MARCATO", "Single Cosmic Tritone · marcato", "You are in trouble", ["C3 F#3"],
    { ...tritone, articulation: "marcato", dynamics: "firm", peak: 0.075, duration: 1.05, contexts: [...play, AUDIO_CONTEXT.HORROR] }),
  define("DOUBLE_TRITONE", "Double Cosmic Tritone", "Extreme Cosmic Vengeance", ["C3 Db3 F#3 G3"],
    { ...tritone, articulation: "marcato", dynamics: "firm", peak: 0.075, fontRegister: "vengeance" }),
  define("DOUBLE_TRITONE_OCTAVES", "Octave-doubled Cosmic Tritone", "Extreme Cosmic Vengeance", ["C3 F#3 C4 F#4"],
    { ...tritone, articulation: "marcato", dynamics: "firm", peak: 0.075, fontRegister: "vengeance" }),
  define("TRIPLE_TRITONE", "Triple Cosmic Tritone", "Critical Cosmic Vengeance", ["C3 Db3 D3 F#3 G3 Ab3"],
    { ...tritone, articulation: "marcato", dynamics: "firm", peak: 0.078, fontRegister: "vengeance" }),
  define("ASCENDING_TRITONES", "Ascending chromatic Cosmic Tritones", "Escalating cosmic wrath", ["C3 F#3", "C#3 G3", "D3 Ab3", "Eb3 A3"],
    { ...tritone, ...severe, articulation: "marcato", dynamics: "escalating", duration: 0.48, release: 0.35, spacing: 0.48, peak: 0.072, crescendo: true }),
  define("PETRUSHKA", "Cosmic Petrushka chord", "MUMMY IS NOT ASKING AGAIN.", ["C3 E3 G3 F#4 A#4 C#5"],
    { ...severe, authority: "final-instruction", contexts: [...play, AUDIO_CONTEXT.HORROR], articulation: "marcato", dynamics: "firm", peak: 0.076 }),
  define("VOID_DIMINISHED", "Fully diminished seventh", "The Deep Black threshold", ["C3 Eb3 Gb3 A3"],
    { contexts: [AUDIO_CONTEXT.PRELUDE], peak: 0.044, duration: 1.2, release: 0.85, priority: 5, fontRegister: "deep-black" }),
  define("VOID_BELL", "Cosmic Void Bell", "One toll before Deep Black", ["C1"],
    { contexts: [AUDIO_CONTEXT.PRELUDE], articulation: "bell", peak: 0.058, duration: 3.05,
      partials: [[1, 0.34], [2, 0.26], [3, 0.24], [4, 0.16]], priority: 5, fontRegister: "deep-black" }),
  define("VOID_PRELUDE", "Cosmic Void Bell sequence", "Diminished threshold, one toll, then silence", ["C3 Eb3 Gb3 A3", "C1"],
    { contexts: [AUDIO_CONTEXT.PRELUDE], sequence: ["VOID_DIMINISHED", "VOID_BELL"], duration: 4.25, priority: 5, fontRegister: "deep-black" }),
  define("INCOMPLETE_CONNECTION", "Incomplete connection", "A connection chime cut short", ["C5", "E5"],
    { ...legacyChime, referenceFrequencies: connectionFrequencies.slice(0, 2), peak: 0.05, contexts: [...play, AUDIO_CONTEXT.PRESENCE], designation: "experimental", source: "ConeOS" }),
  define("ANOMALOUS_CONNECTION", "Anomalous connection", "A renderer anomaly", ["C5", "E5", "Gb5"],
    { ...legacyChime, referenceFrequencies: [523.25, 659.25, 739.99], peak: 0.035, contexts: [AUDIO_CONTEXT.RENDERER], designation: "experimental", source: "ConeOS" }),
  define("SUSPICIOUS_ACTIVITY", "Minor second", "Suspicious activity", ["B3 C4"],
    { timing: "legacy", referenceFrequencies: [246.94, 261.63], peak: 0.012, attack: 0.35, duration: 2.5, contexts: play, designation: "experimental", source: "ConeOS" }),
  define("MANIFESTATION", "C major · manifestation", "Recognition at reconnection", ["C5", "E5", "G5"],
    { ...legacyChime, contexts: [AUDIO_CONTEXT.MANIFESTATION] }),
];

export const COSMIC_HARMONICS = Object.freeze(Object.fromEntries(entries.map((entry) => [entry.id, entry])));
