export const AUTHORITY = Object.freeze({
  IMMUTABLE: 0,
  ESTABLISHED: 1,
  SESSION: 2,
  MEMORY: 3,
  COMMUNITY: 4,
});

export const AUTHORITY_LABELS = [
  "Immutable canon", "Established lore", "Current session", "NPC memory", "Community speculation",
];

export const STATUS = Object.freeze({
  CONFIRMED: "CONFIRMED", PROVISIONAL: "PROVISIONAL", SPECULATION: "SPECULATION",
  UNKNOWN: "UNKNOWN", DEPRECATED: "DEPRECATED",
});

export const CHANNELS = ["dialogue", "keenchhit", "private"];
export const MILESTONES = [
  "null-zone-return", "renderer-incident-read", "harmonic-failsafe-restored",
  "origin-archive-opened", "origin-identity-read", "operator-recovery-read", "classified-investigations-accessed",
  "sealed-entry-read", "chapter-v-complete", "deep-black-witnessed",
];

export const SOURCES = {
  brief: { type: "creator", label: "Lorefinity v0.3.7.1 creator brief" },
  origins: { type: "repository", label: "Chapter V origin files and Instance Registry", path: "src/engine/chapterVEngine.js" },
  documents: { type: "repository", label: "Workstation research documents", path: "src/engine/storyEngine.js" },
  archive: { type: "repository", label: "Classified and sealed archives", path: "src/engine/archiveEngine.js" },
  nullZone: { type: "repository", label: "Null Zone recovered records", path: "src/engine/nullZoneEngine.js" },
  recovery: { type: "repository", label: "Recovery classification and final report", path: "src/engine/dreadEngine.js" },
  renderer: { type: "repository", label: "Incident 069 and Harmonic Failsafe", path: "src/engine/rendererEngine.js" },
  communications: { type: "repository", label: "Communication and intent mapping", path: "src/engine/communicationEngine.js" },
  fonts: { type: "repository", label: "Cosmic Message typography", path: "src/components/CosmicMessage.css" },
  harmonics: { type: "repository", label: "Cosmic Harmonic Protocol", path: "src/engine/cosmicHarmonicRegistry.js" },
  warnings: { type: "repository", label: "Canonical warnings and Cosmic Silence", path: "src/engine/cosmicEngine.js" },
  consequences: { type: "repository", label: "Consequence phases and authentic summons", path: "src/engine/consequenceEngine.js" },
  audio: { type: "repository", label: "Narrative and audio phase coordination", path: "src/engine/gamePhaseEngine.js" },
  horror: { type: "repository", label: "Horror Director encounter definitions", path: "src/engine/horrorDirector.js" },
  soundtrack: { type: "repository", label: "Tritonefinity arrangement and track registry", path: "src/engine/soundtrackRegistry.js" },
  corruption: { type: "repository", label: "Adaptive soundtrack scheduling", path: "src/engine/dangerSoundtrack.js" },
  services: { type: "repository", label: "Cosmic System Services", path: "src/engine/systemServices.js" },
  clock: { type: "repository", label: "Cosmic Standard Time and system events", path: "src/engine/cosmicTime.js" },
  mail: { type: "repository", label: "ConeMail research and HRNK records", path: "src/engine/mailEngine.js" },
  intranet: { type: "repository", label: "Internetfinity official content and community definitions", path: "src/engine/intranet.js" },
  forum: { type: "community", label: "Keenchhit discussion, presented as in-world testimony", path: "src/engine/intranet.js" },
  session: { type: "session", label: "Verified ConeOS state and system event records" },
  memory: { type: "memory", label: "Fictional NPC conversation memory, when supplied by a trusted store" },
};

export const source = (id, reference) => ({ id, reference });

export function permissions({ minChapter = 1, milestones = [], characters = [], visibility = "PUBLIC",
  dialogue = true, keenchhit = true, privateContext = true } = {}) {
  return { minChapter, milestones, characters, visibility, channels: { dialogue, keenchhit, private: privateContext } };
}

export function restricted(minChapter, milestones, characters, channels = {}) {
  return permissions({ minChapter, milestones, characters, visibility: "CLASSIFIED", keenchhit: false, ...channels });
}

export function record(kind, id, title, summary, provenance, options = {}) {
  return {
    kind, id, title, summary, provenance,
    authority: AUTHORITY.ESTABLISHED, status: STATUS.CONFIRMED, tags: [],
    subjects: { characters: [], institutions: [], communities: [] },
    permissions: permissions(), ...options,
  };
}
