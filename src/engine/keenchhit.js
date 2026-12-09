import { COMMUNITIES, getEntry, siteEntries } from "./intranet.js";
import { getCharacterKnowledge, getCharacterProfile } from "../coneverse/knowledge.js";

export const OPERATOR = "Operator002";
export const SOCIAL_HOME = "keenchhit.cone";
export const OPERATOR_PAGE = SOCIAL_HOME + "/u/operator002";
export const ROOT_PAGE = SOCIAL_HOME + "/u/instance-0";
export const NEW_POST = SOCIAL_HOME + "/submit";
export const depthLimit = 5;
const prefix = SOCIAL_HOME + "/t/";
const publicStage = { Tritonefinity: 2, KeenchhSurvivors: 2 };
const communityRoster = {
  ConeOS: ["audit-desk", "daapu", "second-hand"],
  badibetus: ["prius", "audit-desk", "raahu"],
  CosmicHorror: ["audit-desk", "daapu", "paper-trail"],
  KeenchhSurvivors: ["paper-trail", "daapu", "ranawaka"],
  Tritonefinity: ["dotted-quarter", "mix-desk", "audit-desk"],
  LorealTheory: ["prius", "audit-desk", "smugolini"],
  AskDaapu: ["daapu", "ranawaka", "audit-desk"],
  CosmicTime: ["second-hand", "audit-desk", "daapu"],
  ConeFashion: ["cuff-registry", "prius", "raahu"],
};

export const communityAvailable = (community, chapter) =>
  Object.hasOwn(COMMUNITIES, community) && chapter >= (publicStage[community] ?? 1);

export function getThread(state, url, access) {
  if (!url.startsWith(prefix)) return null;
  const authored = getEntry(url, access);
  return state.posts[url] ?? (authored?.kind === "Discussion" ? authored : null);
}

export function listThreads(state, access) {
  return [...siteEntries(SOCIAL_HOME, access, "Discussion"), ...Object.values(state.posts).filter((post) => !post.deleted)];
}

export function threadLocked(thread, env) {
  const id = env.communicationId;
  return Boolean(thread?.notice || thread?.deleted || env.rootLock ||
    (["termination", "anticipate-termination"].includes(id) && thread?.url.endsWith("/terminate")) ||
    (["disconnection", "anticipate-disconnect"].includes(id) && thread?.url.endsWith("/bios")));
}

function historicalComments(entries, prefixId = "archive", parentId = null, depth = 0) {
  return (entries ?? []).flatMap(([author, body, children], index) => {
    const id = prefixId + "-" + index;
    return [{ id, author, body, parentId, depth, score: 0, historical: true },
      ...historicalComments(children, id, id, depth + 1)];
  });
}

export function threadComments(state, thread) {
  return [...historicalComments(thread.comments), ...(state.comments[thread.url] ?? [])];
}

export function selectParticipants(thread, comments, sessionContext, topic) {
  const terms = new Set(topic.toLowerCase().match(/[a-z]{3,}/g) ?? []);
  return (communityRoster[thread.community] ?? []).map((id, index) => {
    const profile = getCharacterProfile(id, sessionContext, { characterId: id, surface: "keenchhit" });
    if (!profile) return null;
    const adjacent = comments.slice(-6).filter(({ characterId, author }) => characterId === id ||
      (profile.username && profile.username === author)).length;
    const expertise = profile.expertise.join(" ").toLowerCase().match(/[a-z]{3,}/g) ?? [];
    const matches = expertise.filter((word) => terms.has(word)).length;
    const knowledge = getCharacterKnowledge(id, sessionContext, { surface: "keenchhit", communityId: thread.community });
    const verified = knowledge.some(({ authority }) => authority === 2 && expertise.some((word) => terms.has(word))) ||
      (id === "second-hand" && sessionContext.verifiedEvents?.includes("TEMPORAL_ANOMALY")) ||
      (id === "audit-desk" && sessionContext.verifiedEvents?.includes("SECURITY_EVENT"));
    return { id, score: (3 - index) * 3 + matches * 2 + Number(verified) * 2 - adjacent * 3 };
  }).filter(Boolean).sort((a,b) => b.score - a.score).slice(0, 2).map(({ id }) => id);
}

export function authorLabel(id, context) {
  const profile = getCharacterProfile(id, context, { characterId: id, surface: "keenchhit" });
  return profile?.username ?? profile?.aliases[0]?.replace(/[^\p{L}\p{N}_]/gu, "") ?? profile?.name?.replace(/[^\p{L}\p{N}_]/gu, "") ?? id;
}

export function karmaFor(state) {
  return Object.values(state.posts).filter(({ deleted }) => !deleted).reduce((sum, { score }) => sum + score, 0) +
    Object.values(state.comments).flat().filter(({ owner, deleted }) => owner && !deleted).reduce((sum, { score }) => sum + score, 0);
}
