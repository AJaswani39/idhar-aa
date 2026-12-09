import { DREAD_EVENTS } from "../engine/dreadEngine.js";
import { REGISTRY } from "./registry.js";
import { AUTHORITY, CHANNELS, MILESTONES, STATUS, permissions, record, source } from "./schema.js";

export const KIND_ORDER = ["knowledge", "font", "harmonic", "character", "institution", "location", "history", "term", "community"];
const byId = new Map(REGISTRY.map((item) => [item.id, item]));
const confirmed = (item) => item.status === STATUS.CONFIRMED;
const contextEvents = {
  SERVICE_STOPPED: ["Local service stopped", "A nonessential fictional workstation service was stopped."],
  SERVICE_RESTARTED: ["Local service restarted", "A fictional workstation service restarted."],
  TEMPORAL_ANOMALY: ["Temporal anomaly", "The workstation recorded a temporal synchronization anomaly."],
  MANIFESTATION_DETECTED: ["Manifestation record", "The workstation logged an anomalous presence."],
  INTRANET_ANOMALY: ["Intranet anomaly", "ConeBrowser recorded a temporary intranet anomaly."],
  SECURITY_EVENT: ["Security event", "A fictional workstation operation entered the security audit."],
  PURSUIT_RESOLVED: ["Pursuit resolved", "The adaptive pursuit soundtrack returned to ordinary workstation audio."],
};

export function contextFromRun(run) {
  const session = run?.session;
  const origin = session?.chapterV;
  const milestones = [];
  if (session?.triggeredEvents?.includes(DREAD_EVENTS.RECOVERY)) milestones.push("null-zone-return");
  if (session?.renderer?.reportRead) milestones.push("renderer-incident-read");
  if (session?.renderer?.restored) milestones.push("harmonic-failsafe-restored");
  if (origin?.archiveAccessed) milestones.push("origin-archive-opened");
  if (origin?.records?.includes("identity")) milestones.push("origin-identity-read");
  if (origin?.records?.includes("recovery")) milestones.push("operator-recovery-read");
  if (session?.classifiedOpened?.includes("keenchh-047")) milestones.push("classified-investigations-accessed");
  if (session?.sealedOpened) milestones.push("sealed-entry-read");
  if (origin?.complete) milestones.push("chapter-v-complete");
  if (run?.phase === "DEEP_BLACK_SILENCE" && run.scene >= 0) milestones.push("deep-black-witnessed");
  if (["CONSEQUENCE", "ENDING"].includes(run?.phase) && run?.endingId === "E05") milestones.push("deep-black-witnessed");
  return {
    chapter: session?.story?.chapter ?? 1,
    milestones,
    verifiedEvents: (run?.contamination?.logs ?? [])
      .filter(({ kind, source }) => source === "SESSION" && Object.hasOwn(contextEvents, kind))
      .slice(-8).map(({ kind }) => kind),
  };
}

function scope(context = {}, options = {}) {
  return {
    chapter: Number.isInteger(context.chapter) && context.chapter >= 1 && context.chapter <= 5 ? context.chapter : 1,
    milestones: Array.isArray(context.milestones) ? context.milestones.filter((id) => MILESTONES.includes(id)) : [],
    surface: CHANNELS.includes(options.surface) ? options.surface : "dialogue",
    characterId: options.characterId ?? null,
    communityId: normalizeCommunity(options.communityId),
  };
}

