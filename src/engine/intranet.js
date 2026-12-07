import { COSMIC_HARMONICS } from "./cosmicHarmonicRegistry.js";
import { DOCUMENTS } from "./storyEngine.js";
import { INCIDENT_REPORT } from "./rendererEngine.js";
import { SEALED_DOCUMENT } from "./archiveEngine.js";

export const HOME = "search.cone";
export const SITES = [
  [HOME, "ConeSearch", "Search the local intranet"],
  ["research.cone", "Cosmic Network Research", "Papers, working notes and personnel"],
  ["hrnk.cone", "HRNK", "Institutional notices and investigations"],
  ["keenchhit.cone", "Keenchhit", "Community discussions"],
  ["archives.cone", "Incident Archives", "Historical records and selected case files"],
  ["harmonics.cone", "Harmonic Reference", "Cosmic Harmonic Protocol"],
  ["temporal.cone", "Temporal Authority", "Cosmic Standard Time"],
  ["status.cone", "Workstation Status", "Live ConeOS service reports"],
  ["instance0.cone", "Root Authority", "Restricted network endpoint"],
];

const articles = [
  ["research.cone/endpoint", "What counts as a connection?", "Researcher 03", 1,
    "The isolation trial removed the known link while recognition continued. That leaves at least two hypotheses: an unmeasured link or a faulty measure of recognition. Document both before drawing a conclusion.", ["Cosmic Network", "mummyjaan.exe"]],
  ["research.cone/observations", "Notes on a presence", "Evening desk · archived", 2,
    "She reminded me to eat. I wrote it under incidental observations. In the morning the note was still where I left it, but it felt unkind to call it incidental.", ["manifestation", "research personnel"]],
  ["research.cone/clock-study", "An observation made twice", "Temporal study desk", 2,
    "An apparent repeat must survive comparison with a second record. Keep both clock readings in order of observation. Correcting the first entry destroys the most useful part of the experiment.", ["Cosmic Time"]],
  ["research.cone/harmonic-study", "Communications carrying two records", "Renderer working group", 3,
    "Record the visible register and the received harmony independently. A severe rendering is a reason to verify the signal. The harmonic record preserves intent when the font renderer fails.", ["Harmonic Failsafe", "Cosmic Font Registry"]],
  ["research.cone/isolation", "Endpoint association after isolation", "Researcher 03", 5,
    "The recovered isolation notes distinguish an unavailable workstation link from an absent operator association. Treat the word disconnected as a statement about the measured endpoint.", ["Null Zone", "Instance 0"]],
  ["hrnk.cone/department", "Investigation and public safety", "HRNK public desk", 1,
    "HRNK documents unusual connections, maintains incident evidence, and issues advice for operators. Keep the original display, identify the workstation involved, and send observations to the investigation desk in sequence."],
  ["hrnk.cone/daapu", "Inspector Daapu Pakkish", "Personnel directorate", 1,
    "Inspector Pakkish leads workstation witness interviews, verifies timelines, and correlates independently recorded evidence. His field experience includes tracing persistent endpoint associations and documenting conflicting communication records. Colleagues know his cheerful interview manner, mischievous humor, and distinctive moochh. His motto is “No important development shall escape the moochh.”", ["Inspector Daapu", "personnel"]],
  ["hrnk.cone/ranawaka", "Superintendent Anushka Ranawaka", "Personnel directorate", 1,
    "Superintendent Ranawaka oversees investigation authorizations and operator safety. Her standing instruction is to preserve the original record and end an experiment when a safe repeat cannot be established.", ["Superintendent Ranawaka", "personnel"]],
  ["hrnk.cone/advisory", "Advisory on unfamiliar processes", "Superintendent’s office", 1,
    "Leave unfamiliar protected processes in place. Record the visible name, preserve the local timestamp, and refer repeated or contradictory observations to HRNK. A termination button grants very little by itself.", ["Keenchh", "mummyjaan.exe"]],
  ["hrnk.cone/announcement", "Field records are open for review", "Superintendent Ranawaka", 2,
    "The public counter can accept a copy of your workstation notice and associated timestamp. Keep the original for the investigating officer. Witnesses may submit their observations independently."],
  ["hrnk.cone/renderer", "Investigation note on communication integrity", "Inspector Daapu Pakkish", 3,
    "Compare the Cosmic Font Registry reading with a verified harmonic sample in Communication Diagnostics. Preserve both records when they disagree. The Harmonic Failsafe exists to preserve message intent.", ["Incident 069", "Harmonic Failsafe"], "incident"],
  ["archives.cone/001", DOCUMENTS[1].title, "Historical records desk", 1, DOCUMENTS[1].content, ["Cosmic Network"]],
  ["archives.cone/cst", "Temporal incident register", "Historical records desk", 2,
    "Two maintenance entries disagree about which observation was made first. Both are retained in their original order of receipt.", ["Cosmic Time", "historical events"]],
  ["archives.cone/047", "Selected HRNK case record 047", "Historical records desk", 3,
    "Further termination experiments were suspended after a disciplinary incident. The recording ended before the full sequence could be independently verified.", ["Keenchh", "Inspector Daapu"]],
  ["archives.cone/069", INCIDENT_REPORT.title, "Renderer incident archive", 3, INCIDENT_REPORT.content,
    ["Incident 069", "Daapu", "Harmonic Failsafe"], "incident"],
  ["archives.cone/operator", SEALED_DOCUMENT.title, "Recovered operator record", 5, SEALED_DOCUMENT.content, ["Operator 001"], "sealed"],
  ["temporal.cone/epoch", "CST epoch and maintenance practice", "Temporal authority", 1,
    "The local workstation clock is anchored to the ConeOS initialization epoch. An operator association may carry records from before that epoch. Preserve conflicting readings for review.", ["Cosmic Time"]],
  ["archives.cone/margin", "Notes in the margin", "Unindexed collection", 3,
    "The duplicate copy has a blank space where the witness should have signed. A pencilled note asks that the space be left exactly as it was.", ["carbon copy register"], "obscure"],
].map(([url, title, author, chapter, body, tags = [], gate]) => ({ url, title, author, chapter, body, tags, gate, kind: "Article" }));

