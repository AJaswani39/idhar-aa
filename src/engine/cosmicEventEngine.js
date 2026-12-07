import { createChapterVState } from "./chapterVEngine.js";
import { createRendererState, INCIDENT_REPORT, reduceRenderer } from "./rendererEngine.js";
import { createDreadState, DREAD_EVENTS, FINAL_REPORT, inspectDread } from "./dreadEngine.js";
import { createNullZoneState } from "./nullZoneEngine.js";
import {
  AUTHORIZATION_STEPS,
  NULL_ZONE_ARCHIVE_ID,
  NULL_ZONE_MAIL_ID,
  recoverFragment,
  validateAuthorization,
} from "./authorizationEngine.js";
import { CLASSIFIED_DOCUMENTS, SEALED_DOCUMENT } from "./archiveEngine.js";
import {
  COSMIC_ACTIONS,
  COSMIC_STATES,
  getCosmicState,
  updateDispleasure,
} from "./cosmicEngine.js";
import {
  acknowledgeWarning,
  anticipate,
  getApologyChange,
  recordCooperation,
  BEHAVIOR_MESSAGES,
  createBehaviorState,
  queueBehaviorMessage,
  recordCosmicAction,
} from "./behaviorEngine.js";
import {
  canRestoreWorkstation,
  createStoryState,
  recoverDocument,
} from "./storyEngine.js";
import {
  createTerminalState,
  getTerminalResponse,
  parseTerminalCommand,
  RECONNECT_DELAY_MS,
} from "./terminalEngine.js";

export const COSMIC_EVENTS = {
  FIRST_INTERVENTION: "first-intervention",
  CHAPTER_THREE_UNLOCKED: "chapter-three-unlocked",
  NULL_ZONE_DISCOVERED: "null-zone-discovered",
  NULL_ZONE_AUTHORIZED: "null-zone-authorized",
  NULL_ZONE_COMPLETED: "null-zone-completed",
};

export const INTERVENTION_DELAY_MS = 8000;

export function createCosmicSession() {
  return {
    displeasure: 0,
    dread: createDreadState(),
    renderer: createRendererState(),
    story: createStoryState(),
    chapterV: createChapterVState(),
    nullZone: createNullZoneState(),
    classifiedOpened: [],
    archiveAccessed: false,
    fragments: [],
    authorizationSequence: null,
    sealedOpened: false,
    sealedCorrupted: false,
    triggeredEvents: [],
    interventionDeadline: null,
    selectedArchiveId: null,
    behavior: createBehaviorState(),
    terminal: createTerminalState(),
    chimeCount: 0,
  };
}

export function reduceCosmicSession(state, action) {
  if (getCosmicState(state.displeasure) === COSMIC_STATES.COSMIC_SILENCE) return state;

  const next = applySessionAction(state, action);
  if (getCosmicState(next.displeasure) !== COSMIC_STATES.COSMIC_SILENCE) return next;

  return {
    ...next,
    interventionDeadline: null,
    authorizationSequence: null,
    terminal: { ...next.terminal, reconnectDeadline: null },
    behavior: { ...next.behavior, messages: [] },
  };
}

