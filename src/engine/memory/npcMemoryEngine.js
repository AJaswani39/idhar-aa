import { AUTHORITY } from "../../coneverse/schema.js";
import { extractInteraction, memoryTopics } from "./memoryExtractor.js";
import { FACTS, FAMILIARITY, MEMORY_OPERATOR, permitsMemory, ROOT_MEMORY_OWNER, TOPICS } from "./memoryRules.js";

const TIER = [1, 3, 6, 10];
const followThrough = {
  investigate: "INVESTIGATION_RECORDED", acknowledge: "INSTRUCTION_ACKNOWLEDGED",
};
const score = (record) => record.importance + (record.verification === "VERIFIED_EVENT" ? 2 : 0);

export function createNPCMemoryEngine({ limit = 72, emit = () => {} } = {}) {
  const capacity = Math.max(4, Math.min(160, Number.isInteger(limit) ? limit : 72));
  let sequence = 0;
  let records = [];
  let decisions = [];
  let conflicts = [];
  let familiarity = {};
  let received = new Map();
  let latestSignals = {};
  let recognized = {};
  let lastRetrieved = [];
  let directSourceKeys = new Set();

  function decision(action, record, reason) {
    decisions = [...decisions.slice(-31), { action, id: record.id, reason, sequence }];
  }

  function add(item) {
    const duplicate = records.some((record) => record.characterId === item.characterId &&
      record.sourceEventId === item.sourceEventId && record.category === item.category);
    if (duplicate) return null;
    const record = {
      id: "memory-" + ++sequence, sequence, operatorId: MEMORY_OPERATOR, authority: AUTHORITY.MEMORY,
      topics: [], entities: [], sourceThreadId: null, sourceCommentId: null, communityId: null,
      time: "CST unavailable", importance: 2, confidence: "recorded", retention: "run-summary",
      ...item,
    };
    records = [...records, record];
    emit("NPC_MEMORY_CREATED", record.sourceThreadId);
    if (records.length > capacity) {
      const redundant = records.filter((entry) => entry.id !== record.id && entry.retention === "run-summary" &&
        entry.characterId === record.characterId && entry.communityId === record.communityId &&
        entry.category === record.category && entry.topics.join() === record.topics.join())
        .sort((a, b) => a.sequence - b.sequence)[0];
      const remove = redundant ?? [...records].sort((a, b) => score(a) - score(b) || a.sequence - b.sequence)[0];
      records = records.filter(({ id }) => id !== remove.id);
      delete recognized[remove.id];
      decision("consolidated", remove, redundant ? "A newer record preserves the same conversation topic." : "Importance and recency retention limit.");
      emit("NPC_MEMORY_CONSOLIDATED", remove.sourceThreadId);
    }
    return record;
  }

  function behavior(kind, sourceEventId, context, time, thread = null) {
    const fact = FACTS[kind];
    if (!fact || received.has(sourceEventId)) return;
    const observation = { id: sourceEventId, kind, time, sequence: ++sequence };
    received.set(sourceEventId, observation);
    if (received.size > 320) received.delete(received.keys().next().value);
    latestSignals = { ...latestSignals, [kind]: observation };
    add({ characterId: ROOT_MEMORY_OWNER, category: "EPISODIC", sourceEventId, sourceThreadId: thread,
      topics: [fact.topic], time, importance: kind === "PUBLIC_SOCIAL_ACTIVITY" ? 1 : 4, confidence: "verified",
      verification: "VERIFIED_EVENT", summary: fact.summary,
      retention: kind === "PUBLIC_SOCIAL_ACTIVITY" ? "run-summary" : "significant",
      permissions: { characters: [ROOT_MEMORY_OWNER], minChapter: Math.max(fact.minChapter, context.chapter ?? 1),
        milestones: [], surfaces: ["private"], visibility: "RESTRICTED" },
    });
  }

  function recordCommitment(characterId, extracted, input, permission) {
    return add({ characterId, category: "COMMITMENT", sourceEventId: input.sourceEventId,
      sourceThreadId: input.threadId, sourceCommentId: input.commentId, communityId: input.communityId,
      topics: extracted.topics, time: input.time, summary: extracted.summary, commitment: extracted.commitment,
      verification: "PLAYER_STATEMENT", confidence: "attributed", importance: 5, retention: "significant",
      permissions: permission });
  }

  function publicContribution(input) {
    behavior("PUBLIC_SOCIAL_ACTIVITY", input.sourceEventId, input.context, input.time, input.threadId);
    const extraction = extractInteraction(input.text);
    if (extraction?.commitment) {
      const memory = recordCommitment(ROOT_MEMORY_OWNER, extraction, input, {
        characters: [ROOT_MEMORY_OWNER], minChapter: input.context.chapter, milestones: [],
        surfaces: ["private"], visibility: "RESTRICTED",
      });
      if (memory) emit("SOCIAL_COMMITMENT_RECORDED", input.threadId);
    }
  }

  function exchange(input) {
    const { characterId, sourceEventId, threadId, commentId, communityId, time, context } = input;
    if (!characterId || characterId === ROOT_MEMORY_OWNER || !sourceEventId) return;
    const direct = characterId + ":" + sourceEventId;
    if (directSourceKeys.has(direct)) return;
    directSourceKeys.add(direct);
    if (directSourceKeys.size > 600) directSourceKeys.delete(directSourceKeys.values().next().value);
    const extraction = extractInteraction(input.text, input.reply);
    if (!extraction) return;
    const prior = familiarity[characterId] ?? { threads: [], exchanges: 0, stage: FAMILIARITY[0] };
    const threads = [...new Set([...prior.threads, threadId])].slice(-50);
    const exchanges = prior.exchanges + 1;
    const stage = FAMILIARITY[TIER.filter((threshold) => exchanges >= threshold).length];
    familiarity = { ...familiarity, [characterId]: { threads, exchanges, stage } };
    const permission = { characters: [characterId], minChapter: context.chapter,
      milestones: [], surfaces: ["keenchhit", "dialogue", "private"], visibility: "DIRECT_PUBLIC_SOURCE" };
    if (stage !== prior.stage) {
      emit("NPC_FAMILIARITY_CHANGED", threadId);
      records = records.filter((record) => !(record.characterId === characterId && record.category === "RELATIONSHIP"));
      add({ characterId, category: "RELATIONSHIP", sourceEventId, sourceThreadId: threadId,
        sourceCommentId: commentId, communityId, time, importance: 2, verification: "RECORDED_EXCHANGE",
        summary: "Fictional familiarity changed after recorded exchanges.", topics: extraction.topics,
        permissions: { ...permission, surfaces: ["private"], visibility: "DIRECT" } });
    }
    if (extraction.commitment) return recordCommitment(characterId, extraction, input, permission);
    add({ characterId, category: extraction.category, sourceEventId, sourceThreadId: threadId,
      sourceCommentId: commentId, communityId, topics: extraction.topics,
      entities: [...new Set(extraction.topics.flatMap((topic) => TOPICS[topic][2]))],
      time, importance: extraction.claim ? 4 : extraction.guidance ? 3 : 2,
      verification: extraction.claim ? "PLAYER_STATEMENT" : extraction.category === "SPECULATION" ? "UNVERIFIED_OPINION" : "RECORDED_EXCHANGE",
      confidence: extraction.claim || extraction.category === "SPECULATION" ? "attributed" : "recorded",
      summary: extraction.summary, guidance: extraction.guidance, claim: extraction.claim, permissions: permission });
  }

  function shareVerified(characterId, input, topics) {
    for (const verified of Object.values(latestSignals)) {
      const fact = FACTS[verified.kind];
      if (fact.visibility !== "SHARED" || !topics.includes(fact.topic) || input.context.chapter < fact.minChapter) continue;
      const existing = records.find((entry) => entry.sourceEventId === verified.id && entry.characterId === characterId);
      const episode = existing ?? add({ characterId, category: "EPISODIC", sourceEventId: verified.id,
        sourceThreadId: input.threadId, sourceCommentId: input.commentId, communityId: input.communityId,
        time: verified.time ?? input.time, topics: [fact.topic],
        entities: TOPICS[fact.topic][2], importance: 4, confidence: "verified", retention: "significant",
        verification: "VERIFIED_EVENT", summary: fact.summary,
        permissions: { characters: [characterId], minChapter: fact.minChapter, milestones: [],
          surfaces: ["keenchhit", "dialogue", "private"], visibility: "SHARED_ENGINE_FACT" } });
      if (episode && verified.kind === "OPERATOR_ENDPOINT_RETAINED") {
        for (const claim of records.filter((entry) => entry.characterId === characterId &&
          entry.claim === "operator-endpoint-disconnected" && entry.sequence < verified.sequence)) {
          if (conflicts.some(({ claimId, verifiedId }) => claimId === claim.id && verifiedId === episode.id)) continue;
          conflicts = [...conflicts.slice(-23), { claimId: claim.id, verifiedId: episode.id,
            ruling: "The later verified endpoint record takes precedence." }];
        }
      }
    }
  }

  function retrieve(characterId, input) {
    const topics = memoryTopics(input.text);
    if (characterId === ROOT_MEMORY_OWNER || !topics.length) return [];
    shareVerified(characterId, input, topics);
    const scope = { characterId, ...input.context, surface: "keenchhit" };
    const matches = records.filter((item) => permitsMemory(item, scope) && item.topics.some((topic) => topics.includes(topic)) &&
      (!recognized[item.id] || sequence - recognized[item.id] >= 6))
      .map((item) => ({ item, rank: score(item) + Number(item.communityId === input.communityId) +
        Number(item.sourceThreadId === input.threadId) * 2 + Math.max(0, 3 - (sequence - item.sequence) / 8) }))
      .sort((a, b) => b.rank - a.rank || b.item.sequence - a.item.sequence)
      .slice(0, 2).map(({ item }) => ({
        ...item, crossThread: Boolean(item.sourceThreadId && item.sourceThreadId !== input.threadId),
        resolvedClaim: conflicts.some(({ claimId, verifiedId }) => claimId === item.id && records.some(({ id }) => id === verifiedId)),
        familiarity: familiarity[characterId]?.stage ?? FAMILIARITY[0],
      }));
    lastRetrieved = [...lastRetrieved.slice(-7), { characterId, memoryIds: matches.map(({ id }) => id), threadId: input.threadId }];
    if (matches.length) emit("NPC_MEMORY_RETRIEVED", input.threadId);
    return matches;
  }

  function invalidate(threadId, commentId) {
    const matches = records.filter((item) => item.sourceThreadId === threadId &&
      (commentId == null || item.sourceCommentId === commentId));
    if (!matches.length) return new Set();
    const removed = new Set(matches.map(({ id }) => id));
    for (const record of matches) decision("invalidated", record, "The source contribution changed or was removed.");
    records = records.flatMap((record) => {
      if (!removed.has(record.id)) return [record];
      if (record.characterId === ROOT_MEMORY_OWNER && record.verification === "VERIFIED_EVENT") {
        return [{ ...record, sourceCommentId: null, sourceThreadId: null, communityId: null }];
      }
      return [];
    });
    conflicts = conflicts.filter(({ claimId, verifiedId }) => !removed.has(claimId) && !removed.has(verifiedId));
    lastRetrieved = lastRetrieved.map((item) => ({ ...item, memoryIds: item.memoryIds.filter((id) => !removed.has(id)) }));
    for (const id of removed) delete recognized[id];
    emit("NPC_MEMORY_INVALIDATED", threadId);
    return removed;
  }

  return {
    publicContribution, exchange, retrieve, invalidate,
    sync(signals, context, time) {
      for (const signal of signals ?? []) behavior(signal.kind, signal.id, context, signal.time ?? time);
    },
    recognize(id, characterId, threadId) {
      if (!records.some((item) => item.id === id && item.characterId === characterId) ||
        (recognized[id] && sequence - recognized[id] < 6)) return false;
      recognized[id] = ++sequence;
      emit("NPC_RECOGNITION_OCCURRED", threadId);
      return true;
    },
    getRelevantBehavioralMemories(context) {
      return records.filter((item) => permitsMemory(item, { ...context, characterId: ROOT_MEMORY_OWNER, surface: "private" })).slice(-8);
    },
    getRecordedCommitments(operatorId = MEMORY_OPERATOR) {
      return records.filter((item) => item.operatorId === operatorId && item.characterId === ROOT_MEMORY_OWNER && item.category === "COMMITMENT");
    },
    getVerifiedFollowThrough(commitmentId) {
      const item = records.find(({ id, category }) => id === commitmentId && category === "COMMITMENT");
      const evidence = item && latestSignals[followThrough[item.commitment]];
      return evidence && evidence.sequence > item.sequence ? { eventId: evidence.id, kind: evidence.kind, verification: "RELEVANT_VERIFIED_ACTION" } : null;
    },
    inspect() { return { records, familiarity, conflicts, decisions, lastRetrieved }; },
  };
}
