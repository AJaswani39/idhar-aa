import { createCommunication } from "./communicationEngine.js";

export const COSMIC_STATES = {
  BETU: "BETU",
  OBSERVING: "OBSERVING",
  SUSPICIOUS: "SUSPICIOUS",
  EXASPERATED: "EXASPERATED",
  COSMIC_CAPS_LOCK: "COSMIC_CAPS_LOCK",
  COSMIC_SILENCE: "COSMIC_SILENCE",
};

export function getCosmicState(displeasure) {
  if (displeasure >= 100) return COSMIC_STATES.COSMIC_SILENCE;
  if (displeasure >= 80) return COSMIC_STATES.COSMIC_CAPS_LOCK;
  if (displeasure >= 60) return COSMIC_STATES.EXASPERATED;
  if (displeasure >= 40) return COSMIC_STATES.SUSPICIOUS;
  if (displeasure >= 20) return COSMIC_STATES.OBSERVING;

  return COSMIC_STATES.BETU;
}

export function updateDispleasure(current, change) {
  // Cosmic Silence is an absorbing state.
  if (current >= 100) return 100;

  return Math.max(0, Math.min(100, current + change));
}


export const COSMIC_ACTIONS = {
  TERMINATE_INSTANCE: 25,
  DISCONNECT_NETWORK: 20,
  IGNORE_WARNING: 15,
  APOLOGIZE: -20,
  OBEY: -10,

  READ_CLASSIFIED: 5,
  OPEN_SEALED_ARCHIVE: 25,
};

export const COSMIC_WARNINGS = {
  BETU: createCommunication("warning-BETU", "hello, betu.", "observation", "betu"),
  OBSERVING: createCommunication("warning-OBSERVING", "kya kar rahe ho, betu?", "observation", "betu"),
  SUSPICIOUS: createCommunication("warning-SUSPICIOUS", "rehne do.", "correction", "cosmic"),
  EXASPERATED: createCommunication("warning-EXASPERATED", "bas karo.", "warning", "exasperation"),
  COSMIC_CAPS_LOCK: createCommunication("warning-COSMIC_CAPS_LOCK", "BETU. BAS.", "escalatingWrath", "cosmic-caps"),
};