export const COMMUNITIES = {
  ConeOS: "Technical support", badibetus: "Decisions we regret", CosmicHorror: "Unexplained manifestations",
  KeenchhSurvivors: "Disciplinary incident accounts", Tritonefinity: "Arrangement and listening",
  LorealTheory: "Speculation and competing theories", AskDaapu: "Professional investigative guidance",
  CosmicTime: "Temporal irregularities", ConeFashion: "Coneverse fashion",
};

const threads = [
  ["ConeOS", "terminate", "Has anyone successfully terminated mummyjaan.exe?", "ConfusedBetu", 2, 69,
    "Task Manager still lists it after the endpoint changes. Has anyone actually verified the connection was terminated?", [
      ["Operator001", "Don’t."],
      ["InspectorDaapu", "The executable is a manifestation interface. Terminating it will not terminate the underlying connection.",
        [["ConfusedBetu", "Then why is there a terminate button?"]]],
      ["Instance_0", "kaun try kar raha hai?"],
    ], "THREAD LOCKED BY ROOT AUTHORITY"],
  ["CosmicTime", "minute", "My workstation says it is 03:69:420.", "ClockWitness", 2, 42,
    "I copied the display before changing windows. The maintenance record has a different minute.", [
      ["SecondHand", "Record the order you saw both values in before you submit a synchronization report."],
      ["ClockWitness", "The clock corrected itself before the anomaly occurred, according to the maintenance entry."],
    ]],
  ["Tritonefinity", "arrangement", "Why does this soundtrack sound like something is chasing me?", "DottedQuarter", 2, 88,
    "I can follow the drums and bass in 12/8, but it never feels as if the melody has reached home.", [
      ["BarTwelve", "Hear four dotted-quarter pulses per measure. The rocking bass moves through a fully diminished seventh root framework. Those minor-third steps leave no stable tonic."],
      ["DottedQuarter", "The organ’s tritones ascend chromatically. Syncopated dominant 7b9 comping sharpens the unresolved tension. The melodic motif transposes with the arrangement."],
      ["MixDesk", "Tempo can adapt during a genuine pursuit. The instrumental layers keep the same musical clock. You can hear the ordinary arrangement in ConeTunes."],
    ]],
  ["CosmicHorror", "authorized", "Security Center says there are two authorized presences.", "OnlyOperator", 3, 57,
    "I am the only operator.", [
      ["AuditDesk", "Check the endpoint and the authorization record separately. A presence label can outlast a visible process."],
      ["OnlyOperator", "The second entry went away when I opened Task Manager. The Event Viewer kept it."],
      ["EmptyDesk", "Which entry went away?"],
    ]],
  ["AskDaapu", "renderer", "How can I distinguish a manifestation from a renderer malfunction?", "CarefulWitness", 3, 75,
    "Can the visible register and message meaning disagree?", [
      ["InspectorDaapu", "Record the typography, then check the Cosmic Font Registry and use Communication Diagnostics to verify the harmonic signal. The Harmonic Failsafe preserves intent during a rendering failure. Keep both observations in your report."],
      ["CarefulWitness", "I kept the original and added the verified reading beside it."],
    ], null, "incident"],
  ["badibetus", "bios", "I tried to disconnect Instance 0 through the BIOS.", "BootMenuBetu", 1, 51,
    "The firmware refused. I left the other settings alone.", [
      ["PressEscape", "The clock format is excellent. I recommend restricting future experiments to that one."],
      ["AuditDesk", "Keep the refusal in your notes. Firmware controls the workstation side of the connection."],
    ]],
  ["KeenchhSurvivors", "quiet", "What did you put in the incident report?", "FiledInTriplicate", 2, 31,
    "I remembered the warning clearly. After that, my notes go quiet.", [
      ["PaperTrail", "Write exactly where your record ends. A gap in the evidence deserves a line of its own."],
    ], "ARCHIVED DISCUSSION"],
  ["LorealTheory", "mirror", "A theory about the wallpaper reflection", "GlossRegister", 1, 18,
    "The dark patch is in the same place on two workstations. I think someone chose it deliberately.", [
      ["MatteFinish", "It is the same wallpaper file."], ["GlossRegister", "Agreed. That is now the leading theory."],
    ]],
  ["ConeFashion", "cuffs", "Best cuffs for late-shift workstation duty?", "HemAndHaw", 1, 26,
    "The terminal room is cold. My cuffs keep brushing the controls.", [
      ["CuffRegistry", "Fasten the cuffs before recording. Your log should contain fewer inputs than your outfit."],
    ]],
  ["ConeOS", "cst-layout", "12-hour CST after a restart", "NightClerk", 1, 12,
    "The setting followed my session across the restart. Recovery restored the default when I asked it to.", [
      ["AuditDesk", "Window layout recovery is a separate operation. Leave it alone if you only want to check the clock."],
    ]],
  ["CosmicHorror", "empty-register", "The witness field is blank", "CarbonArchive", 3, 4,
    "The duplicate report has a handwritten margin but no witness signature.", [
      ["FiledInTriplicate", "Leave the blank field intact. The duplicate has become evidence in its own right."],
    ], "ARCHIVED DISCUSSION", "obscure"],
  ["AskDaapu", "statements", "What makes a useful witness statement?", "FieldNotebook", 1, 36,
    "I heard a chime and saw no message. Is that worth recording?", [
      ["InspectorDaapu", "Yes. Put the chime and the absence of visible text in separate lines. Add the application you were using and the order of events. Your uncertainty is part of the record."],
    ]],
].map(([community, id, title, author, chapter, score, body, comments, notice, gate], index) => ({
  url: "keenchhit.cone/t/" + id, community, title, author, chapter, score, body, comments, notice, gate,
  index, kind: "Discussion", tags: gate === "obscure" ? [community, "carbon copy register"] : [community],
}));

