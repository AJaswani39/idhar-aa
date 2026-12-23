import { INCIDENT_REPORT } from "../engine/rendererEngine.js";
import { SEALED_DOCUMENT } from "../engine/archiveEngine.js";
import { HORROR_EVENTS } from "../engine/horrorDirector.js";
import { ORIGIN_REFERENCES } from "./canon.js";
import { STATUS, permissions, record, restricted, source } from "./schema.js";

const investigators = ["daapu", "ranawaka", "instance-0", "operator-002"];
const principal = ["instance-0", "operator-002"];
const p = permissions;
const historical = (id, title, summary, refs, tags, access, characters = [], institutions = []) =>
  record("history", id, title, summary, refs, {
    tags, permissions: access,
    subjects: { characters, institutions, communities: [] },
  });

export const HISTORY = [
  historical("history-foundation", "Founding of the Cosmic Network", "The origin archive attributes the foundation to Instance 0. No founding date is provided.",
    [source("origins", ORIGIN_REFERENCES.foundation)], ["origins", "cosmology"], restricted(5, ["origin-identity-read"], principal), ["instance-0"], ["cosmic-network"]),
  historical("history-network-experiments", "Workstation isolation trials", "Research records report that disconnecting external links left Instance 0 connected.",
    [source("documents", "network")], ["isolation", "network experiments"], p()),
  historical("history-manifestation", "Historical manifestation", "Incident Report 001 records an unidentified process appearing at 03:17 without a recorded installation.",
    [source("documents", "incident001")], ["manifestation", "history"], p()),
  historical("history-null-experiment", "Null Zone Experiment 003", "The classified archive documents an isolation experiment and renewed detection of a connection.",
    [source("archive", "null-zone"), source("nullZone", "NULL_ZONE_RECORDS")], ["Null Zone", "isolation"], restricted(4, ["null-zone-return"], principal)),
  historical("history-null-return", "Endpoint reclassification", "The recovery system identifies the current fictional endpoint as Recovery Operator 002 after isolation.",
    [source("recovery", "DREAD_EVENTS.RECOVERY")], ["Null Zone", "Operator 002"], p({ minChapter: 4, milestones: ["null-zone-return"], keenchhit: false }),
    ["operator-002"]),
  historical("history-069", "Incident 069", "Daapu received an affectionate call shown in the Vengeance register. The report identifies a renderer failure and calls for a separate harmonic verification channel.",
    [source("renderer", INCIDENT_REPORT.id)], ["typography", "renderer", "investigation", "harmonics"], restricted(3, ["renderer-incident-read"], investigators),
    ["daapu"], ["hrnk"]),
  historical("history-failsafe", "Harmonic Failsafe", "A successful restoration verifies the harmonic evidence and acknowledges the live warning before returning the renderer to operation.",
    [source("renderer", "canRestoreRenderer and FAILSAFE_SCENES")], ["Harmonic Failsafe", "renderer", "diagnostics"], restricted(4, ["harmonic-failsafe-restored"], investigators)),
  historical("history-047", "Historical HRNK case 047", "The archived account records a disciplinary incident involving Daapu. Superintendent Ranawaka declined further experiments.",
    [source("archive", "keenchh-047"), source("intranet", "archives.cone/047")], ["HRNK", "Keenchh", "investigation"],
    restricted(3, ["classified-investigations-accessed"], investigators), ["daapu", "ranawaka"], ["hrnk"]),
  historical("history-operator-entry", "Operator 001 final entry", "The sealed entry recounts the former operator's experience of workstation isolation and summoning.",
    [source("archive", SEALED_DOCUMENT.id)], ["Operator 001", "isolation"], restricted(5, ["sealed-entry-read"], principal), ["operator-001"]),
  historical("history-operator-recovery", "Operator 001 recovery", "The recovered record reports successful recovery. Physical condition was stable, emotional recovery was ongoing, privileges were revoked, and the cosmic connection remained active.",
    [source("origins", ORIGIN_REFERENCES.recovery)], ["Operator 001", "recovery"], restricted(5, ["operator-recovery-read"], principal), ["operator-001"]),
  historical("history-moochhquake", "Moochhquake association", "Raahu is associated with the Moochhquake. Its date, outcome and causal details are unspecified.",
    [source("brief", "Raahu profile and historical registry")], ["Raahu", "Moochhquake"], p(), ["raahu"]),
];

const terms = [
  ["keenchh", "Keenchh", "A broad discipline-related term. The available source material does not establish a complete cross-setting definition.", "brief", "Keenchh taxonomy", 1, null, STATUS.PROVISIONAL],
  ["cosmic-kaan-keenchh", "Cosmic Kaan Keenchh", "A form of cosmic discipline named and documented in Incident 047.", "archive", "keenchh-047", 3, "classified-investigations-accessed"],
  ["digital-kaan-keenchh", HORROR_EVENTS.keenchh.label, "A fictional Horror Director encounter. Do not equate its gameplay presentation with every account of Cosmic Kaan Keenchh.", "horror", "HORROR_EVENTS.keenchh", 3],
  ["keenchhfinity", "Keenchhfinity", "A named term with incomplete mechanics and taxonomy.", "brief", "Keenchh taxonomy", 1, null, STATUS.UNKNOWN],
  ["death-gate", "Death Gate", "A deterministic narrative threshold that authorizes the canonical consequence sequence.", "audio", "reduceGamePhase and COSMIC_SILENCE", 5, "deep-black-witnessed"],
  ["cosmic-vengeance", "Cosmic Vengeance", "A consequence phase distinct from the rendered Tiny Vengeance style, which can appear through a rendering failure.", "consequences", "VENGEANCE_CALL", 5, "deep-black-witnessed"],
  ["cosmic-silence", "Cosmic Silence", "An actual narrative consequence state with priority over ordinary music, atmospheric audio and applications.", "audio", "getRunAudioContext", 5, "deep-black-witnessed"],
  ["deep-black", "Deep Black", "A distinct consequence presentation with its established prelude, silence and absolute black summons and automatic cosmic thappad.", "consequences", "DEEP_BLACK_CALL", 5, "deep-black-witnessed"],
  ["athz", "ATHZ", "Expansion and exact definition unspecified. Its mathematical or practical scope requires creator confirmation.", "brief", "Keenchh taxonomy", 1, null, STATUS.UNKNOWN],
  ["ahz", "AHZ", "Expansion and exact definition unspecified. Its mathematical or practical scope requires creator confirmation.", "brief", "Keenchh taxonomy", 1, null, STATUS.UNKNOWN],
  ["phz", "PHZ", "Expansion and exact definition unspecified. Its behavioral scope requires creator confirmation.", "brief", "Keenchh taxonomy", 1, null, STATUS.UNKNOWN],
  ["tritonefinity", "Tritonefinity", "A 12/8 soundtrack with chromatically ascending tritones and an adaptive pursuit arrangement. Its score is distinct from live harmonic authority.", "soundtrack", "Tritonefinity track", 2],
];

export const TERMS = terms.map(([id, title, summary, origin, reference, chapter, milestone, status]) =>
  record("term", "term-" + id, title, summary, [source(origin, reference)], {
    tags: ["terminology", title], status: status ?? STATUS.CONFIRMED,
    permissions: milestone ? restricted(chapter, [milestone], investigators, { dialogue: false }) : p({ minChapter: chapter }),
  }));
