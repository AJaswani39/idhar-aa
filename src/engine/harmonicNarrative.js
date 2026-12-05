import { createCommunication } from "./communicationEngine.js";
import { BEHAVIOR_MESSAGES } from "./behaviorEngine.js";
import { COSMIC_WARNINGS, getCosmicState } from "./cosmicEngine.js";
import { DREAD_EVENTS } from "./dreadEngine.js";

const assessmentComfort = createCommunication("post-isolation-assessment", null, "comfort", null);

export function selectGameplayCue(session, communicationId) {
  if (communicationId) {
    const message = BEHAVIOR_MESSAGES[communicationId];
    const id = message.harmonic;
    return id ? { id, event: communicationId } : null;
  }

  const state = getCosmicState(session.displeasure);
  const warning = COSMIC_WARNINGS[state];
  const warningId = `warning-${state}`;
  const { behavior } = session;
  // Required research and a single required Terminal attempt stay outside the tritone cues.
  const offenses = behavior.terminationAttempts + Math.max(0, behavior.disconnectionAttempts - Number(session.terminal.disconnectAttempted)) +
    Number(session.sealedOpened);
  if (warning?.harmonic && offenses >= 2 && !behavior.warningsAcknowledged.includes(warningId)) {
    return { id: warning.harmonic, event: warningId };
  }

  if (session.triggeredEvents.includes(DREAD_EVENTS.RECOVERY) && session.dread.tasks && session.dread.network &&
      session.displeasure < 80) {
    return { id: assessmentComfort.harmonic, event: assessmentComfort.eventId };
  }
  return null;
}
