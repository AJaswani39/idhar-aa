import { createCommunication } from "./communicationEngine.js";
import { COSMIC_ACTIONS } from "./cosmicEngine.js";

export const IDLE_DELAY_MS = 90000;
export const MESSAGE_DURATION_MS = 6500;

const messages = [
  ["termination", "betu, why do you keep trying to remove me?", "concern", "cosmic", { warning: true }],
  ["disconnection", "where are you trying to go?", "impatience", "cosmic", { warning: true }],
  ["curiosity", "you are very curious today.", "observation", "betu"],
  ["apology", "theek hai, betu.", "affection", "betu"],
  ["apology-doubt", "do you mean it, betu?", "suspicion", "betu"],
  ["relapse", "abhi toh sorry bola tha.", "frustration", "cosmic", { warning: true }],
  ["anticipate-termination", "mat karna, betu.", "awareness", "betu", { priority: 2 }],
  ["anticipate-sealed", "rehne do.", "observation", "cosmic", { priority: 2 }],
  ["anticipate-disconnect", "phir se?", "observation", "betu", { priority: 2 }],
  ["anticipate-apology", "mujhe pata hai, betu.", "observation", "betu", { priority: 2 }],
  ["final-report", "you found it, betu.", "discovery", "betu"],
  ["acknowledgement", "good betu.", "affection", "betu"],
  ["sealed-directive", "MUMMY IS NOT ASKING AGAIN.", "finalInstruction", "cosmic-caps", { warning: true, priority: 4 }],
  ["location", "idhar dekho.", "recognition", "betu"],
  ["authorization", "theek hai, betu.", "recognition", "betu", { priority: 5 }],
  ["inactivity", "so gaye, betu?", "recognition", "betu", { priority: 1 }],
];

export const BEHAVIOR_MESSAGES = Object.fromEntries(messages.map(([id, content, intention, register, details]) =>
  [id, { ...createCommunication(id, content, intention, register), ...details }]
));

export function createBehaviorState() {
  return {
    terminationAttempts: 0,
    disconnectionAttempts: 0,
    apologies: 0,
    apologyStreak: 0,
    offensesAfterApology: 0,
    cooperation: [],
    cooperationSinceOffense: 0,
    nextAnticipationAt: 0,
    locationQueries: 0,
    warningsAcknowledged: [],
    triggeredEvents: [],
    messages: [],
  };
}

export function queueBehaviorMessage(behavior, id) {
  if (behavior.triggeredEvents.includes(id)) return behavior;
  const priority = BEHAVIOR_MESSAGES[id].priority ?? 3;
  const messages = behavior.messages.filter((message) => (BEHAVIOR_MESSAGES[message].priority ?? 3) >= priority);
  return {
    ...behavior,
    triggeredEvents: [...behavior.triggeredEvents, id],
    messages: [...messages, id],
  };
}

export function recordCosmicAction(behavior, change) {
  if (change > 0) {
    behavior = { ...behavior, cooperationSinceOffense: 0 };
    if (behavior.apologies > 0) {
      behavior = queueBehaviorMessage({
        ...behavior,
        offensesAfterApology: behavior.offensesAfterApology + 1,
      }, "relapse");
    }
  }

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
      return queueBehaviorMessage({
        ...behavior,
        apologies: behavior.apologies + 1,
        apologyStreak: behavior.apologyStreak + 1,
      }, behavior.apologyStreak === 0 ? "apology" : "apology-doubt");
    default:
      return behavior;
  }
}

export function acknowledgeWarning(behavior, id) {
  if (behavior.warningsAcknowledged.includes(id)) return behavior;
  return recordCooperation({
    ...behavior,
    warningsAcknowledged: [...behavior.warningsAcknowledged, id],
  }, `acknowledge:${id}`);
}

export function getApologyChange(behavior) {
  return -([20, 10, 5][behavior.apologyStreak] ?? 0);
}

export function recordCooperation(behavior, id) {
  if (behavior.cooperation.includes(id)) return behavior;
  const cooperation = [...behavior.cooperation, id];
  if (behavior.apologyStreak === 0) return { ...behavior, cooperation };

  const cooperationSinceOffense = behavior.cooperationSinceOffense + 1;
  if (cooperationSinceOffense < 2) return { ...behavior, cooperation, cooperationSinceOffense };
  return queueBehaviorMessage({
    ...behavior,
    cooperation,
    cooperationSinceOffense: 0,
    apologyStreak: 0,
  }, "acknowledgement");
}

export function anticipate(behavior, id, now) {
  if (!id.startsWith("anticipate-") || !BEHAVIOR_MESSAGES[id] ||
      !Number.isFinite(now) || now < behavior.nextAnticipationAt ||
      behavior.messages.length || (id === "anticipate-apology" && behavior.offensesAfterApology < 2)) return behavior;

  const next = queueBehaviorMessage(behavior, id);
  return next === behavior ? behavior : { ...next, nextAnticipationAt: now + 25000 };
}
