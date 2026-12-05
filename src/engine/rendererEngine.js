import { createCommunication, RENDERER_INTEGRITY, verifyCommunication } from "./communicationEngine.js";

export const INCIDENT_REPORT = {
  id: "renderer-incident-069",
  name: "COSMIC_RENDERER_INCIDENT_069.log",
  title: "COSMIC COMMUNICATION INCIDENT 069",
  content: `Subject: Inspector Daapu Pakkish

Intended message:
daapu, idhar aa.

Intended register: BETU LOWERCASE

Rendered register: COSMIC VENGEANCE

Maternal displeasure: NONE

Subject condition: Reduced to streams.

Moochh activity: SUSPENDED

Root cause:
Cosmic Font Renderer failure.

Corrective action:
Implement an independent harmonic communication protocol that preserves semantic integrity when typography becomes unreliable.

Incident status: RESOLVED.`,
};

const { OPERATIONAL, DEGRADED, FAILED } = RENDERER_INTEGRITY;
const failedAs = (renderedRegister) => ({ integrity: FAILED, renderedRegister });

export const FAILED_CALL = createCommunication("renderer-corrupted-call", "idhar aa.", "affection", "betu", failedAs("vengeance"));
export const CORRECTED_CALL = createCommunication("renderer-corrected-call", "bas bula rahi thi, betu.", "affection", "betu", { integrity: DEGRADED });
export const LIVE_WARNING = createCommunication("renderer-live-warning", "betu, bas karo.", "warning", "exasperation", failedAs("betu"));
export const RESTORED_CALL = createCommunication("renderer-restored", "good betu.", "comfort", "betu");

export const DIAGNOSTIC_SAMPLES = [
  { id: "A", answer: "affection", communication: createCommunication("sample-a", "idhar aa.", "affection", "betu", failedAs("vengeance")) },
  { id: "B", answer: "warning", communication: createCommunication("sample-b", "betu, bas karo.", "warning", "exasperation", failedAs("betu")) },
  { id: "C", answer: "instruction", communication: createCommunication("sample-c", "ab bas, betu.", "finalInstruction", "cosmic-caps", failedAs("betu")) },
];

export const DIAGNOSTIC_ANSWERS = {
  affection: "Maternal affection · renderer failure",
  warning: "Genuine warning · renderer failure",
  instruction: "Non-negotiable instruction",
};

export const FAILSAFE_SCENES = {
  anomaly: [
    { duration: 2000, integrity: DEGRADED, lines: [
      "[ ERROR ] Cosmic Font Renderer integrity compromised.",
      "[ OK ] Harmonic fallback channel operational.",
    ] },
    { duration: 3000, integrity: FAILED, communication: FAILED_CALL, playHarmonic: true },
    { duration: 2800, integrity: DEGRADED, communication: CORRECTED_CALL },
  ],
  warning: [{ duration: null, integrity: FAILED, communication: LIVE_WARNING, playHarmonic: true }],
  restoration: [{ duration: 3600, integrity: OPERATIONAL, communication: RESTORED_CALL, playHarmonic: true, lines: [
    "VISUAL CHANNEL: OPERATIONAL",
    "HARMONIC CHANNEL: OPERATIONAL",
    "SEMANTIC INTEGRITY: VERIFIED",
    "COMMUNICATION REDUNDANCY: RESTORED",
  ] }],
};

export function createRendererState() {
  return {
    integrity: OPERATIONAL, investigated: false, reportRead: false, opened: false, active: false,
    verified: false, solved: [], warningAcknowledged: false, restored: false, history: [],
  };
}

export function recordCommunication(renderer, communication) {
  if (!communication || renderer.history.some(({ eventId }) => eventId === communication.eventId)) return renderer;
  return { ...renderer, history: [...renderer.history, communication] };
}

export function applyRendererFrame(renderer, frame) {
  return recordCommunication({ ...renderer, integrity: frame.integrity }, frame.communication);
}

export function canRestoreRenderer(renderer) {
  return renderer.active && renderer.verified && renderer.reportRead &&
    renderer.solved.length === DIAGNOSTIC_SAMPLES.length && renderer.warningAcknowledged && !renderer.restored;
}

export function reduceRenderer(renderer, action) {
  switch (action.type) {
    case "open-diagnostics":
      return renderer.investigated && !renderer.active ? { ...renderer, opened: true, active: true } : renderer;
    case "close-diagnostics":
      return renderer.active ? { ...renderer, active: false } : renderer;
    case "verify-harmonic-channel":
      return renderer.active && !renderer.verified && renderer.history.length > 0 &&
        renderer.history.every((message) => verifyCommunication(message).semantic === "VERIFIED")
        ? { ...renderer, verified: true } : renderer;
    case "diagnostic-answer": {
      const sample = DIAGNOSTIC_SAMPLES.find(({ id }) => id === action.id);
      if (!renderer.active || !renderer.verified || !sample || renderer.solved.includes(sample.id) ||
          action.answer !== sample.answer) return renderer;
      return recordCommunication({ ...renderer, solved: [...renderer.solved, sample.id] }, sample.communication);
    }
    default:
      return renderer;
  }
}
