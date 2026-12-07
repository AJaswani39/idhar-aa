const STORAGE_KEY = "idhar-aa.orientation";

const defaults = { outcome: null, viewed: [], hints: true };

export function readOrientation(storage) {
  try {
    const stored = JSON.parse((storage ?? globalThis.localStorage).getItem(STORAGE_KEY));
    return {
      outcome: ["completed", "skipped"].includes(stored?.outcome) ? stored.outcome : null,
      viewed: Array.isArray(stored?.viewed) ? stored.viewed.filter((id) => Object.hasOwn(CONTEXT_HINTS, id)) : [],
      hints: stored?.hints !== false,
    };
  } catch {
    return { ...defaults };
  }
}

export function saveOrientation(preferences, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(STORAGE_KEY, JSON.stringify(preferences));
  } catch {
    // The current browser session still works when storage is unavailable.
  }
}

export const CONTEXT_HINTS = {
  terminal: ["Terminal", "Type a command and press Enter. Use help to list available commands. The Up and Down arrows browse command history."],
  archives: ["Classified Archives", "Read access notices carefully. Restricted records can carry consequences."],
  diagnostics: ["Communication Diagnostics", "Compare the visible register with the harmonic description and the communication's stated intent. Use the text descriptions if audio is muted."],
  isolation: ["Null Zone", "Use the section tabs to inspect the isolated workstation. Mission Control lists your current objectives."],
};

export const ORIENTATION_OBJECTIVES = [
  ["mission", "Open Mission Control.", ["mission"]],
  ["navigation", "Navigate the ConeOS desktop.", ["move", "close", "reopen"]],
  ["document", "Recover a sample research document.", ["document"]],
  ["mail", "Read training correspondence.", ["mail"]],
  ["process", "Terminate the designated training process.", ["process"]],
  ["communication", "Acknowledge a cosmic communication.", ["communication"]],
  ["reconcile", "Complete a supervised reconciliation exercise.", ["reconcile"]],
  ["music", "Test ConeTunes.", ["select-track", "play", "pause", "volume", "repeat", "mute", "greeting"]],
  ["finish", "Complete orientation.", ["finish"]],
];

export function createTutorialState() {
  return { app: null, closedApp: null, events: [], outcome: null };
}

export function getTutorialObjectives(state) {
  return ORIENTATION_OBJECTIVES.map(([id, label, events]) => ({
    id, label, done: events.every((event) => state.events.includes(event)),
  }));
}

export function canFinishTutorial(state) {
  return getTutorialObjectives(state).slice(0, -1).every(({ done }) => done);
}

export function reduceTutorial(state, action) {
  if (state.outcome) return state;
  function record(event, next = state) {
    if (!event || next.events.includes(event)) return next;
    return { ...next, events: [...next.events, event] };
  }

  switch (action.type) {
    case "open": {
      const next = { ...state, app: action.app, closedApp: null };
      const opened = record(action.app === "mission" ? "mission" : null, next);
      return record(action.app === state.closedApp ? "reopen" : null, opened);
    }
    case "close":
      return state.app ? record("close", { ...state, closedApp: state.app, app: null }) : state;
    case "event":
      return record(action.event);
    case "warning":
      return state.events.includes("communication") ? record("warning") : state;
    case "acknowledge-warning":
      return state.events.includes("warning") ? record("acknowledge-warning") : state;
    case "stop-behavior":
      return state.events.includes("acknowledge-warning") ? record("stop-behavior") : state;
    case "apologize":
      return state.events.includes("stop-behavior") ? record("reconcile") : state;
    case "complete":
      return canFinishTutorial(state) ? record("finish", { ...state, outcome: "completed" }) : state;
    default:
      return state;
  }
}
