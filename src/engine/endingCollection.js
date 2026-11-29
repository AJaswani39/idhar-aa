import { ENDINGS } from "./consequenceEngine.js";

const STORAGE_KEY = "idhar-aa.endings";

function normalize(ids) {
  return Array.isArray(ids) ? [...new Set(ids.filter((id) => typeof id === "string" && Object.hasOwn(ENDINGS, id)))] : [];
}

export function readEndings(storage) {
  try {
    return normalize(JSON.parse((storage ?? globalThis.localStorage).getItem(STORAGE_KEY)));
  } catch {
    return [];
  }
}

export function saveEndings(ids, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(STORAGE_KEY, JSON.stringify(normalize(ids)));
  } catch {
    // Collection remains available in memory when browser storage is unavailable.
  }
}

export function discoverEnding(ids, id) {
  return Object.hasOwn(ENDINGS, id) && !ids.includes(id) ? [...ids, id] : ids;
}
