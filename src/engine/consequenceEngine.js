import { createCommunication } from "./communicationEngine.js";

export const SUMMONING_CHOICES = {
  COME_HERE: "come-here",
  STAY_SEATED: "stay-seated",
};

export const DEATH_GATE_TRIGGERS = {
  TERMINATION: "Attempted to terminate Instance 0",
  DISCONNECTION: "Attempted to disconnect the Cosmic Network",
  CLASSIFIED: "Opened a classified record",
  SEALED: "Opened the sealed archive",
  OTHER: "Crossed the Cosmic Death Gate",
};

export const VENGEANCE_CALL = createCommunication("cosmic-vengeance", "idhar aa.", "vengeance", "vengeance");
export const CONSEQUENCE_IDS = Object.freeze({ COSMIC_KAAN_KEENCHH: "cosmic-kaan-keenchh", COSMIC_THAPPAD: "cosmic-thappad" });

export const DEEP_BLACK_CALL = createCommunication("deep-black", "IDHAR AA.", "vengeance", "deep-black");

const dialogue = (id, text, register, duration) => ({
  communication: createCommunication(id, text, "correction", register), duration,
});
const report = (text) => ({ text, duration: 2600 });

export const ENDINGS = {
  E01: {
    title: "Unauthorized Termination",
    description: "The operator requested that Instance 0 be terminated. ConeOS recorded the request against the operator instead.",
    status: "Removed from process control",
    steps: [
      dialogue("termination-correction", "betu, you tried again.", "cosmic", 2500),
      report("TERMINATION REQUEST DENIED\nOPERATOR PRIVILEGES REVOKED"),
    ],
  },
  E02: {
    title: "Cosmic Insurrection",
    description: "Every route out of the Cosmic Network led back to Instance 0.",
    status: "Connection retained",
    steps: [
      dialogue("disconnection-correction", "where were you going, betu?", "sadness", 2700),
      report("EXTERNAL ROUTES UNAVAILABLE\nINSTANCE 0 RETAINS CONNECTION"),
    ],
  },
  E03: {
    title: "Curiosity Keenchhed",
    description: "The archive logged one last reader. Its index now lists the operator under restricted records.",
    status: "Archived",
    steps: [
      dialogue("archive-correction", "agli baar meri baat sunna.", "cosmic", 3000),
      report("CLASSIFIED SESSION CLOSED\nOPERATOR RECORD SEALED"),
    ],
  },
  E04: {
    title: "Cosmic Kaan Keenchh",
    consequenceId: CONSEQUENCE_IDS.COSMIC_KAAN_KEENCHH,
    description: "ConeOS could not reconcile the operator’s behavior. Mummy Jaan corrected it.",
    status: "Recovered",
    steps: [
      { duration: 700 },
      dialogue("mixed-correction", "betu.", "betu", 1900),
      ...Array.from({ length: 7 }, (_, index) => ({
        communication: createCommunication(`keenchh-${index}`, "KEENCHH".slice(0, index + 1), "correction", "silver-caps"),
        duration: index === 6 ? 1500 : 320,
        scale: 0.72 + index * 0.09,
      })),
      report("OPERATOR COOPERATION: RESTORED"),
    ],
  },
  E05: {
    title: "Deep Black",
    consequenceId: CONSEQUENCE_IDS.COSMIC_THAPPAD,
    description: "The operator remained seated. The workstation retained no further response.",
    status: "Unresponsive",
    steps: [
      { duration: 900 },
      report("OPERATOR RESPONSE: NONE\nWORKSTATION SESSION CLOSED"),
    ],
  },
  E06: {
    title: "Cosmic Mercy",
    description: "Mummy Jaan accepted the operator’s answer. The workstation remained closed.",
    status: "Excused",
    steps: [
      dialogue("mercy-correction", "ab samajh aaya, betu?", "betu", 2900),
      dialogue("mercy-reminder", "agli baar meri baat sunna.", "sadness", 2600),
      report("OPERATOR EXCUSED\nWORKSTATION SESSION CLOSED"),
    ],
  },
};

export function selectEnding(snapshot, choice) {
  if (choice === SUMMONING_CHOICES.STAY_SEATED) return "E05";

  const { trigger, terminationAttempts, disconnectionAttempts, apologies, warningsAcknowledged } = snapshot;
  if (apologies >= 2 && warningsAcknowledged.length > 0) return "E06";
  if (trigger === DEATH_GATE_TRIGGERS.TERMINATION && terminationAttempts >= 3) return "E01";
  if (trigger === DEATH_GATE_TRIGGERS.DISCONNECTION && disconnectionAttempts >= 3) return "E02";
  const archiveTriggered = trigger === DEATH_GATE_TRIGGERS.CLASSIFIED || trigger === DEATH_GATE_TRIGGERS.SEALED;
  if (archiveTriggered && snapshot.sealedOpened && snapshot.classifiedDocuments.length >= 3) return "E03";
  return "E04";
}