function normalizeCommunity(id) {
  return typeof id === "string" ? id.replace(/^r\//i, "").toLowerCase() : null;
}

function permitted(item, access) {
  const p = item.permissions;
  return access.chapter >= p.minChapter && p.milestones.every((id) => access.milestones.includes(id)) &&
    p.channels[access.surface] && (!p.characters.length || p.characters.includes(access.characterId)) &&
    (p.visibility !== "CLASSIFIED" || Boolean(access.characterId));
}

function visible(item, access) {
  if (!permitted(item, access)) return false;
  if (confirmed(item)) return true;
  return item.status === STATUS.SPECULATION && access.surface === "keenchhit" &&
    item.subjects.communities.includes(access.communityId);
}

function canReference(item, access) {
  return item && confirmed(item) && permitted(item, access);
}

function verifiedFacts(context) {
  return [...new Set(Array.isArray(context.verifiedEvents) ? context.verifiedEvents : [])]
    .filter((id) => typeof id === "string" && Object.hasOwn(contextEvents, id)).slice(-6)
    .map((id) => record("session", "session-" + id.toLowerCase().replaceAll("_", "-"),
      ...contextEvents[id], [source("session", id)], {
        authority: AUTHORITY.SESSION, tags: ["workstation", "system", ...id.toLowerCase().split("_")],
        permissions: permissions({ keenchhit: ["TEMPORAL_ANOMALY", "SECURITY_EVENT"].includes(id) }),
      }));
}

export function getEligibleKnowledge(sessionContext = {}, options = {}) {
  const access = scope(sessionContext, options);
  return [...REGISTRY, ...verifiedFacts(sessionContext)].filter((item) => visible(item, access) &&
    (!Number.isInteger(options.authority) || options.authority === item.authority) &&
    (!options.kind || options.kind === item.kind) && (!options.tag || item.tags.some((tag) => normalized(tag) === normalized(options.tag))));
}

const normalized = (text) => String(text ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const stop = new Set(["about", "from", "that", "what", "when", "with", "have", "does", "this", "were", "the", "and", "why", "how"]);

function tokens(topic) {
  return [...new Set(normalized(topic).match(/[\p{L}\p{N}#]+/gu) ?? [])].filter((word) => word.length > 1 && !stop.has(word)).slice(0, 16);
}

function relevantScore(item, topic, words) {
  const title = normalized(item.title);
  const tags = normalized(item.tags.join(" "));
  const text = normalized(item.summary);
  const index = (value) => new Set(value.match(/[\p{L}\p{N}#]+/gu) ?? []);
  const titleWords = index(title);
  const tagWords = index(tags);
  const textWords = index(text);
  return (topic && title.includes(topic) ? 12 : 0) + words.reduce((score, word) =>
    score + (titleWords.has(word) ? 6 : tagWords.has(word) ? 4 : textWords.has(word) ? 1 : 0), 0);
}

export function getRelevantCanon(topic, sessionContext = {}, options = {}) {
  const query = normalized(topic).trim().slice(0, 180);
  const words = tokens(query);
  return getEligibleKnowledge(sessionContext, options)
    .filter((item) => !options.relatedCharacter || item.subjects.characters.includes(options.relatedCharacter))
    .filter((item) => !options.relatedCommunity || item.subjects.communities.includes(normalizeCommunity(options.relatedCommunity)))
    .map((item) => ({ item, score: relevantScore(item, query, words) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => a.item.authority - b.item.authority || b.score - a.score || a.item.id.localeCompare(b.item.id))
    .map(({ item }) => item);
}

export function getCharacterProfile(characterId, sessionContext = {}, options = {}) {
  const item = byId.get(characterId);
  const access = scope(sessionContext, options);
  if (item?.kind !== "character" || !canReference(item, access)) return null;
  return {
    id: item.id, name: item.title, summary: item.summary, ...item.profile,
    relationships: item.profile.relationships
      .filter(({ knowledgeId, character }) => knowledgeId ? canReference(byId.get(knowledgeId), access) :
        !character || canReference(byId.get(character), access)),
    incidents: item.profile.incidents.filter((id) => canReference(byId.get(id), access)),
  };
}

export function getCommunityContext(communityId) {
  const item = byId.get(normalizeCommunity(communityId));
  return item?.kind === "community" ? { id: item.id, description: item.summary, ...item.community } : null;
}

export function getCharacterKnowledge(characterId, sessionContext = {}, options = {}) {
  const item = byId.get(characterId);
  if (item?.kind !== "character" || !canReference(item, scope(sessionContext, { ...options, characterId }))) return [];
  const hints = tokens(item.profile.knowledge.join(" "));
  return getEligibleKnowledge(sessionContext, { ...options, characterId })
    .filter((fact) => fact.subjects.characters.includes(characterId) || fact.permissions.characters.includes(characterId) ||
      (confirmed(fact) && relevantScore(fact, "", hints) > 0));
}
