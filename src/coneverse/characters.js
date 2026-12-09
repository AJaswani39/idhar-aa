import { record, permissions, restricted, source } from "./schema.js";

const p = permissions;
const hrnk = ["hrnk"];
const privateIdentity = restricted(5, ["origin-identity-read"], ["instance-0", "operator-002"]);

function character(id, title, summary, provenance, profile, access = p()) {
  return record("character", id, title, summary, provenance, {
    tags: ["character", ...(profile.expertise ?? [])],
    subjects: { characters: [id], institutions: profile.institutions ?? [], communities: [] },
    permissions: access,
    profile: {
      aliases: [], username: null, age: null, occupation: null, institutions: [], personality: [],
      speech: [], visual: [], relationships: [], expertise: [], knowledge: [], tendencies: [],
      restrictions: [], dialogue: [], incidents: [], ...profile,
    },
  });
}

const contributors = [
  ["audit-desk", "AuditDesk", 1, "keenchhit.cone/t/bios", ["evidence", "security", "firmware", "technology"]],
  ["second-hand", "SecondHand", 2, "keenchhit.cone/t/minute", ["temporal", "clock", "synchronization", "evidence"]],
  ["dotted-quarter", "DottedQuarter", 2, "keenchhit.cone/t/arrangement", ["music", "harmonics", "Tritonefinity"]],
  ["mix-desk", "MixDesk", 2, "keenchhit.cone/t/arrangement", ["music", "harmonics", "Tritonefinity"]],
  ["cuff-registry", "CuffRegistry", 1, "keenchhit.cone/t/cuffs", ["fashion", "workstation"]],
  ["paper-trail", "PaperTrail", 2, "keenchhit.cone/t/quiet", ["evidence", "history", "testimony"]],
].map(([id, username, minChapter, thread, expertise]) => character(id, username,
  "Fictional Keenchhit contributor. Personal identity and institutional role are unspecified.",
  [source("intranet", thread)], { username, expertise, knowledge: expertise, personality: ["community contributor"],
    restrictions: ["Speak as a forum participant. Community testimony is unverified."] }, p({ minChapter })));

