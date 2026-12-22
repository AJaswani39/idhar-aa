import { providerError } from "./aiProvider.js";

export const TONES = ["professional", "warm", "wry", "neutral"];
const fields = ["characterId", "body", "replyToId", "tone"];
const fold = (value) => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function validateNPCResponse(raw, request) {
  if (typeof raw !== "string" || raw.length > 4096) throw providerError("invalid");
  let result;
  try { result = JSON.parse(raw); } catch { throw providerError("invalid"); }
  if (!result || Object.keys(result).length !== 1 || !Array.isArray(result.replies) ||
    !result.replies.length || result.replies.length > request.packets.length) throw providerError("invalid");

  const speakers = new Set();
  const expectedFields = request.memoryIds?.length ? [...fields, "memoryId"] : fields;
  return result.replies.map((reply, index) => {
    if (!reply || Object.keys(reply).length !== expectedFields.length || !expectedFields.every((key) => Object.hasOwn(reply, key))) {
      throw providerError("invalid");
    }
    const { characterId, body, replyToId, tone, memoryId } = reply;
    const speaker = request.packets.find(({ character }) => character.id === characterId);
    const batchIndex = (request.batchIds ?? []).indexOf(replyToId);
    const batchParent = batchIndex >= 0 && batchIndex < index &&
      !(request.batchIds ?? []).includes(result.replies[batchIndex]?.replyToId);
    if (!speaker || speakers.has(characterId) ||
      (request.memoryIds?.length && memoryId !== null && (!request.memoryIds.includes(memoryId) ||
        !speaker.recall?.some(({ id, superseded }) => id === memoryId && !superseded))) ||
      typeof body !== "string" || !body.trim() || body.length > 420 ||
      (replyToId !== null && !request.parentIds.includes(replyToId) && !batchParent) || !TONES.includes(tone)) {
      throw providerError("invalid");
    }
    const text = fold(body);
    if (request.recallEnabled && /\b(i remember|as we discussed|we discussed|last time|you told me earlier|in your earlier post)\b/i.test(text)) throw providerError("invalid");
    if (/[<>\u202a-\u202e\u2066-\u2069]/u.test(body) || /\b(?:javascript:|https?:\/\/)/iu.test(body) ||
      request.restrictedTerms[characterId].some((term) => text.includes(term))) throw providerError("invalid");
    speakers.add(characterId);
    return { characterId, body: body.trim(), replyToId, tone, ...(memoryId ? { memoryId } : {}) };
  });
}
