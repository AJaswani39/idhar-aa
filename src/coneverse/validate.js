import { REGISTRY } from "./registry.js";
import { AUTHORITY, CHANNELS, MILESTONES, SOURCES, STATUS } from "./schema.js";
import { KIND_ORDER } from "./knowledge.js";

const kinds = new Set([...KIND_ORDER, "session", "memory"]);
const sourceTypes = {
  [AUTHORITY.IMMUTABLE]: ["creator", "repository"],
  [AUTHORITY.ESTABLISHED]: ["creator", "repository"],
  [AUTHORITY.SESSION]: ["session"],
  [AUTHORITY.MEMORY]: ["memory"],
  [AUTHORITY.COMMUNITY]: ["community"],
};
const string = (value) => typeof value === "string" && Boolean(value.trim());
const stringList = (value) => Array.isArray(value) && value.every(string);
const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const approved = new Map(REGISTRY.map((item) => [item.id, item]));

function stableJson(record) {
  return JSON.stringify(record, (_, value) => value && typeof value === "object" && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b))) : value);
}

export function validateRegistry(records = REGISTRY) {
  const issues = [];
  const add = (code, id, message, severity = "error") => issues.push({ code, id, message, severity });
  if (!Array.isArray(records)) {
    add("INVALID_REGISTRY", null, "Registry must be an array of records.");
    return issues;
  }
  const byId = new Map();
  const claims = new Map();

  for (const item of records) {
    const id = item?.id;
    if (!idPattern.test(id ?? "") || !kinds.has(item?.kind) || !string(item?.title) || !string(item?.summary) ||
      !stringList(item?.tags)) add("MISSING_FIELDS", id, "A stable ID, kind, title, summary and tags are required.");
    if (!item || typeof item !== "object") continue;
    if (byId.has(id)) add("DUPLICATE_ID", id, "Record ID is already in use.");
    else if (string(id)) byId.set(id, item);

    const allowedSources = Number.isInteger(item.authority) ? sourceTypes[item.authority] : undefined;
    if (!Array.isArray(allowedSources) || !Number.isInteger(item.authority) ||
      !Object.values(STATUS).includes(item.status) ||
      (item.authority === AUTHORITY.COMMUNITY && ![STATUS.SPECULATION, STATUS.UNKNOWN, STATUS.DEPRECATED].includes(item.status)) ||
      (item.status === STATUS.SPECULATION && item.authority !== AUTHORITY.COMMUNITY) ||
      (item.authority === AUTHORITY.SESSION && item.kind !== "session") ||
      (item.authority === AUTHORITY.MEMORY && item.kind !== "memory")) {
      add("AUTHORITY_CONFLICT", id, "Authority, status and record kind disagree.");
    }

    const provenance = Array.isArray(item.provenance) ? item.provenance : [];
    const supported = provenance.length > 0 && provenance.every((entry) => entry &&
      Object.hasOwn(SOURCES, entry.id) && string(entry.reference));
    if (!supported) add("UNSUPPORTED_CLAIM", id, "A registered origin and source reference are required.");
    else if (!provenance.every(({ id: origin }) => allowedSources?.includes(SOURCES[origin].type))) {
      add("AUTHORITY_CONFLICT", id, "This provenance cannot support the requested authority level.");
    }

    if (item.status === STATUS.CONFIRMED && item.authority <= AUTHORITY.ESTABLISHED) {
      const baseline = approved.get(id);
      if (item !== baseline && (!baseline || stableJson(item) !== stableJson(baseline))) {
        add("UNAPPROVED_CANON", id, "Confirmed claims must match the creator-reviewed, versioned registry.");
      }
    }

    const p = item.permissions;
    if (!p || !stringList(p.characters) || !Array.isArray(p.milestones) ||
      !["PUBLIC", "CLASSIFIED"].includes(p.visibility) || !p.channels ||
      CHANNELS.some((channel) => typeof p.channels[channel] !== "boolean") ||
      (p.visibility === "CLASSIFIED" && (!p.characters.length || p.channels.keenchhit))) {
      add("MISSING_PERMISSIONS", id, "Explicit channels and visibility are required. Classified records require named actors and cannot appear on Keenchhit.");
    }
    if (p && (!Number.isInteger(p.minChapter) || p.minChapter < 1 || p.minChapter > 5 ||
      !Array.isArray(p.milestones) || p.milestones.some((milestone) => !MILESTONES.includes(milestone)))) {
      add("INVALID_DISCLOSURE", id, "Chapter or narrative milestone is invalid.");
    }

    if (item.claim) {
      const { key, value } = item.claim;
      if (!string(key) || !(string(value) || typeof value === "boolean" || Number.isFinite(value))) {
        add("INVALID_CLAIM", id, "Comparable claims must have a key and a scalar value.");
      } else {
        claims.set(key, [...(claims.get(key) ?? []), item]);
      }
    }
  }

  function references(id, values, kind) {
    if (!stringList(values)) {
      add("INVALID_REFERENCE", id, "A list of " + kind + " IDs is required.");
      return;
    }
    for (const ref of values) {
      if (byId.get(ref)?.kind !== kind) add("INVALID_REFERENCE", id, "Unknown " + kind + " reference " + ref + ".");
    }
  }

  for (const item of byId.values()) {
    const { id, subjects, profile, community } = item;
    references(id, subjects?.characters, "character");
    references(id, subjects?.institutions, "institution");
    references(id, subjects?.communities, "community");
    if (item.permissions) references(id, item.permissions.characters, "character");
    if (item.kind === "character") {
      if (!profile || ["aliases", "personality", "speech", "visual", "expertise", "knowledge", "tendencies", "restrictions", "dialogue"]
        .some((field) => !stringList(profile?.[field])) ||
        !(profile.age === null || Number.isInteger(profile.age) && profile.age >= 0) ||
        !(profile.username === null || string(profile.username)) ||
        !(profile.occupation === null || string(profile.occupation)) || !Array.isArray(profile.relationships)) {
        add("MISSING_FIELDS", id, "Character profile is incomplete.");
      }
      references(id, profile?.institutions, "institution");
      references(id, profile?.incidents, "history");
      for (const relationship of Array.isArray(profile?.relationships) ? profile.relationships : []) {
        if (!string(relationship?.role) || !(string(relationship?.character) || string(relationship?.label))) {
          add("INVALID_REFERENCE", id, "Relationship requires a target and role.");
          continue;
        }
        if (relationship.character) references(id, [relationship.character], "character");
        if (relationship.knowledgeId && !byId.has(relationship.knowledgeId)) {
          add("INVALID_REFERENCE", id, "Unknown relationship disclosure " + relationship.knowledgeId + ".");
        }
      }
    }
    if (item.kind === "community" && (!string(community?.name) || !string(community?.tone) ||
      ["topics", "rules", "terms", "contributors", "moderators", "categories"].some((field) => !stringList(community?.[field])) ||
      community?.knowledgeScope?.channel !== "keenchhit" || !stringList(community?.knowledgeScope?.subjects))) {
      add("MISSING_FIELDS", id, "Community profile is incomplete.");
    }
  }

  for (const [key, entries] of claims) {
    const established = entries.filter((item) => item.status === STATUS.CONFIRMED && item.authority <= AUTHORITY.ESTABLISHED)
      .sort((a, b) => a.authority - b.authority);
    const primary = established[0];
    if (!primary) continue;
    for (const other of entries) {
      if (other === primary || other.claim.value === primary.claim.value || other.status === STATUS.DEPRECATED) continue;
      const authoritative = established.includes(other);
      add(authoritative ? "CANON_CONTRADICTION" : "LOWER_AUTHORITY_CONFLICT", other.id,
        "Claim " + key + " conflicts with " + primary.id + " (level " + primary.authority + ").",
        authoritative ? "error" : "warning");
    }
  }
  return issues;
}
