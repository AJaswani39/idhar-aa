export const MEMORY_EVENTS = [
  "NPC_MEMORY_CREATED", "NPC_MEMORY_RETRIEVED", "NPC_MEMORY_CONSOLIDATED",
  "NPC_MEMORY_INVALIDATED", "NPC_FAMILIARITY_CHANGED", "NPC_RECOGNITION_OCCURRED",
  "SOCIAL_COMMITMENT_RECORDED",
];

export const MEMORY_CATEGORIES = [
  "CONVERSATIONAL", "EPISODIC", "INVESTIGATIVE", "SOCIAL", "COMMITMENT", "RELATIONSHIP", "SPECULATION",
];
export const MEMORY_OPERATOR = "operator-002";
export const ROOT_MEMORY_OWNER = "instance-0";
export const FAMILIARITY = [
  "UNFAMILIAR", "RECOGNIZED", "FAMILIAR", "REGULAR_CORRESPONDENT", "ESTABLISHED_ACQUAINTANCE",
];
export const PROGRAM_GUIDANCE = {
  eventViewer: "checking Event Viewer",
  timestamps: "comparing the order of the clock readings",
  evidence: "preserving and comparing the original observations",
  independent: "checking an independent record",
  legal: "separating the evidence from the allegation",
};
export const TOPICS = {
  temporal: [/\b(clock|time|timestamps?|epoch|temporal|cst|minute)\b/i, "the clock anomaly", ["clock"]],
  endpoint: [/\b(disconnect|disconnecting|disconnected|endpoint|association|terminate|terminated|mummyjaan)\b/i, "the connection question", ["cosmic-network"]],
  investigation: [/\b(observations?|evidence|investigat\w*|diagnostic\w*|report\w*|manifestation\w*)\b/i, "the investigation", ["hrnk"]],
  law: [/\b(legal|jurisdiction\w*|law|argument|allegation|attorney)\b/i, "the legal question", []],
  music: [/\b(tritonefinity|music|tritone|chord|soundtrack|meter|rhythm)\b/i, "the soundtrack discussion", []],
  workstation: [/\b(workstation|coneos|firmware|bios|service|event viewer)\b/i, "the workstation discussion", ["security-center"]],
  fashion: [/\b(fashion|cuffs?|uniform|outfit)\b/i, "the fashion discussion", []],
  theory: [/\b(theory|speculat\w*|rumou?r|conspiracy|hypothesis)\b/i, "the earlier theory", ["keenchhit"]],
};
export const FACTS = {
  TEMPORAL_ANOMALY: { topic: "temporal", minChapter: 2, summary: "ConeOS recorded a temporal anomaly.", visibility: "SHARED" },
  MANIFESTATION_DETECTED: { topic: "investigation", minChapter: 3, summary: "ConeOS recorded a manifestation report.", visibility: "SHARED" },
  OPERATOR_ENDPOINT_RETAINED: { topic: "endpoint", minChapter: 3, summary: "The operator endpoint remained connected.", visibility: "SHARED" },
  SECURITY_EVENT: { topic: "workstation", minChapter: 1, summary: "ConeOS recorded a workstation security event.", visibility: "SHARED" },
  ENDPOINT_ATTEMPTED: { topic: "endpoint", minChapter: 1, summary: "A disconnection was attempted." },
  WARNING_ISSUED: { topic: "conduct", minChapter: 1, summary: "An established scripted warning was issued." },
  INSTRUCTION_ACKNOWLEDGED: { topic: "conduct", minChapter: 1, summary: "An established warning or instruction was acknowledged." },
  RECONCILIATION_ACKNOWLEDGED: { topic: "conduct", minChapter: 1, summary: "The game recorded an acknowledgement after reconciliation." },
  INVESTIGATION_RECORDED: { topic: "investigation", minChapter: 1, summary: "The game recorded a completed investigative step." },
  PUBLIC_SOCIAL_ACTIVITY: { topic: "social", minChapter: 1, summary: "The operator contributed to a fictional public discussion." },
};

export function permitsMemory(record, { characterId, chapter, milestones = [], surface = "keenchhit" }) {
  const policy = record.permissions;
  return record.operatorId === MEMORY_OPERATOR && policy.characters.includes(characterId) &&
    chapter >= policy.minChapter && policy.milestones.every((value) => milestones.includes(value)) &&
    policy.surfaces.includes(surface);
}
