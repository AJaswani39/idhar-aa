import assert from "node:assert/strict";
import { test } from "node:test";
import { createRunState, reduceGamePhase, GAME_PHASES, getRunAudioContext } from "./gamePhaseEngine.js";
import { AUDIO_CONTEXT } from "./cosmicHarmonicRegistry.js";
import { browserReducer, browserSignal, createBrowser, currentPage, ECHO_PAGE, getEntry, HOME, loadBookmarks,
  referenceSampleAllowed, saveBookmarks, searchIntranet, siteEntries, sortThreads } from "./intranet.js";

test("ConeBrowser preserves each tab's path and discards forward history after a new navigation", () => {
  let state = createBrowser();
  const go = (url, query) => state = browserReducer(state, { type: "navigate", url, query });
  go(" cone://HRNK.CONE/ ");
  go("research.cone");
  state = browserReducer(state, { type: "step", direction: -1 });
  assert.equal(currentPage(state).url, "hrnk.cone");
  go("search.cone", "Daapu");
  assert.equal(browserReducer(state, { type: "step", direction: 1 }), state);
  state = browserReducer(state, { type: "new" });
  assert.equal(currentPage(state).url, HOME);
  state = browserReducer(state, { type: "select", id: 1 });
  assert.deepEqual(currentPage(state), { url: HOME, query: "Daapu" });
  assert.equal(state.history.length, 3);
});

test("bookmarks persist locally, votes remain run-local, and injected tabs never duplicate", () => {
  let serialized;
  const storage = { setItem: (_, value) => { serialized = value; }, getItem: () => serialized };
  let state = browserReducer(createBrowser(), { type: "bookmark", url: "keenchhit.cone/r/coneos" });
  const url = "keenchhit.cone/t/bios";
  state = browserReducer(state, { type: "vote", url, value: 1 });
  assert.equal(state.votes[url], 1);
  state = browserReducer(state, { type: "vote", url, value: 1 });
  assert.equal(state.votes[url], 0);
  const posts = siteEntries("keenchhit.cone", { chapter: 2 });
  assert.equal(sortThreads(posts, "Top", {})[0].url, "keenchhit.cone/t/arrangement");
  saveBookmarks(state.saved, storage);
  assert.deepEqual(createBrowser(loadBookmarks(storage)).saved, ["keenchhit.cone/r/coneos"]);
  assert.equal(browserReducer(state, { type: "bookmark", url: "https://example.invalid/" }), state);
  state = browserReducer(state, { type: "echo", serial: 1 });
  assert.equal(state.tabs.at(-1).stack[0].url, ECHO_PAGE);
  assert.equal(currentPage(state).url, HOME);
  assert.equal(browserReducer(state, { type: "echo", serial: 1 }), state);
  state = browserReducer(state, { type: "echo-end" });
  assert.equal(state.tabs.length, 1);
  assert.equal(browserReducer(state, { type: "echo", serial: 1 }), state);
});

test("navigation, site listings and search share chapter and investigation gates", () => {
  const early = { chapter: 1 };
  const late = { chapter: 5, incident: true, sealed: true, voidBell: true };
  assert.equal(searchIntranet("Inspector Daapu", early)[0].url, "hrnk.cone/daapu");
  assert.equal(searchIntranet("fully diminished seventh", { chapter: 2 })[0].url, "keenchhit.cone/t/arrangement");
  assert.equal(searchIntranet("Null Zone", early).length, 0);
  assert.equal(searchIntranet("Null Zone", late)[0].url, "research.cone/isolation");
  assert.equal(getEntry("archives.cone/069", { chapter: 5 }), undefined);
  assert.ok(getEntry("archives.cone/069", late));
  assert.equal(searchIntranet("Operator 001", early).length, 0);
  assert.equal(searchIntranet("Cosmic Void Bell", { chapter: 5 }).length, 0);
  assert.ok(searchIntranet("Cosmic Void Bell", late).length);
  assert.equal(searchIntranet("notes in the margin", late).length, 0);
  assert.equal(searchIntranet("carbon copy register", late).length, 2);
  assert.equal(referenceSampleAllowed("NORMAL_CONNECTION", early), true);
  assert.equal(referenceSampleAllowed("VOID_BELL", late), false);
  assert.equal(referenceSampleAllowed("PETRUSHKA", late), false);
  assert.equal(getEntry("https://external.invalid/", late), undefined);
  assert.equal(browserSignal(HOME, "how to disconnect"), "intranet:disconnect");
});

function exploration() {
  const run = createRunState(true);
  return { ...run, phase: GAME_PHASES.PLAYING, session: { ...run.session, story: { ...run.session.story, chapter: 5 } },
    presence: { ...run.presence, explored: 40000, nextAt: 100 } };
}

const browse = (run, signal, options = {}) => reduceGamePhase(run, {
  type: "presence-action", signal, input: { now: 50000, app: "browser", roll: 0.04, presenceVariation: 0.67,
    settings: { intensity: "COSMIC" }, ...options },
});

test("fictional browsing can start reversible Presence and preserve evidence without altering story", () => {
  const initial = exploration();
  const inspected = browse(initial, "app:network", { app: "network", roll: 0.99 });
  const strange = browse(inspected, "intranet:feed");
  assert.equal(strange.presence.active.id, "intranet-impossible");
  assert.match(strange.presence.active.frames[0].observedAction, /Network Manager/);
  assert.equal(strange.session, initial.session);
  const left = browse(strange, "app:files", { app: "files" });
  assert.equal(left.presence.active, null);
  assert.equal(left.contamination.logs.at(-1).kind, "INTRANET_ANOMALY");
  assert.equal(browse(left, "intranet:feed").presence.active, null);
});

test("previously accessible research can vanish temporarily, and orientation or Death Gate block optional events", () => {
  const initial = exploration();
  const first = browse(initial, "intranet:optional", { roll: 0.99 });
  const missing = browse(first, "intranet:optional");
  assert.equal(missing.presence.active.id, "intranet-missing");
  const restored = reduceGamePhase(missing, { type: "presence-frame", serial: missing.presence.active.serial,
    frame: 0, now: 70000 });
  assert.equal(restored.presence.active, null);
  assert.ok(getEntry("research.cone/clock-study", { chapter: 5 }));
  assert.equal(browse(createRunState(), "intranet:feed").presence.active, null);
  assert.equal(browse(initial, "intranet:feed", { settings: { intensity: "ATMOSPHERIC" } }).presence.active?.id?.startsWith("intranet-") ?? false, false);
  const silence = browse({ ...missing, snapshot: {}, phase: GAME_PHASES.COSMIC_SILENCE }, "intranet:feed");
  assert.equal(silence.presence.active, null);
  assert.equal(getRunAudioContext(silence), AUDIO_CONTEXT.SILENT);
});
