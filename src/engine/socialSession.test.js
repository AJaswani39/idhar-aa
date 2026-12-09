import { setImmediate } from "node:timers";
import assert from "node:assert/strict";
import { test } from "node:test";
import { createSocialSession } from "./socialSession.js";
import { getThread, threadComments, selectParticipants, karmaFor } from "./keenchhit.js";
import { createNPCResponseEngine, buildNPCRequest } from "../ai/npcResponseEngine.js";
import { validateNPCResponse } from "../ai/responseValidator.js";
import { createRunState, GAME_PHASES, reduceGamePhase } from "./gamePhaseEngine.js";

function setup({ provider, chapter = 2, connected = false } = {}) {
  let now = 0;
  let next = 0;
  let run = { ...createRunState(), phase: GAME_PHASES.PLAYING };
  const timers = new Map();
  const engine = createNPCResponseEngine(provider ?? { id: "mock", available: () => false, signedIn: () => false });
  const store = createSocialSession({ engine, settings: {
    getSnapshot: () => ({ enabled: connected, status: "CONNECTED", model: "mock", limit: 2 }),
  }, delays: { first: 10, interval: 20, typing: 4 }, clock: () => now,
    schedule: (work, delay) => { timers.set(++next, { work, due: now + delay }); return next; },
    unschedule: (id) => timers.delete(id),
  });
  const state = store.getSnapshot;
  const access = { chapter };
  const environment = {
    access, context: { chapter }, timestamp: () => "03:69:420",
    emit: (event) => { run = reduceGamePhase(run, { type: "social-event", event, now }); },
  };
  const status = (value) => store.configure({ ...environment, status: value });
  status("active");
  return { store, state, access, status, run: () => run, baseline: run.session,
    async settle() { await new Promise((resolve) => setImmediate(resolve)); },
    tick(end) {
      while (true) {
        const [id, timer] = [...timers].sort((a,b) => a[1].due - b[1].due)[0] ?? [];
        if (!timer || timer.due > end) break;
        now = timer.due;
        timers.delete(id);
        timer.work();
      }
      now = end;
    },
  };
}
const example = { community: "AskDaapu", title: "Evidence at the workstation", body: "What is good evidence for this manifestation?" };

test("publishing, drafts, deterministic participants and staggered offline notifications share one run", async () => {
  const game = setup();
  game.store.draft("AskDaapu", example.title, example.body);
  const url = game.store.publish(example);
  assert.equal(game.state().posts[url].author, "Operator002");
  assert.equal(game.state().posts[url].time, "03:69:420");
  assert.equal(game.state().drafts.AskDaapu, undefined);
  assert.equal(game.store.publish(example), null);
  await game.settle();
  assert.deepEqual(game.state().diagnostic.participants, ["daapu", "ranawaka"]);
  assert.equal(game.state().pending.length, 2);
  game.tick(7);
  assert.ok(game.state().typing);
  game.tick(10);
  assert.equal(game.state().comments[url].length, 1);
  assert.equal(game.state().notifications.length, 1);
  game.tick(30);
  assert.equal(game.state().comments[url].length, 2);
  assert.ok(game.state().notifications.some(({ kind }) => kind === "offline"));
  game.store.markRead(null);
  assert.ok(game.state().notifications.every(({ read }) => read));
  assert.equal(game.run().session, game.baseline);
  assert.ok(game.run().contamination.logs.some(({ kind }) => kind === "SOCIAL_REPLY_RECEIVED"));
});

test("historical branches are stable and editable local comments preserve tombstones", async () => {
  const game = setup();
  const url = "keenchhit.cone/t/statements";
  const original = threadComments(game.state(), getThread(game.state(), url, game.access));
  assert.equal(game.store.comment(url, "<script>fiction</script>", original[0].id), true);
  const comment = game.state().comments[url][0];
  assert.equal(comment.parentId, original[0].id);
  assert.equal(game.store.comment(url, "bad parent", "foreign-id"), false);
  assert.equal(game.store.editComment(url, comment.id, "Updated observation"), true);
  assert.equal(game.state().comments[url][0].body, "Updated observation");
  game.store.vote(url, original[0].id, 1);
  assert.equal(game.state().votes[url + ":" + original[0].id], 1);
  game.store.remove(url, comment.id);
  assert.equal(game.state().comments[url][0].deleted, true);
  assert.equal(game.state().comments[url][0].body, "");
  await game.settle();
  assert.equal(game.state().pending.length, 0);
  assert.equal(game.state().diagnostic, null);
  assert.equal(game.run().session, game.baseline);
});

