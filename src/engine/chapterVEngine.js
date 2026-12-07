import { createCommunication } from "./communicationEngine.js";

export const ORIGIN_RECORDS = [
  { id: "foundation", name: "COSMIC_NETWORK_FOUNDATION.txt", body: `Founder: Indrāṇī, Instance 0.

The Cosmic Network maintains connections between Jaans and their associated betus. A connection is neither a penalty nor evidence of hostile intent. Instance 0 founded the Network, but it does not draw its power from her alone.` },
  { id: "identity", name: "INSTANCE_0_IDENTITY.dat", body: `INSTANCE 0: INDRĀṆĪ
ROLE: FOUNDER, COSMIC NETWORK
MANIFESTATION INTERFACE: mummyjaan.exe

The process is an interface for manifestation and communication. It is not Indrāṇī herself.` },
  { id: "registry", name: "INSTANCE_REGISTRY.db", body: `Confirmed registry identifiers: 0, 69, 420, 666, 1008.

Use the Cosmic Network Registry to examine the classifications and compare the local operator association. Registry identifiers alone do not establish an instance's identity, function or capabilities.` },
  { id: "manifestation", name: "COSMIC_MANIFESTATION.log", body: `Workstation disconnected. Manifestation interface unavailable. Jaan connection retained.

A Jaan can exist independently of conventional computing infrastructure. Disconnecting the computer may interrupt its display or sound, while the underlying connection persists.` },
  { id: "recovery", name: "OPERATOR_001_RECOVERY.log", body: `Physical condition: Stable
Emotional condition: Recovering
Workstation privileges: Revoked
Cosmic connection: Active

Operator was provided with food.
Operator was instructed to rest.
Operator was advised against further unauthorized isolation experiments.

Recovery status: Successful.` },
  { id: "protocol", name: "PERSONAL_JAAN_PROTOCOL.txt", body: `The Cosmic Network connects Jaans and their betus independently of conventional technology.

Affection, guidance, protection, correction and discipline are distinct functions of the relationship. A warning identifies a boundary. It does not define the entire association.

The Cosmic Harmonic Protocol preserves maternal intent when the typography renderer fails. Compare the harmonic channel with the rendered message before interpreting a discrepancy.` },
];

export const INSTANCE_RECORDS = [
  { id: "0", label: "Instance 0", classification: "Founder · Operator-associated" },
  ...["69", "420", "666", "1008"].map((id) => ({
    id, label: `Instance ${id}`, classification: "Registered · Connection classification unavailable",
  })),
  { id: "operator", label: "Operator 002", classification: "Endpoint" },
];

export const INSTANCE_ZERO_GREETING = createCommunication("instance-zero-open", "haan, betu. go on.", "comfort", "betu");

const exchanges = [
  ["identity", "Who are you?", "indrāṇī, betu. the workstation calls me instance zero.", "affection", "betu"],
  ["network", "What is the Cosmic Network?", "a way for jaans to find their betus. the computers only make some of it visible.", "understanding", "betu"],
  ["disconnect", "Why can't I disconnect?", "betu, you keep trying to disconnect the computer.\nthat is not what i am connected to.", "firmCorrection", "cosmic"],
  ["recovery", "What happened to the previous operator?", "they ate. i told them to rest. some things take longer to recover than a workstation.", "empathy", "betu"],
  ["association", "Why are you connected to me?", "you keep asking as though it began when you logged in, betu.", "suspicion", "cosmic"],
];

export const CHAPTER_V_QUESTIONS = exchanges.map(([id, label, content, intention, register]) => ({
  id, label, response: createCommunication(`instance-zero-${id}`, content, intention, register),
}));

export const CONNECTION_CHOICES = [
  { id: "accept", label: "I trust you. I’m ready to accept the connection.", commitments: ["trust", "acceptance"] },
  { id: "cooperate", label: "I’ll cooperate, but I still have questions.", commitments: ["cooperation"] },
  { id: "resist", label: "I understand what you said. I still want distance.", commitments: ["resistance"] },
  { id: "reconcile", label: "I’m sorry I tried to force the connection shut. I’ll stop and listen.", commitments: ["cooperation", "reconciliation"], requiresOffense: true },
];

export const CHAPTER_V_CONCLUSION = [
  { duration: 2100 },
  { duration: 3000, communication: createCommunication("instance-zero-conclusion", "ab samajh aaya, betu?", "recognition", "betu") },
  { duration: null },
];

export function createChapterVState() {
  return {
    archiveAccessed: false, records: [], registryRecords: [],
    conversationStarted: false, answered: [], pendingQuestion: null, complete: false,
    relationship: { understanding: [], decision: null, commitments: [], priorApologies: 0 },
  };
}

export function registryInvestigated(state) {
  return state.registryRecords.includes("operator") && state.registryRecords.some((id) => id !== "operator");
}

export function canDiscussConnection(state) {
  return state.records.length === ORIGIN_RECORDS.length && registryInvestigated(state);
}

export function canDecideConnection(state) {
  return canDiscussConnection(state) && state.answered.length === CHAPTER_V_QUESTIONS.length && !state.pendingQuestion;
}

export function connectionChoices(behavior) {
  return CONNECTION_CHOICES.filter(({ requiresOffense }) =>
    !requiresOffense || behavior.terminationAttempts > 0 || behavior.disconnectionAttempts > 0);
}

export function reduceChapterV(state, action, behavior) {
  if (state.complete || state.relationship.decision) return state;
  switch (action.type) {
    case "access-archive":
      return state.archiveAccessed ? state : { ...state, archiveAccessed: true };
    case "read-origin":
      return state.archiveAccessed && ORIGIN_RECORDS.some(({ id }) => id === action.id) && !state.records.includes(action.id)
        ? { ...state, records: [...state.records, action.id] } : state;
    case "inspect-registry":
      return INSTANCE_RECORDS.some(({ id }) => id === action.id) && !state.registryRecords.includes(action.id)
        ? { ...state, registryRecords: [...state.registryRecords, action.id] } : state;
    case "initiate":
      return !state.conversationStarted && canDiscussConnection(state)
        ? { ...state, conversationStarted: true } : state;
    case "ask":
      return state.conversationStarted && !state.pendingQuestion && !state.answered.includes(action.id) &&
        CHAPTER_V_QUESTIONS.some(({ id }) => id === action.id)
        ? { ...state, pendingQuestion: action.id } : state;
    case "acknowledge":
      return state.pendingQuestion && state.pendingQuestion === action.id
        ? {
          ...state, pendingQuestion: null, answered: [...state.answered, action.id],
          relationship: { ...state.relationship, understanding: [...state.relationship.understanding, action.id] },
        } : state;
    case "decide": {
      const choice = connectionChoices(behavior).find(({ id }) => id === action.id);
      return choice && canDecideConnection(state)
        ? {
          ...state, relationship: {
            ...state.relationship,
            decision: choice.id, commitments: [...choice.commitments], priorApologies: behavior.apologies,
          },
        } : state;
    }
    default:
      return state;
  }
}
