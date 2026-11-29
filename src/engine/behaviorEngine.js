import { COSMIC_ACTIONS } from "./cosmicEngine.js";

export const IDLE_DELAY_MS = 90000;
export const MESSAGE_DURATION_MS = 6500;

export const BEHAVIOR_MESSAGES = {
  termination: { text: "betu, why do you keep trying to remove me?", register: "cosmic", warning: true },
  disconnection: { text: "where are you trying to go?", register: "cosmic", warning: true },
  curiosity: { text: "you are very curious today.", register: "betu" },
  apology: { text: "theek hai, betu.", register: "betu" },
  acknowledgement: { text: "good betu.", register: "betu" },
  location: { text: "idhar dekho.", register: "betu", chime: true },
  authorization: { text: "theek hai, betu.", register: "betu", chime: true },
  inactivity: { text: "so gaye, betu?", register: "betu", chime: true },
};

export function createBehaviorState() {
  return {
    terminationAttempts: 0,
    disconnectionAttempts: 0,
    apologies: 0,
    locationQueries: 0,
    warningsAcknowledged: [],
    triggeredEvents: [],
    messages: [],
  };
}

export function queueBehaviorMessage(behavior, id) {
  if (behavior.triggeredEvents.includes(id)) return behavior;
  return {
    ...behavior,
    triggeredEvents: [...behavior.triggeredEvents, id],
    messages: [...behavior.messages, id],
  };
}

export function recordCosmicAction(behavior, change) {
  switch (change) {
    case COSMIC_ACTIONS.TERMINATE_INSTANCE: {
      const next = { ...behavior, terminationAttempts: behavior.terminationAttempts + 1 };
      return next.terminationAttempts === 2 ? queueBehaviorMessage(next, "termination") : next;
    }
    case COSMIC_ACTIONS.DISCONNECT_NETWORK: {
      const next = { ...behavior, disconnectionAttempts: behavior.disconnectionAttempts + 1 };
      return next.disconnectionAttempts === 2 ? queueBehaviorMessage(next, "disconnection") : next;
    }
    case COSMIC_ACTIONS.APOLOGIZE:
      return queueBehaviorMessage({ ...behavior, apologies: behavior.apologies + 1 }, "apology");
    default:
      return behavior;
  }
}

export function acknowledgeWarning(behavior, id) {
  if (behavior.warningsAcknowledged.includes(id)) return behavior;
  return queueBehaviorMessage({
    ...behavior,
    warningsAcknowledged: [...behavior.warningsAcknowledged, id],
  }, "acknowledgement");
}