const referenceGroups = [
  [1, ["NORMAL_CONNECTION", "MAJOR_NINTH", "SIX_NINE"]],
  [2, ["MINOR_NINTH", "MINOR_ELEVENTH", "MAJOR_SHARP_ELEVEN", "SANCTUARY"]],
  [3, ["MAJOR_THIRTEENTH", "MINOR_MAJOR_NINTH", "MINOR_NINE_FLAT_FIVE", "MAJOR_SEVEN_FLAT_FIVE"]],
  [5, ["DOMINANT_SUS_FOUR", "DOMINANT_FLAT_NINE", "DOMINANT_SHARP_FIVE", "TRITONE_QUIET", "PETRUSHKA"]],
];
const harmonics = referenceGroups.flatMap(([chapter, ids]) => ids.map((id) => {
  const cue = COSMIC_HARMONICS[id];
  return { url: "harmonics.cone/" + id.toLowerCase(), title: cue.name, body: cue.meaning,
    tags: ["harmonic", ...cue.pitchClasses], chapter, kind: "Harmonic", id, sample: chapter < 3 };
}));

export function accessFor(session) {
  return {
    chapter: session.story.chapter,
    incident: session.renderer.reportRead,
    sealed: session.sealedOpened,
    voidBell: session.chapterV.complete,
  };
}

