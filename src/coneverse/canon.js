import { COSMIC_HARMONICS } from "../engine/cosmicHarmonicRegistry.js";
import { INTENTION_HARMONICS, describeRegister } from "../engine/communicationEngine.js";
import { COSMIC_WARNINGS } from "../engine/cosmicEngine.js";
import { INSTANCE_RECORDS, ORIGIN_RECORDS } from "../engine/chapterVEngine.js";
import { AUTHORITY, STATUS, permissions, record, restricted, source } from "./schema.js";

const p = permissions;
const principal = ["instance-0", "operator-002"];
const investigators = ["daapu", "ranawaka", ...principal];
const rootArchive = p({ minChapter: 5, milestones: ["origin-archive-opened"], keenchhit: false });
const cosmology = (id, title, summary, provenance, options = {}) => record("knowledge", id, title, summary, provenance, {
  authority: AUTHORITY.IMMUTABLE,
  tags: ["cosmology", "Cosmic Network", "connections"], core: true, ...options,
});

export const FOUNDATIONS = [
  cosmology("cosmic-name", "Cosmic Network", "Cosmic Network is the canonical network name.",
    [source("brief", "Core cosmology"), source("origins", "foundation")], { claim: { key: "network.name", value: "Cosmic Network" } }),
  cosmology("network-associations", "Jaan and betu associations", "The Cosmic Network connects Jaans and their associated betus.",
    [source("origins", "foundation and protocol")], { permissions: rootArchive }),
  cosmology("instance-identity", "Instance 0 identity", "Instance 0 is Indrāṇī, also known as Mummy Jaan, and founded the Cosmic Network.",
    [source("origins", "identity and foundation"), source("brief", "Core cosmology")], {
      claim: { key: "instance-0.identity", value: "Indrāṇī" },
      subjects: { characters: principal, institutions: ["cosmic-network"], communities: [] },
      permissions: restricted(5, ["origin-identity-read"], principal),
    }),
  cosmology("manifestation-interface", "Manifestation interface",
    "mummyjaan.exe provides manifestation and communication for Instance 0. The underlying association remains separate.",
    [source("documents", "network and incident001"), source("intranet", "keenchhit.cone/t/terminate"), source("origins", "identity")], {
      claim: { key: "mummyjaan.exe.role", value: "manifestation interface" },
      permissions: p({ minChapter: 2 }), tags: ["technology", "cosmology", "manifestations", "mummyjaan.exe"],
    }),
  cosmology("independent-network", "Network independence",
    "The Cosmic Network can operate independently of conventional computing infrastructure. A workstation connection and the operator association can have different states.",
    [source("documents", "Network Analysis"), source("origins", "manifestation and protocol")], { permissions: rootArchive }),
  cosmology("relationship-functions", "Distinct maternal functions",
    "Affection, guidance, protection, correction and discipline are distinct. A connection itself carries no judgment of the operator's behavior.",
    [source("origins", "protocol"), source("brief", "Core cosmology")], { permissions: rootArchive }),
  cosmology("other-jaans", "Other registered Jaan instances",
    "Instances " + INSTANCE_RECORDS.filter(({ id }) => !["0", "operator"].includes(id)).map(({ id }) => id).join(", ") +
      " are registered. Their identities, functions and capabilities are unspecified.",
    [source("origins", "registry and INSTANCE_RECORDS")], { permissions: rootArchive }),
  cosmology("operator-association", "Recovery Operator association", "A workstation can lose access to the manifestation interface while its operator remains associated.",
    [source("origins", "manifestation"), source("recovery", "recovery-classification")], {
      permissions: restricted(5, ["origin-archive-opened"], principal),
    }),
  record("knowledge", "daapu-personal-jaan", "Daapu's personal Jaan",
    "Instance 0 took Daapu in when he did not have a personal Jaan.", [source("brief", "Inspector Daapu profile")], {
      tags: ["Daapu", "relationships", "Instance 0"], subjects: { characters: ["daapu", ...principal], institutions: ["hrnk"], communities: [] },
      permissions: restricted(5, ["origin-identity-read"], ["daapu", ...principal]),
    }),
];

const fontRows = [
  ["betu", "Betu lowercase", "Small green lowercase. Interpret tone alongside intent and harmonic evidence.", 1],
  ["cosmic", "Elevated attention", "Yellow lowercase register marking elevated attention without a fixed intent.", 2],
  ["exasperation", "Exasperation", "Larger orange lowercase. A warning may be audible independently of typography.", 2],
  ["betu-caps", "Betu Caps Lock", "Bold purple uppercase defined by the renderer.", 3],
  ["cosmic-caps", "COSMIC CAPS LOCK", "Enormous, authoritative red uppercase.", 3],
  ["vengeance", "Tiny Vengeance", "Extremely small dark-red lowercase. A renderer failure can produce this appearance for affectionate intent.", 3, "renderer-incident-read"],
  ["deep-black", "Deep Black Cosmic Silence", "Absolute black proportional extrusion on neutral contrast, preserving supplied case and weight. Reserved for Absolute Vengeance and cosmic thappad.", 5, "deep-black-witnessed"],
  ["silver-caps", "Silver Caps Lock", "Bold silver uppercase defined by the renderer. Any additional canonical semantics remain unspecified.", 3],
  ["sadness", "Cosmic Sadness", "Small muted-blue lowercase defined by the renderer.", 3],
];

