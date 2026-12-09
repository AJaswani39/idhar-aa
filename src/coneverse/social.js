export const SOCIAL_EVENTS = [
  "SOCIAL_POST_CREATED", "SOCIAL_COMMENT_CREATED", "SOCIAL_REPLY_RECEIVED", "SOCIAL_POST_DELETED",
  "SOCIAL_THREAD_LOCKED", "SOCIAL_WARNING_ISSUED", "SOCIAL_APOLOGY_SUBMITTED",
];

export const ADVISORY_CLASSIFICATIONS = [
  "INNOCENT_QUESTION", "AFFECTIONATE_COMMUNICATION", "INVESTIGATIVE_DISCUSSION", "CONFUSION", "FEAR",
  "SPECULATION", "DELIBERATE_PROVOCATION", "DEFIANCE", "APOLOGY", "AMBIGUOUS",
];

export function createBehaviorAdvisory(eventId, suggestion) {
  return {
    eventId: typeof eventId === "string" ? eventId.slice(0, 80) : null,
    classification: ADVISORY_CLASSIFICATIONS.includes(suggestion) ? suggestion : "AMBIGUOUS",
    authority: "ADVISORY_ONLY",
    consequenceAuthorized: false,
  };
}