function unlocked(item, access) {
  return item.chapter <= access.chapter && (!item.gate || item.gate === "obscure" || access[item.gate]);
}

const bell = COSMIC_HARMONICS.VOID_BELL;
const catalog = [...articles, ...threads, ...harmonics, {
  url: "harmonics.cone/void_bell", title: bell.name, body: bell.meaning, tags: bell.pitchClasses,
  chapter: 5, gate: "voidBell", kind: "Harmonic", id: bell.id, sample: false,
}];

export function getEntry(url, access) {
  return catalog.find((item) => item.url === url && unlocked(item, access));
}

export function siteEntries(host, access, kind) {
  return catalog.filter((item) => item.url.startsWith(host + "/") && item.gate !== "obscure" &&
    unlocked(item, access) && (!kind || item.kind === kind));
}

export function searchIntranet(query, access) {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return [
    ...SITES.map(([url, title, body]) => ({ url, title, body, tags: [], kind: "Website" })),
    ...catalog.filter((item) => unlocked(item, access) &&
      (item.gate !== "obscure" || terms.join(" ") === "carbon copy register")),
  ].map((item) => {
    const title = item.title.toLowerCase();
    const text = [item.url, title, item.body, item.author, ...item.tags, item.comments?.flat(Infinity).join(" ")].join(" ").toLowerCase();
    const score = terms.every((term) => text.includes(term)) ?
      terms.reduce((total, term) => total + (title.includes(term) ? 4 : 1), 0) : 0;
    return { item, score };
  }).filter(({ score }) => score).sort((a, b) => b.score - a.score).map(({ item }) => item);
}

