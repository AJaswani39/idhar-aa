import { CLASSIFIED_DOCUMENTS, SEALED_DOCUMENT } from "./archiveEngine.js";
import {
  COSMIC_ACTIONS,
  COSMIC_STATES,
  getCosmicState,
  updateDispleasure,
} from "./cosmicEngine.js";
import {
  canRestoreWorkstation,
  createStoryState,
  recoverDocument,
} from "./storyEngine.js";

export const COSMIC_EVENTS = {
  FIRST_INTERVENTION: "first-intervention",
  CHAPTER_THREE_UNLOCKED: "chapter-three-unlocked",
};

export const INTERVENTION_DELAY_MS = 8000;

export function createCosmicSession() {
  return {
    displeasure: 0,
    story: createStoryState(),
    classifiedOpened: [],
    sealedOpened: false,
    sealedCorrupted: false,
    triggeredEvents: [],
    interventionDeadline: null,
    selectedArchiveId: null,
  };
}

export function reduceCosmicSession(state, action) {
  if (getCosmicState(state.displeasure) === COSMIC_STATES.COSMIC_SILENCE) {
    return state;
  }

  switch (action.type) {
    case "displeasure": {
      const displeasure = updateDispleasure(state.displeasure, action.change);
      return {
        ...state,
        displeasure,
        interventionDeadline: displeasure === 100 ? null : state.interventionDeadline,
      };
    }
    case "recover-document":
      return { ...state, story: recoverDocument(state.story, action.id) };
    case "investigate-network":
      return { ...state, story: { ...state.story, networkInvestigated: true } };
    case "restore-workstation":
      if (!canRestoreWorkstation(state.story)) return state;
      return {
        ...state,
        story: { ...state.story, restorationAttempted: true, chapter: 2 },
      };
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
        selectedArchiveId: state.selectedArchiveId === SEALED_DOCUMENT.id
          ? null
          : state.selectedArchiveId,
        triggeredEvents: [...state.triggeredEvents, COSMIC_EVENTS.FIRST_INTERVENTION],
      };
    default:
      return state;
  }
}

function openArchive(state, { id, now }) {
  if (state.story.chapter < 2) return state;

  const sealed = id === SEALED_DOCUMENT.id;
  if (!sealed && !CLASSIFIED_DOCUMENTS.some((document) => document.id === id)) {
    return state;
  }

  const selected = { ...state, selectedArchiveId: id };
  const alreadyOpened = sealed ? state.sealedOpened : state.classifiedOpened.includes(id);
  if (alreadyOpened) return selected;

  const displeasure = updateDispleasure(
    state.displeasure,
    sealed ? COSMIC_ACTIONS.OPEN_SEALED_ARCHIVE : COSMIC_ACTIONS.READ_CLASSIFIED
  );
  const next = {
    ...selected,
    displeasure,
    sealedOpened: state.sealedOpened || sealed,
    classifiedOpened: sealed ? state.classifiedOpened : [...state.classifiedOpened, id],
  };

  if (displeasure === 100) {
    return { ...next, interventionDeadline: null };
  }

  if (sealed) {
    return { ...next, interventionDeadline: now + INTERVENTION_DELAY_MS };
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