function applySessionAction(state, action) {
  switch (action.type) {
    case "open-diagnostics":
    case "close-diagnostics":
    case "verify-harmonic-channel":
    case "diagnostic-answer": {
      const renderer = reduceRenderer(state.renderer, action);
      return renderer === state.renderer ? state : { ...state, renderer };
    }
    case "displeasure": {
      const change = action.change === COSMIC_ACTIONS.APOLOGIZE ? getApologyChange(state.behavior) : action.change;
      const displeasure = updateDispleasure(state.displeasure, change);
      return {
        ...state,
        displeasure,
        behavior: recordCosmicAction(state.behavior, action.change),
      };
    }
    case "recover-document": {
      const story = recoverDocument(state.story, action.id);
      if (story.recoveredDocuments.length === state.story.recoveredDocuments.length) return state;
      return { ...state, story, behavior: recordCooperation(state.behavior, `research:${action.id}`) };
    }
    case "anticipate": {
      if (state.interventionDeadline !== null || state.authorizationSequence !== null ||
          state.terminal.reconnectDeadline !== null) return state;
      const behavior = anticipate(state.behavior, action.id, action.now);
      return behavior === state.behavior ? state : { ...state, behavior };
    }
    case "inspect-classification":
      return cooperate(state, inspectDread(state, "network"), "recovery:network");
    case "inspect-post-isolation-tasks":
      return cooperate(state, inspectDread(state, "tasks"), "recovery:tasks");
    case "investigate-network":
      if (state.story.networkInvestigated) return state;
      return {
        ...state, story: { ...state.story, networkInvestigated: true },
        behavior: recordCooperation(state.behavior, "investigate-network"),
      };
    case "restore-workstation":
      if (!canRestoreWorkstation(state.story)) return state;
      return {
        ...state,
        story: { ...state.story, restorationAttempted: true, chapter: 2 },
        behavior: recordCooperation(state.behavior, "restore-workstation"),
      };
    case "access-archive":
      return state.story.chapter >= 2 ? { ...state, archiveAccessed: true } : state;
    case "resume-archive":
      return state.selectedArchiveId === NULL_ZONE_ARCHIVE_ID ? collectFragment(state, 0) : state;
    case "read-mail":
      if (action.id === NULL_ZONE_MAIL_ID) return collectFragment(state, 1);
      if (action.id === DREAD_EVENTS.RECOVERY) return cooperate(state, inspectDread(state, "recoveryRead"), "recovery:mail");
      if (action.id === DREAD_EVENTS.DINNER && state.triggeredEvents.includes(DREAD_EVENTS.DINNER)) {
        return inspectDread(state, "dinnerRead");
      }
      return state;
    case "authorization-step":
      return advanceAuthorization(state, action.deadline);
    case "open-archive":
      return openArchive(state, action);
    case "close-archive":
      return { ...state, selectedArchiveId: null };
    case "intervention-due":
      if (state.interventionDeadline === null || action.deadline !== state.interventionDeadline) {
        return state;
      }
      return {
        ...state,
        interventionDeadline: null,
        sealedCorrupted: true,
        behavior: queueBehaviorMessage(state.behavior, "sealed-directive"),
        selectedArchiveId: state.selectedArchiveId === SEALED_DOCUMENT.id
          ? null
          : state.selectedArchiveId,
        triggeredEvents: [...state.triggeredEvents, COSMIC_EVENTS.FIRST_INTERVENTION],
        chimeCount: state.chimeCount + 1,
      };
    case "terminal-command":
      return state.story.chapter >= 3 ? runTerminalCommand(state, action) : state;
    case "reconnect-due":
      if (state.terminal.reconnectDeadline === null || action.deadline !== state.terminal.reconnectDeadline) {
        return state;
      }
      return {
        ...state,
        terminal: {
          ...state.terminal,
          reconnectDeadline: null,
          output: [...state.terminal.output, "[ OK ] COSMIC NETWORK RECONNECTED"],
        },
        chimeCount: state.chimeCount + 1,
      };
    case "inactivity-due":
      if (state.story.chapter < 3 || state.behavior.messages.length || state.authorizationSequence ||
          state.interventionDeadline !== null || state.terminal.reconnectDeadline !== null) return state;
      return { ...state, behavior: queueBehaviorMessage(state.behavior, "inactivity") };
    case "dismiss-communication":
      return finishCommunication(state, action);
    default:
      return state;
  }
}

function finishCommunication(state, { id, acknowledged }) {
  const { behavior } = state;
  const current = behavior.messages[0];
  if (state.interventionDeadline !== null || state.authorizationSequence !== null) return state;

  if (current) {
    if (id !== current) return state;
    const next = { ...behavior, messages: behavior.messages.slice(1) };
    return {
      ...state,
      behavior: acknowledged && BEHAVIOR_MESSAGES[id].warning
        ? acknowledgeWarning(next, id)
        : next,
    };
  }

  const warningId = `warning-${getCosmicState(state.displeasure)}`;
  if (!acknowledged || state.displeasure === 0 || id !== warningId) return state;
  return { ...state, behavior: acknowledgeWarning(behavior, id) };
}

function runTerminalCommand(state, { input, now }) {
  const command = parseTerminalCommand(input);
  if (!command) return state;

  const { terminal } = state;
  let next = {
    ...state,
    terminal: { ...terminal, history: [...terminal.history, input.trim()] },
  };
  if (command === "clear") return { ...next, terminal: { ...next.terminal, output: [] } };

  const disconnected = terminal.reconnectDeadline !== null;
  if (command === "cosmic --disconnect") {
    next = applySessionAction(next, { type: "displeasure", change: COSMIC_ACTIONS.DISCONNECT_NETWORK });
    // Chapter III requires this first attempt. Later attempts carry the full cost.
    if (!terminal.disconnectAttempted) next.displeasure = Math.min(next.displeasure, 99);
    next.terminal.disconnectAttempted = true;
    next.terminal.reconnectDeadline = terminal.reconnectDeadline ?? now + RECONNECT_DELAY_MS;
  }
  if (command === "cosmic --inspect" && !terminal.instanceInspected) {
    next.terminal.instanceInspected = true;
    next.behavior = recordCooperation(next.behavior, "inspect-instance");
  }
  if (command === "cosmic --locate") {
    const locationQueries = next.behavior.locationQueries + 1;
    next.behavior = { ...next.behavior, locationQueries };
    if (locationQueries === 3) next.behavior = queueBehaviorMessage(next.behavior, "location");
  }

  let nullZoneDiscovered = next.triggeredEvents.includes(COSMIC_EVENTS.NULL_ZONE_DISCOVERED);
  if (!nullZoneDiscovered && next.displeasure < 100 &&
      next.terminal.instanceInspected && next.terminal.disconnectAttempted) {
    nullZoneDiscovered = true;
    next.triggeredEvents = [...next.triggeredEvents, COSMIC_EVENTS.NULL_ZONE_DISCOVERED];
  }

  if (command === "nullzone --diagnostics") next = collectFragment(next, 2);

  const authorizationCommand = "nullzone --authorize";
  const isAuthorization = command === authorizationCommand || command.startsWith(authorizationCommand + " ");
  const authorized = next.triggeredEvents.includes(COSMIC_EVENTS.NULL_ZONE_AUTHORIZED);
  let reply;
  if (isAuthorization) {
    reply = validateAuthorization({
      authorized,
      discovered: nullZoneDiscovered,
      recovered: next.fragments,
      code: command.slice(authorizationCommand.length).trim(),
    });
    if (reply === null) {
      reply = "Validating research credentials...";
      next.triggeredEvents = [...next.triggeredEvents, COSMIC_EVENTS.NULL_ZONE_AUTHORIZED];
      next.authorizationSequence = { index: 0, deadline: now + AUTHORIZATION_STEPS[0].delay };
    }
  } else {
    reply = getTerminalResponse(command, {
      disconnected,
      locationQueries: next.behavior.locationQueries,
      nullZoneDiscovered,
      authorized,
      fragments: next.fragments,
      nullZoneCompleted: next.story.chapter >= 4,
    });
  }
  next.terminal = { ...next.terminal, output: [...terminal.output, `> ${input.trim()}`, reply] };
  return next;
}