const fonts = fontRows.map(([register, title, summary, minChapter, milestone]) => record("font", "font-" + register, title, summary,
  [source("fonts", "COSMIC_REGISTERS." + register), source("communications", "describeRegister")], {
    tags: ["typography", "register", register],
    permissions: milestone ? restricted(minChapter, [milestone], investigators) : p({ minChapter }),
    reference: { register, runtimeLabel: describeRegister(register) },
  }));

const harmonicGates = {
  NORMAL_CONNECTION: 1, MAJOR_NINTH: 1, SIX_NINE: 1, MINOR_NINTH: 2, MINOR_ELEVENTH: 2,
  MAJOR_SHARP_ELEVEN: 2, SANCTUARY: 2,
};

const harmonics = Object.values(COSMIC_HARMONICS).map((entry) => {
  const isVoid = entry.id.startsWith("VOID_");
  const advanced = entry.priority >= 3 || /^(DOMINANT|TRITONE|DOUBLE|TRIPLE|ASCENDING|PETRUSHKA|MAJOR_OVER_DB)/.test(entry.id);
  const access = isVoid ? restricted(5, ["deep-black-witnessed"], principal, { dialogue: false }) :
    advanced ? restricted(5, ["chapter-v-complete"], investigators) : p({ minChapter: harmonicGates[entry.id] ?? 3 });
  return record("harmonic", "harmonic-" + entry.id.toLowerCase().replaceAll("_", "-"), entry.name, entry.meaning,
    [source("harmonics", entry.id)], {
      tags: ["harmonics", "protocol", "music", ...entry.pitchClasses, entry.id],
      status: entry.designation === "canonical" ? STATUS.CONFIRMED : STATUS.PROVISIONAL,
      permissions: access,
      reference: { harmonicId: entry.id, designation: entry.designation, noteSpellings: entry.voicings.map((notes) => [...notes]),
        classification: entry.playback, intentions: Object.keys(INTENTION_HARMONICS).filter((key) => INTENTION_HARMONICS[key] === entry.id) },
      claim: { key: "harmonic." + entry.id + ".meaning", value: entry.meaning },
    });
});

export const PROTOCOL = [
  ...fonts,
  record("font", "betu-bas", "BETU BAS", "The existing BETU. BAS. warning uses the COSMIC CAPS LOCK register.",
    [source("warnings", "COSMIC_WARNINGS.COSMIC_CAPS_LOCK"), source("fonts", "COSMIC_REGISTERS.cosmic-caps")], {
      tags: ["typography", "warnings"], permissions: p({ minChapter: 3 }),
      reference: { register: COSMIC_WARNINGS.COSMIC_CAPS_LOCK.renderedRegister },
    }),
  record("knowledge", "contextual-idhar-aa", "Interpreting idhar aa",
    "The phrase idhar aa can carry affectionate intent or occur in a genuine punishment sequence. Context, typography, harmony and intent determine its role.",
    [source("renderer", "Incident 069 and FAILED_CALL"), source("consequences", "VENGEANCE_CALL"), source("communications", "verifyCommunication")], {
      tags: ["typography", "harmonics", "idhar aa"], permissions: restricted(3, ["renderer-incident-read"], investigators),
    }),
  record("knowledge", "soundtrack-vs-protocol", "Soundtrack and live communication",
    "Tritonefinity's musical dissonance belongs to the score. Only the game's canonical communication system authenticates a cosmic message. The Void Bell belongs to the consequence prelude.",
    [source("soundtrack", "Tritonefinity"), source("harmonics", "VOID_BELL"), source("audio", "getRunAudioContext")], {
      tags: ["Tritonefinity", "music", "harmonics"], permissions: p({ minChapter: 5, milestones: ["deep-black-witnessed"], keenchhit: false }),
    }),
  record("knowledge", "music-is-not-a-command", "Instrumental dissonance and warnings",
    "A score's instrumental dissonance does not authenticate a cosmic communication.",
    [source("soundtrack", "Tritonefinity"), source("communications", "verifyCommunication")], {
      tags: ["Tritonefinity", "music", "harmonics"], permissions: p({ minChapter: 2 }),
    }),
  ...harmonics,
];

export const ORIGIN_REFERENCES = Object.fromEntries(ORIGIN_RECORDS.map(({ id, name }) => [id, name]));
