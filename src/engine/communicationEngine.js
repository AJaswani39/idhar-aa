export const RENDERER_INTEGRITY = Object.freeze({
  OPERATIONAL: "OPERATIONAL",
  DEGRADED: "DEGRADED",
  FAILED: "FAILED",
});

// Maternal intent is established by the narrative. This table has no typography inputs.
export const INTENTION_HARMONICS = Object.freeze({
  affection: "MAJOR_NINTH",
  comfort: "SIX_NINE",
  empathy: "MINOR_NINTH",
  understanding: "MINOR_ELEVENTH",
  firmCorrection: "THIRTEEN_FLAT_NINE",
  suspicion: "MINOR_MAJOR_NINTH",
  frustration: "DOMINANT_SHARP_FIVE",
  impatience: "DOMINANT_SUS_FOUR",
  awareness: "MYSTIC",
  concern: "SUSPICIOUS_ACTIVITY",
  discovery: "INCOMPLETE_CONNECTION",
  recognition: "NORMAL_CONNECTION",
  manifestation: "MANIFESTATION",
  warning: "TRITONE_QUIET",
  escalatingWrath: "ASCENDING_TRITONES",
  finalInstruction: "PETRUSHKA",
  observation: null,
  correction: null,
  summons: null,
  vengeance: null,
});

export function createCommunication(eventId, content, intention, intendedRegister, {
  renderedRegister = intendedRegister,
  integrity = RENDERER_INTEGRITY.OPERATIONAL,
} = {}) {
  return Object.freeze({
    eventId, content, intention, intendedRegister, renderedRegister, integrity,
    harmonic: INTENTION_HARMONICS[intention],
  });
}

export function verifyCommunication(communication) {
  return {
    visual: communication.renderedRegister === communication.intendedRegister ? "VERIFIED" : "FAILED",
    semantic: Object.hasOwn(INTENTION_HARMONICS, communication.intention) &&
      communication.harmonic === INTENTION_HARMONICS[communication.intention] ? "VERIFIED" : "FAILED",
  };
}

const REGISTER_LABELS = {
  betu: "Betu lowercase",
  cosmic: "Cosmic",
  exasperation: "Exasperation",
  "cosmic-caps": "Cosmic Caps Lock",
  vengeance: "Cosmic Vengeance",
};

export function describeRegister(register) {
  return REGISTER_LABELS[register] ?? register;
}