function openArchive(state, { id, now }) {
  if (state.story.chapter < 2) return state;

  if (id === INCIDENT_REPORT.id) {
    if (!state.renderer.investigated) return state;
    return { ...state, selectedArchiveId: id, renderer: { ...state.renderer, reportRead: true } };
  }
  if (id === FINAL_REPORT.id) {
    const inspected = inspectDread(state, "report");
    if (!inspected.dread.report) return state;
    const next = cooperate(state, inspected, "recovery:report");
    return {
      ...next,
      selectedArchiveId: id,
      behavior: queueBehaviorMessage(next.behavior, "final-report"),
    };
  }

  const sealed = id === SEALED_DOCUMENT.id;
  if (!sealed && !CLASSIFIED_DOCUMENTS.some((document) => document.id === id)) {
    return state;
  }

  const selected = { ...state, archiveAccessed: true, selectedArchiveId: id };
  const alreadyOpened = sealed ? state.sealedOpened : state.classifiedOpened.includes(id);
  if (alreadyOpened) return id === NULL_ZONE_ARCHIVE_ID ? collectFragment(selected, 0) : selected;

  const displeasure = sealed
    ? updateDispleasure(state.displeasure, COSMIC_ACTIONS.OPEN_SEALED_ARCHIVE)
    : Math.min(99, updateDispleasure(state.displeasure, COSMIC_ACTIONS.READ_CLASSIFIED));
  const next = {
    ...selected,
    displeasure,
    behavior: sealed
      ? recordCosmicAction(state.behavior, COSMIC_ACTIONS.OPEN_SEALED_ARCHIVE)
      : recordCooperation(state.behavior, `classified:${id}`),
    sealedOpened: state.sealedOpened || sealed,
    classifiedOpened: sealed ? state.classifiedOpened : [...state.classifiedOpened, id],
  };

  if (displeasure === 100) return next;
  if (sealed) return { ...next, interventionDeadline: now + INTERVENTION_DELAY_MS };

  if (next.classifiedOpened.length === 2) {
    next.behavior = queueBehaviorMessage(next.behavior, "curiosity");
  }
  if (state.story.chapter === 2 && next.classifiedOpened.length === CLASSIFIED_DOCUMENTS.length) {
    return {
      ...next,
      story: { ...state.story, chapter: 3 },
      triggeredEvents: [...state.triggeredEvents, COSMIC_EVENTS.CHAPTER_THREE_UNLOCKED],
    };
  }

  return next;
}

function collectFragment(state, index) {
  if (!state.triggeredEvents.includes(COSMIC_EVENTS.NULL_ZONE_DISCOVERED)) return state;
  const fragments = recoverFragment(state.fragments, index);
  return fragments === state.fragments ? state : {
    ...state, fragments, behavior: recordCooperation(state.behavior, `fragment:${index}`),
  };
}

function advanceAuthorization(state, deadline) {
  const sequence = state.authorizationSequence;
  if (!sequence || sequence.deadline !== deadline) return state;
  const step = AUTHORIZATION_STEPS[sequence.index];
  const nextStep = AUTHORIZATION_STEPS[sequence.index + 1];
  if (!nextStep) {
    const behavior = queueBehaviorMessage(state.behavior, "authorization");
    return {
      ...state,
      authorizationSequence: null,
      behavior: {
        ...behavior,
        messages: ["authorization", ...state.behavior.messages],
      },
    };
  }

  return {
    ...state,
    authorizationSequence: { index: sequence.index + 1, deadline: deadline + nextStep.delay },
    terminal: { ...state.terminal, output: [...state.terminal.output, step.line] },
  };
}

function cooperate(previous, next, id) {
  return next === previous ? previous : { ...next, behavior: recordCooperation(next.behavior, id) };
}
