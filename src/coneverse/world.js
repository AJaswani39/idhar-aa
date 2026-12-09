import { COMMUNITIES } from "../engine/intranet.js";
import { AUTHORITY, STATUS, permissions, record, source } from "./schema.js";

const world = [
  ["institution", "hrnk", "HRNK", "Investigates workstation incidents, verifies evidence and issues public safety guidance.", "intranet", "hrnk.cone",
    ["investigation", "public safety"], ["daapu", "ranawaka"]],
  ["institution", "research-administration", "Research Administration", "The research organization issues recovery assignments and maintains official research records.", "mail", "welcome",
    ["research", "workstation recovery"], []],
  ["institution", "cosmic-network", "Cosmic Network", "Connects Jaans with their associated betus.", "origins", "protocol",
    ["connections", "cosmology"], []],
  ["institution", "security-center", "Cosmic Security Center", "Reports authorized presences and audits fictional workstation protections.", "services", "Security Center state",
    ["security", "manifestations"], []],
  ["institution", "temporal-authority", "Cosmic Time Authority", "Maintains fictional CST records and issues temporal synchronization advisories.", "intranet", "temporal.cone",
    ["time", "synchronization"], []],
  ["institution", "keenchhit", "Keenchhit", "A fictional discussion platform. Individual posts represent their speakers' viewpoints.", "intranet", "COMMUNITIES and threads",
    ["discussion", "social"], []],
  ["institution", "carabinieri", "Carabinieri", "Colonel Rossi's institution in the Coneverse setting. Additional organizational details are unspecified.", "brief", "Colonel Rossi profile",
    ["Cone Rome", "command"], ["rossi"]],
  ["location", "cone-city", "Cone City", "Named Coneverse location. Geography and institutional boundaries are unspecified.", "brief", "Institutional and location registry",
    ["location"], []],
  ["location", "cone-rome", "Cone Rome", "Coneverse setting associated with Colonel Rossi and the Carabinieri.", "brief", "Colonel Rossi profile",
    ["location", "Carabinieri"], ["rossi"]],
].map(([kind, id, title, summary, origin, reference, tags, characters]) =>
  record(kind, id, title, summary, [source(origin, reference)], {
    tags, subjects: { characters, institutions: kind === "institution" ? [id] : id === "cone-rome" ? ["carabinieri"] : [], communities: [] },
  }));

const communityDetails = [
  ["ConeOS", ["technical support", "workstations"], "Practical and courteous", ["Keep troubleshooting fictional and reversible.", "Distinguish a process from an endpoint."],
    ["CST", "firmware", "mummyjaan.exe"], ["workstation operators", "support regulars"], ["support moderator"], ["technology", "investigation"]],
  ["badibetus", ["regret", "reconciliation"], "Self-deprecating and affectionate", ["Describe your own choices.", "Do not encourage retaliation or guess what consequence follows."],
    ["betu", "apology", "BIOS"], ["operators telling personal stories"], ["community moderator"], ["relationships", "behavior"]],
  ["CosmicHorror", ["manifestations", "evidence"], "Unsettling and curious", ["Separate observation from interpretation.", "Respect uncertainty."],
    ["authorized presence", "Event Viewer"], ["witnesses", "skeptical regulars"], ["evidence moderator"], ["manifestations", "security"]],
  ["KeenchhSurvivors", ["disciplinary incidents", "aftermath"], "Reflective and supportive", ["Respect gaps in testimony.", "Avoid competitive provocation."],
    ["Keenchh", "incident report"], ["fictional witnesses"], ["support moderator"], ["discipline", "history"]],
  ["Tritonefinity", ["arrangement", "pursuit"], "Musically precise", ["Describe what is audible.", "Do not infer hidden danger thresholds or treat music as a command."],
    ["12/8", "dominant 7b9", "tritone"], ["listeners", "musicians"], ["music moderator"], ["music", "harmonics"]],
  ["LorealTheory", ["speculation", "conspiracy theories"], "Playful and skeptical", ["Label theories and jokes.", "A repeated rumor remains unverified."],
    ["theory", "wallpaper"], ["theorists", "skeptics"], ["speculation moderator"], ["theory", "evidence"]],
  ["AskDaapu", ["investigative practice", "witness reports"], "Professional with dry humor", ["Attribute official guidance.", "Preserve evidence and identify uncertainty."],
    ["moochh", "Harmonic Failsafe", "diagnostics"], ["InspectorDaapu", "witnesses"], ["professional answers moderator"], ["investigation", "harmonics"]],
  ["CosmicTime", ["clock anomalies", "synchronization"], "Methodical and occasionally uncanny", ["Record order of observation.", "Keep the original timestamps."],
    ["CST", "03:69:420", "epoch"], ["maintenance readers", "clock witnesses"], ["timestamp moderator"], ["time", "history"]],
  ["ConeFashion", ["fashion", "workstation clothing"], "Light and practical", ["Keep advice about fictional fashion.", "Anecdotes do not establish canon."],
    ["cuffs", "late shift"], ["fashion regulars"], ["community moderator"], ["fashion"]],
];

export const COMMUNITY_RECORDS = communityDetails.map(([name, topics, tone, rules, terms, contributors, moderators, categories]) =>
  record("community", name.toLowerCase(), "r/" + name, COMMUNITIES[name], [
    source("intranet", "COMMUNITIES." + name), source("brief", "Keenchhit community registry"),
  ], {
    tags: topics, subjects: { characters: name === "AskDaapu" ? ["daapu"] : [], institutions: ["keenchhit"], communities: [name.toLowerCase()] },
    community: { name, topics, tone, rules, terms, contributors, moderators, categories,
      knowledgeScope: { visibility: "PUBLIC", channel: "keenchhit", subjects: [...topics, ...categories] } },
  }));

export const WORLD = [
  ...world,
  ...COMMUNITY_RECORDS,
  record("knowledge", "wallpaper-reflection-theory", "Wallpaper reflection theory",
    "A Keenchhit participant speculates that a repeated wallpaper reflection was deliberate. The thread does not verify the claim.",
    [source("forum", "keenchhit.cone/t/mirror")], {
      authority: AUTHORITY.COMMUNITY, status: STATUS.SPECULATION, tags: ["wallpaper", "speculation"],
      subjects: { characters: [], institutions: ["keenchhit"], communities: ["lorealtheory"] },
      permissions: permissions({ dialogue: false, privateContext: false }),
    }),
];