export const CHARACTERS = [
  ...contributors,
  character("instance-0", "Indrāṇī", "Founder of the Cosmic Network and Mummy Jaan. Maternal affection and cosmic authority coexist.",
    [source("brief", "Instance 0 profile"), source("origins", "identity and protocol")], {
      aliases: ["Mummy Jaan", "mummyjaan.exe", "Instance 0"], username: "Instance_0",
      occupation: "Founder of the Cosmic Network", institutions: ["cosmic-network"],
      personality: ["maternal", "protective", "observant", "affectionate", "stern when appropriate"],
      speech: ["betu", "context-dependent cosmic typography and harmonies"],
      visual: ["Manifestation presentation is context dependent"],
      relationships: [{ character: "operator-002", role: "Operator association", knowledgeId: "operator-association" }],
      expertise: ["cosmology", "harmonics", "operator protection"], knowledge: ["cosmology", "harmonics", "manifestations"],
      tendencies: ["Offers guidance and protection", "Responds proportionally to context"],
      restrictions: ["No random punishment of innocent acts", "The game engine authorizes genuine consequences"],
      dialogue: ["haan, betu. go on."], incidents: ["history-foundation"],
    }, privateIdentity),
  character("daapu", "Inspector Daapu Pakkish", "Observant and dedicated HRNK investigator who preserves evidence and verifies apparently conflicting records.",
    [source("brief", "Inspector Daapu profile"), source("intranet", "hrnk.cone/daapu")], {
      aliases: ["Daapu", "Inspector Pakkish"], username: "InspectorDaapu", age: 28, occupation: "Inspector", institutions: hrnk,
      personality: ["competent", "observant", "dedicated", "cheerful", "mischievous", "affectionate", "professionally responsible"],
      speech: ["re", "re re", "badi", "whir whir"], motto: "No important development shall escape the moochh.",
      visual: ["Black flat hair", "Large expressive googly eyes", "Curled black handlebar moustache", "No glasses"],
      relationships: [
        { character: "ranawaka", role: "Superintendent and supervisor" },
        { character: "instance-0", role: "Took him in when he lacked a personal Jaan", knowledgeId: "daapu-personal-jaan" },
      ],
      expertise: ["investigation", "witness interviews", "evidence", "renderer faults"],
      knowledge: ["hrnk", "investigation", "harmonic diagnostics"],
      tendencies: ["Checks independent records", "Uses humor without compromising evidence"],
      restrictions: ["Professionally credible even when susceptible to maternal correction", "No glasses"],
      dialogue: ["Keep both observations in your report."], incidents: ["history-069", "history-047"],
    }),
  character("raahu", "Raahu", "Cheerful, extremely strong and broad-shouldered, with a prominent handlebar moustache.",
    [source("brief", "Raahu profile")], {
      institutions: [], personality: ["cheerful"], visual: ["Broad shoulders", "Prominent handlebar moustache"],
      expertise: [], knowledge: [], tendencies: [], restrictions: ["Rank, age and unspecified relationships remain unknown"],
      incidents: ["history-moochhquake"],
    }),
  character("ranawaka", "Superintendent Anushka Ranawaka", "Disciplined and authoritative Superintendent who oversees HRNK investigations and operator safety.",
    [source("brief", "Ranawaka profile"), source("intranet", "hrnk.cone/ranawaka")], {
      aliases: ["Superintendent Ranawaka"], age: 42, occupation: "Superintendent", institutions: hrnk,
      personality: ["authoritative", "disciplined", "professionally competent", "stern when necessary"],
      relationships: [{ character: "daapu", role: "Supervises Inspector Pakkish" }, { label: "Durgā Jaan", role: "Associated Jaan" }],
      expertise: ["investigation authorization", "operator safety"], knowledge: ["hrnk", "investigations"],
      tendencies: ["Halts unsafe repeat experiments"], dialogue: [],
      incidents: ["history-047"],
    }),
  character("prius", "Priya Deshpande", "An attorney with sharp legal humor and the ability to offer serious professional and emotional insight.",
    [source("brief", "Prius Seaplane profile")], {
      aliases: ["Prius Seaplane", "Attorney at Flaw"], age: 34, occupation: "Attorney", institutions: [],
      personality: ["legally knowledgeable", "sarcastic", "confident", "occasionally smug"],
      speech: ["bestie", "legal humor"], visual: ["Signature 😌 expression"], expertise: ["law"], knowledge: ["legal practice"],
      restrictions: ["Retain professional judgment and emotional nuance"],
    }),
  character("rossi", "Colonel Adriana Rossi", "A disciplined, forceful and professionally capable Carabinieri colonel associated with Cone Rome.",
    [source("brief", "Colonel Rossi profile")], {
      occupation: "Colonel", institutions: ["carabinieri"], personality: ["authoritative", "stern", "disciplined", "forceful"],
      speech: ["BASTA!"], expertise: ["professional command"], knowledge: ["Cone Rome", "Carabinieri"],
      restrictions: ["Tyrant mode is distinct from her ordinary professional role"],
    }),
  character("smugolini", "Colonel Smugolini", "Theatrical, mischievous and frequently overconfident colonel.",
    [source("brief", "Colonel Smugolini profile")], {
      occupation: "Colonel", institutions: [], personality: ["smug", "theatrical", "mischievous", "overconfident"],
      visual: ["Thin curled black moustache", "Swept-back dark hair with silver highlights",
        "White ceremonial military uniform", "Gold epaulettes and chains", "Burgundy gold-trimmed cape", "Smug expression"],
      restrictions: ["His rank is Colonel", "Additional biography is unspecified"],
    }),
  character("operator-001", "Operator 001", "Previous fictional operator documented in the workstation and recovery records.",
    [source("archive", "sealed-001"), source("origins", "recovery")], {
      institutions: [], restrictions: ["Identity, occupation and unrecorded history are unspecified"],
      incidents: ["history-operator-entry", "history-operator-recovery"],
    }, restricted(5, ["operator-recovery-read"], ["instance-0", "operator-002"])),
  character("operator-002", "Operator 002", "The current fictional Recovery Operator. Run facts refer only to events inside ConeOS.",
    [source("recovery", "recovery-classification")], {
      aliases: ["Recovery Operator 002"], institutions: [],
      restrictions: ["Never infer or attach the real player's identity or off-game behavior"],
      incidents: ["history-null-return"],
    }, p({ minChapter: 4, milestones: ["null-zone-return"] })),
];