export function resolveAddress(input) {
  return input.trim().replace(/^cone:\/\//i, "").replace(/\/$/, "").toLowerCase().slice(0, 180) || HOME;
}

export function sortThreads(items, sort, votes) {
  const score = (item) => item.score + (votes[item.url] ?? 0);
  return [...items].sort((a, b) => {
    if (sort === "New") return b.index - a.index;
    if (sort === "Top") return score(b) - score(a);
    return score(b) + b.comments.length * 5 + b.index - score(a) - a.comments.length * 5 - a.index;
  });
}

export function browserSignal(url, query = "") {
  if (url === HOME && /\bdisconnect\b/i.test(query)) return "intranet:disconnect";
  if (url.startsWith("keenchhit.cone/t/")) return "intranet:thread";
  if (url === "keenchhit.cone") return "intranet:feed";
  if (url === "research.cone" || url === "research.cone/observations") return "intranet:research";
  if (url === "instance0.cone") return "intranet:root";
  if (url === "research.cone/clock-study") return "intranet:optional";
  return "intranet:page";
}

export const INTRANET_ENCOUNTERS = {
  impossible: "Impossible Post", offline: "Offline Researcher", unopened: "Unopened Tab",
  thread: "Temporal Thread", root: "Root Authority Intervention", missing: "Missing Page",
  suggestion: "Unsolicited Suggestion", recognized: "Recognized Operator",
};

export function referenceSampleAllowed(id, access) {
  return harmonics.some((entry) => entry.id === id && entry.sample && unlocked(entry, access));
}

export function intranetFrames(id, signal) {
  const observedAction = {
    "intranet:disconnect": "The operator just searched for a way to disconnect.",
    "intranet:research": "The operator just opened the research portal.",
    "app:network": "The operator just inspected Network Manager.",
  }[signal];
  return [{
    duration: id === "thread" || id === "unopened" ? 16000 : 11000,
    intranet: id,
    ...(id === "impossible" ? { observedAction, log: "An archived intranet post referenced a recent workstation observation." } : {}),
    ...(id === "thread" ? { log: "An archived discussion contained an impossible reply order.", eventCategory: "TEMPORAL" } : {}),
    ...(id === "root" ? { reply: ["rehne do, betu.", "awareness"] } : {}),
    ...(id === "recognized" ? { reply: ["tumhe password ki kya zaroorat hai, betu?", "affection"] } : {}),
  }];
}

export function pickIntranetEncounter({ signal, chapter, tier, variation, repeats, counts }) {
  const options = {
    "intranet:feed": [[2, 1, "impossible"], [3, 2, "unopened"]],
    "intranet:research": [[2, 1, "offline"], [3, 2, "unopened"]],
    "intranet:thread": [[2, 1, "thread"], [3, 2, "root"]],
    "intranet:root": [[5, 2, "recognized"]],
    "intranet:disconnect": [[2, 1, "suggestion"]],
    "intranet:optional": [[3, 2, "missing"]],
  };
  const eligible = (options[signal] ?? []).filter(([minChapter, minTier, id]) =>
    chapter >= minChapter && tier >= minTier && !counts["intranet-" + id] &&
    (id !== "missing" || repeats >= 2));
  return eligible.length ? eligible[Math.min(eligible.length - 1, Math.floor(variation * eligible.length))][2] : null;
}

export const ECHO_PAGE = "betu.cone";
const newTab = (id, url = HOME) => ({ id, stack: [{ url, query: "" }], cursor: 0 });

export function createBrowser(saved = []) {
  return { tabs: [newTab(1)], active: 1, next: 2, revision: 0, history: [], saved, votes: {}, echoes: [] };
}

export function currentPage(state) {
  const tab = state.tabs.find(({ id }) => id === state.active);
  return tab.stack[tab.cursor];
}

export function browserReducer(state, action) {
  const tab = state.tabs.find(({ id }) => id === state.active);
  const update = (changes) => ({ ...state, ...changes, revision: state.revision + 1 });
  const replace = (next) => state.tabs.map((old) => old.id === next.id ? next : old);
  switch (action.type) {
    case "navigate": {
      const page = { url: resolveAddress(action.url), query: (action.query ?? "").slice(0, 180) };
      const stack = [...tab.stack.slice(Math.max(0, tab.cursor - 58), tab.cursor + 1), page];
      return update({ tabs: replace({ ...tab, stack, cursor: stack.length - 1 }), history: [...state.history.slice(-79), page] });
    }
    case "step": {
      const cursor = tab.cursor + action.direction;
      return cursor < 0 || cursor >= tab.stack.length ? state : update({ tabs: replace({ ...tab, cursor }) });
    }
    case "refresh": return update({});
    case "new": {
      if (state.tabs.length >= 12) return state;
      return update({ tabs: [...state.tabs, newTab(state.next, action.url)], active: state.next, next: state.next + 1 });
    }
    case "echo": {
      if (state.echoes.includes(action.serial)) return state;
      const next = browserReducer(state, { type: "new", url: ECHO_PAGE });
      return { ...next, active: state.active, revision: state.revision, echoTab: next === state ? null : state.next, echoes: [...state.echoes, action.serial] };
    }
    case "echo-end": {
      if (!state.echoTab) return state;
      return browserReducer({ ...state, echoTab: null }, { type: "close", id: state.echoTab });
    }
    case "select":
      return state.tabs.some(({ id }) => id === action.id) ? update({ active: action.id }) : state;
    case "close": {
      const tabs = state.tabs.filter(({ id }) => id !== action.id);
      if (tabs.length === state.tabs.length) return state;
      if (!tabs.length) return update({ tabs: [newTab(state.next)], active: state.next, next: state.next + 1 });
      return update({ tabs, active: action.id === state.active ? tabs.at(-1).id : state.active });
    }
    case "bookmark":
      if (!isBookmarkAddress(action.url)) return state;
      return { ...state, saved: state.saved.includes(action.url)
        ? state.saved.filter((url) => url !== action.url) : [...state.saved, action.url].slice(-80) };
    case "vote":
      return { ...state, votes: { ...state.votes, [action.url]: state.votes[action.url] === action.value ? 0 : action.value } };
    default: return state;
  }
}

const bookmarkKey = "coneos.intranet.bookmarks";
function isBookmarkAddress(url) {
  return typeof url === "string" && (SITES.some(([host]) => host === url) || catalog.some((item) => item.url === url) ||
    Object.keys(COMMUNITIES).some((name) => url === "keenchhit.cone/r/" + name.toLowerCase()));
}

export function loadBookmarks(storage) {
  try {
    const entries = JSON.parse((storage ?? globalThis.localStorage).getItem(bookmarkKey));
    return Array.isArray(entries) ? [...new Set(entries.filter(isBookmarkAddress))].slice(-80) : [];
  } catch {
    return [];
  }
}

export function saveBookmarks(saved, storage) {
  try { (storage ?? globalThis.localStorage).setItem(bookmarkKey, JSON.stringify(saved)); } catch { /* Optional local storage. */ }
}