test("chapter gates, archived threads and roster eligibility block unauthorized participation", () => {
  const game = setup({ chapter: 1 });
  assert.equal(game.store.publish({ ...example, community: "Tritonefinity" }), null);
  assert.equal(game.store.comment("keenchhit.cone/t/terminate", "Test"), false);
  const chapterTwo = setup();
  assert.equal(chapterTwo.store.comment("keenchhit.cone/t/terminate", "Locked"), false);
  assert.deepEqual(selectParticipants({ community: "Tritonefinity" }, [], { chapter: 2 }, "Tritonefinity music"),
    ["dotted-quarter", "mix-desk"]);
});

test("simulated power transitions defer delivery, and Death Gate clears queued presentation", async () => {
  const game = setup();
  const url = game.store.publish(example);
  await game.settle();
  game.status("paused");
  game.tick(80);
  assert.equal(game.state().comments[url], undefined);
  assert.equal(game.state().posts[url].title, example.title);
  game.status("active");
  game.tick(84);
  assert.equal(game.state().comments[url].length, 1);
  game.status("terminal");
  game.tick(200);
  assert.equal(game.state().comments[url].length, 1);
  assert.equal(game.state().notifications.length, 0);
  assert.equal(game.state().pending.length, 0);
  assert.equal(game.store.publish(example), null);
  assert.deepEqual(setup().state().posts, {});
});

test("one mocked AI call can produce parented NPC replies and seeded karma", async () => {
  let calls = 0;
  const provider = { id: "puter", available: () => true, signedIn: () => true, generate: async (request) => {
    calls++;
    const [first, second] = request.packets.map(({ character }) => character.id);
    return { text: JSON.stringify({ replies: [
      { characterId: first, body: "Re. Retain the original timestamps, Operator002.", tone: "professional", replyToId: null },
      { characterId: second, body: "Record the order of the observations.", tone: "professional", replyToId: "batch-1" },
    ] }) };
  } };
  const game = setup({ provider, connected: true });
  const url = game.store.publish(example);
  await game.settle();
  game.tick(30);
  const [first, second] = game.state().comments[url];
  assert.equal(calls, 1);
  assert.equal(second.parentId, first.id);
  assert.equal(second.kind, "ai");
  assert.ok(game.state().notifications.some(({ kind }) => kind === "mention"));
  assert.ok(game.state().notifications.some(({ kind }) => kind === "activity"));
  assert.equal(karmaFor(game.state()), game.state().posts[url].score);
  assert.equal(game.store.editPost(url, "Edited title", "Edited evidence"), true);
  game.store.toggle("saved", url);
  game.store.toggle("hidden", url);
  assert.ok(game.state().saved.includes(url) && game.state().hidden.includes(url));
  game.store.remove(url);
  assert.equal(game.state().posts[url].body, "");
});

test("forward and orphaned batch references fail validation and a deleted post rejects late completion", async () => {
  const request = buildNPCRequest({ characters: ["daapu", "ranawaka"], communityId: "AskDaapu", post: "evidence",
    sessionContext: { chapter: 2 } }, { threaded: true });
  assert.throws(() => validateNPCResponse(JSON.stringify({ replies: [
    { characterId: "daapu", body: "Check the evidence.", tone: "professional", replyToId: "batch-1" },
  ] }), request), { code: "invalid" });

  let complete;
  const game = setup({ connected: true, provider: {
    id: "puter", available: () => true, signedIn: () => true,
    generate: () => new Promise((resolve) => { complete = resolve; }),
  } });
  const url = game.store.publish(example);
  await game.settle();
  game.store.remove(url);
  complete({ text: "{broken" });
  await game.settle();
  game.tick(500);
  assert.equal(game.state().comments[url], undefined);
  assert.equal(game.state().notifications.length, 0);
});

test("social events accept constrained metadata and cannot mutate the session or run during Silence", () => {
  const game = setup();
  const run = game.run();
  const next = reduceGamePhase(run, { type: "social-event",
    event: { id: "social-1", threadId: "operator-1", kind: "SOCIAL_POST_CREATED", text: "untrusted", displeasure: 100 } });
  const record = next.contamination.logs.at(-1);
  assert.equal(record.kind, "SOCIAL_POST_CREATED");
  assert.doesNotMatch(record.text, /untrusted/);
  assert.equal(record.displeasure, undefined);
  assert.equal(next.session, run.session);
  const terminal = { ...next, phase: GAME_PHASES.COSMIC_SILENCE, snapshot: {} };
  const blocked = reduceGamePhase(terminal, { type: "social-event",
    event: { id: "social-2", threadId: "operator-1", kind: "SOCIAL_REPLY_RECEIVED" } });
  assert.equal(blocked.contamination.logs, terminal.contamination.logs);
});
