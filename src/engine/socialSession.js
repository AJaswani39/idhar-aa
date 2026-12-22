import { createNPCMemoryEngine } from "./memory/npcMemoryEngine.js";
import { groundedRecall } from "./memory/memoryDialogue.js";
import { buildNPCRequest } from "../ai/npcResponseEngine.js";
import { offlineProvider } from "../ai/offlineProvider.js";
import { authorLabel, communityAvailable, depthLimit, getThread, OPERATOR, selectParticipants,
  SOCIAL_HOME, threadComments, threadLocked } from "./keenchhit.js";

export const SOCIAL_DELAYS = Object.freeze({ first: 3400, interval: 4700, typing: 1400 });
const MAX_POSTS = 50;
const MAX_COMMENTS = 280;
const MESSAGE_LIMIT = 64;

export function createSocialSession({ engine, settings, delays = SOCIAL_DELAYS,
  notificationEnabled = true, clock = () => performance.now(), schedule = setTimeout, unschedule = clearTimeout } = {}) {
  let state = { posts: {}, comments: {}, drafts: {}, saved: [], hidden: [], votes: {}, notifications: [],
    notificationEnabled, jobs: {}, pending: [], typing: null, diagnostic: null };
  let env = { status: "paused" };
  let sequence = 0;
  let timer;
  let disposed = false;
  const listeners = new Set();
  const nextId = (prefix) => prefix + "-" + ++sequence;
  const now = () => env.timestamp?.() ?? "CST unavailable";
  const commentCount = () => Object.values(state.comments).reduce((sum, list) => sum + list.length, 0);
  const update = (changes) => {
    state = { ...state, ...changes };
    listeners.forEach((listener) => listener());
  };
  const enabled = () => !disposed && env.status === "active";
  function event(kind, url) {
    if (!enabled()) return null;
    const id = nextId("social");
    env.emit?.({ id, kind, threadId: url.split("/").at(-1) });
    return id;
  }
  const memory = createNPCMemoryEngine({ emit: (kind, url) => event(kind, url ?? "behavior") });
  function notify(kind, url, label) {
    if (state.notificationEnabled) update({ notifications: [{ id: nextId("notice"), kind, url, label, time: now(), read: false },
      ...state.notifications].slice(0, MESSAGE_LIMIT) });
  }
  function thread(url) { return getThread(state, url, env.access ?? {}); }
  function writable(url) {
    const post = thread(url);
    return enabled() && post && communityAvailable(post.community, env.access.chapter) && !threadLocked(post, env);
  }
  function cancelThread(url, commentId) {
    const invalidated = memory.invalidate(url, commentId);
    const affected = (item) => item && (item.url === url || item.memoryIds?.some((id) => invalidated.has(id)));
    const jobs = Object.fromEntries(Object.entries(state.jobs).filter(([, job]) => !affected(job)));
    if (Object.keys(jobs).length !== Object.keys(state.jobs).length || affected(state.diagnostic)) engine?.cancel();
    update({ jobs, pending: state.pending.filter((entry) => !affected(entry)), typing: null,
      diagnostic: affected(state.diagnostic) ? null : state.diagnostic });
    arm();
  }

  function arm() {
    unschedule(timer);
    timer = undefined;
    if (!enabled() || !state.pending.length) return;
    const delivery = state.pending[0];
    const remaining = delivery.due - clock();
    const needsTyping = state.typing !== delivery.comment.id;
    timer = schedule(() => {
      timer = undefined;
      if (!enabled()) return;
      if (clock() < delivery.due) {
        update({ typing: delivery.comment.id });
        arm();
        return;
      }
      const post = thread(delivery.url);
      if (post && !post.deleted && threadLocked(post, env)) {
        update({ pending: [{ ...delivery, due: clock() + delays.interval }, ...state.pending.slice(1)].sort((a,b) => a.due - b.due), typing: null });
        arm();
        return;
      }
      const parentValid = !delivery.comment.parentId || threadComments(state, post ?? {})
        .some(({ id, deleted }) => id === delivery.comment.parentId && !deleted);
      update({ pending: state.pending.slice(1), typing: null });
      if (post && !post.deleted && parentValid && commentCount() < MAX_COMMENTS) {
        const contribution = delivery.comment.sourceContribution
          ? (state.comments[delivery.url] ?? []).find(({ id }) => id === delivery.comment.sourceContribution)
          : post;
        const recalled = delivery.recalled;
        const acknowledgment = recalled ? groundedRecall(recalled, delivery.comment.characterId) : "";
        const body = acknowledgment && memory.recognize(recalled.id, delivery.comment.characterId, delivery.url)
          ? acknowledgment + " " + delivery.comment.body : delivery.comment.body;
        const time = now();
        const comments = [...(state.comments[delivery.url] ?? []), { ...delivery.comment, body, time }];
        if (contribution && !contribution.deleted) memory.exchange({
          ...memoryInput(post, contribution, delivery.sourceEventId),
          time, characterId: delivery.comment.characterId, reply: delivery.comment.body,
        });
        const posts = { ...state.posts };
        if (posts[delivery.url]?.owner && !delivery.comment.parentId) {
          posts[delivery.url] = { ...posts[delivery.url], score: posts[delivery.url].score + delivery.vote };
        } else {
          const parent = comments.find(({ id, owner, deleted }) => id === delivery.comment.parentId && owner && !deleted);
          if (parent) comments[comments.indexOf(parent)] = { ...parent, score: parent.score + delivery.vote };
        }
        update({ posts, comments: { ...state.comments, [delivery.url]: comments } });
        event("SOCIAL_REPLY_RECEIVED", delivery.url);
        if (delivery.mention) event("SOCIAL_MENTION_RECEIVED", delivery.url);
        const recipient = comments.find(({ id }) => id === delivery.comment.parentId);
        const activity = recipient && !recipient.owner;
        notify(delivery.mention ? "mention" : activity ? "activity" : delivery.comment.parentId ? "comment-reply" : "reply", delivery.url,
          delivery.mention ? "Operator002 was mentioned" : activity ? "Discussion activity" :
            delivery.comment.parentId ? "New comment reply" : "New NPC reply");
        if (delivery.last && delivery.fallback) notify("offline", delivery.url, "Offline replies delivered");
      }
      arm();
    }, Math.max(1, needsTyping && remaining > delays.typing ? remaining - delays.typing : remaining));
  }

  function memoryInput(post, contribution, sourceEventId) {
    return { threadId: post.url, commentId: contribution.id ?? null, communityId: post.community,
      text: post.title + "\n" + contribution.body, sourceEventId, context: env.context, time: now() };
  }

  async function generate(url, contribution, preferOffline, sourceEventId) {
    const post = thread(url);
    const all = threadComments(state, post);
    const removed = new Set(all.filter(({ deleted }) => deleted).map(({ id }) => id));
    const comments = all.filter(({ deleted, sourceContribution }) => !deleted && !removed.has(sourceContribution));
    const recent = comments.filter(({ id }) => id !== contribution.id).slice(-4);
    const parent = comments.find(({ id }) => id === contribution.parentId);
    const parents = [...recent.filter(({ id }) => id !== parent?.id), ...(parent ? [parent] : [])];
    const context = env.context;
    const participants = selectParticipants(post, comments, context, contribution.body);
    const input = memoryInput(post, contribution, sourceEventId);
    const memoryByCharacter = Object.fromEntries(participants.map((id) => [id, memory.retrieve(id, input)]));
    const memoryIds = Object.values(memoryByCharacter).flat().map(({ id }) => id);
    const request = buildNPCRequest({
      characters: participants, communityId: post.community, post: contribution.body,
      original: contribution.id ? post.title + "\n" + post.body : post.title,
      sessionContext: context, memoryByCharacter, parents: parents.filter(({ depth }) => depth < depthLimit).map(({ id, body }) => ({ id, text: body })),
    }, { threaded: (contribution.depth ?? -1) <= depthLimit - 2 });
    const jobId = nextId("job");
    update({ jobs: { ...state.jobs, [jobId]: { url, memoryIds } }, diagnostic: { url, memoryIds, participants, request } });

    const prefs = settings?.getSnapshot() ?? { enabled: false, limit: 5 };
    let result;
    try {
      result = request.packets.length ? await (engine?.generate(request, {
        enabled: prefs.enabled && prefs.status === "CONNECTED", model: prefs.model, limit: prefs.limit, preferOffline,
      }) ?? Promise.resolve({ replies: offlineProvider.generate(request), provider: "offline", fallback: "disabled" })) : { replies: [] };
    } catch {
      result = { replies: [], fallback: "invalid" };
    }
    if (disposed || !state.jobs[jobId] || env.status === "terminal") return;
    const jobs = { ...state.jobs };
    delete jobs[jobId];
    update({ jobs, diagnostic: { url, memoryIds, participants, request, result } });
    if (result.stale) {
      result = { replies: offlineProvider.generate(request), provider: "offline", fallback: "disabled" };
    }
    if (!result.replies.length) {
      event("SOCIAL_GENERATION_FAILED", url);
      notify("unavailable", url, "NPC replies unavailable");
      return;
    }
    if (result.provider === "offline") event("SOCIAL_OFFLINE_FALLBACK", url);
    const planned = [];
    const capacity = Math.max(0, MAX_COMMENTS - commentCount() - state.pending.length);
    const accepted = result.replies.slice(0, capacity);
    for (const [index, reply] of accepted.entries()) {
      const known = parents.find(({ id }) => id === reply.replyToId);
      const batchIndex = request.batchIds.indexOf(reply.replyToId);
      const batch = batchIndex >= 0 ? planned[batchIndex]?.comment : null;
      const target = batch ?? known ?? (contribution.id ? contribution : null);
      const depth = (target?.depth ?? -1) + 1;
      const id = nextId("npc");
      const generated = {
        id, parentId: depth > depthLimit ? contribution.parentId ?? null : target?.id ?? null,
        depth: Math.min(depth, depthLimit), sourceContribution: contribution.id ?? null, characterId: reply.characterId, body: reply.body,
        author: authorLabel(reply.characterId, context), kind: result.provider === "puter" ? "ai" : "offline", score: 0,
      };
      planned.push({ url, comment: generated, memoryIds, sourceEventId,
        recalled: (memoryByCharacter[reply.characterId] ?? []).find(({ id }) => id === reply.memoryId), due: clock() + delays.first + index * delays.interval,
        mention: /\b(?:u\/)?Operator002\b/i.test(reply.body), vote: sequence % 5 === 0 ? -1 : sequence % 3 === 0 ? 0 : 1,
        last: index === accepted.length - 1, fallback: result.provider === "offline" });
      event("SOCIAL_REPLY_SCHEDULED", url);
    }
    update({ pending: [...state.pending, ...planned].sort((a,b) => a.due - b.due) });
    arm();
  }

  return {
    getSnapshot: () => state,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    configure(value) {
      const prior = env.status;
      env = value;
      disposed = false;
      if (env.status === "terminal" && prior !== "terminal") {
        engine?.reset();
        update({ pending: [], jobs: {}, notifications: [], typing: null, diagnostic: null });
      }
      if (prior === "paused" && env.status === "active" && state.pending[0]?.due <= clock()) {
        let earliest = clock() + delays.typing;
        update({ typing: null, pending: state.pending.map((entry) => {
          const due = Math.max(earliest, entry.due);
          earliest = due + delays.interval;
          return { ...entry, due };
        }) });
      }
      if (enabled()) memory.sync(env.memorySignals, env.context, now());
      if (prior !== env.status) arm();
    },
    inspectMemory: memory.inspect,
    getRelevantBehavioralMemories: memory.getRelevantBehavioralMemories,
    getRecordedCommitments: memory.getRecordedCommitments,
    getVerifiedFollowThrough: memory.getVerifiedFollowThrough,
    dispose() {
      disposed = true;
      unschedule(timer);
      engine?.cancel();
    },
    publish({ community, title, body, preferOffline = false }) {
      title = title.trim();
      body = body.trim();
      if (!enabled() || !communityAvailable(community, env.access.chapter) || title.length < 3 || title.length > 100 ||
        !body || body.length > 1200 || Object.keys(state.posts).length >= MAX_POSTS ||
        Object.values(state.posts).some((post) => !post.deleted && post.community === community && post.title === title && post.body === body)) return null;
      const url = SOCIAL_HOME + "/t/" + nextId("operator");
      const { [community]: cleared, ...drafts } = state.drafts;
      void cleared;
      update({ posts: { ...state.posts, [url]: { url, title, body, community, kind: "Discussion",
        owner: true, author: OPERATOR, index: 1000 + sequence, time: now(), score: 0, comments: [] } }, drafts });
      const sourceEventId = event("SOCIAL_POST_CREATED", url);
      memory.publicContribution(memoryInput(state.posts[url], { body }, sourceEventId));
      void generate(url, { body }, preferOffline, sourceEventId);
      return url;
    },
    comment(url, body, parentId = null) {
      body = body.trim();
      if (!writable(url) || !body || body.length > 800 || commentCount() + state.pending.length >= MAX_COMMENTS) return false;
      const all = threadComments(state, thread(url));
      const parent = all.find(({ id, deleted }) => id === parentId && !deleted);
      if ((parentId && !parent) || (parent?.depth ?? -1) >= depthLimit ||
        all.some((entry) => entry.owner && entry.body === body && entry.parentId === parentId && !entry.deleted)) return false;
      const comment = { id: nextId("comment"), parentId, depth: (parent?.depth ?? -1) + 1,
        owner: true, author: OPERATOR, time: now(), body, score: 0 };
      update({ comments: { ...state.comments, [url]: [...(state.comments[url] ?? []), comment] } });
      const sourceEventId = event("SOCIAL_COMMENT_CREATED", url);
      memory.publicContribution(memoryInput(thread(url), comment, sourceEventId));
      if (comment.depth < depthLimit) void generate(url, comment, false, sourceEventId);
      return true;
    },
    editPost(url, title, body) {
      const post = state.posts[url];
      title = title.trim(); body = body.trim();
      if (!writable(url) || !post || title.length < 3 || title.length > 100 || !body || body.length > 1200) return false;
      cancelThread(url);
      update({ posts: { ...state.posts, [url]: { ...post, title, body, edited: now() } } });
      event("SOCIAL_POST_EDITED", url);
      return true;
    },
    editComment(url, id, body) {
      const comments = state.comments[url] ?? [];
      const item = comments.find((comment) => comment.id === id && comment.owner && !comment.deleted);
      body = body.trim();
      if (!item || !writable(url) || !body || body.length > 800) return false;
      cancelThread(url, id);
      update({ comments: { ...state.comments, [url]: comments.map((comment) => comment === item ? { ...comment, body, edited: now() } : comment) } });
      event("SOCIAL_COMMENT_EDITED", url);
      return true;
    },
    remove(url, id) {
      if (!enabled()) return;
      const post = state.posts[url];
      const comments = state.comments[url] ?? [];
      const item = id ? comments.find((comment) => comment.id === id && comment.owner && !comment.deleted) : post;
      if (!item?.owner || item.deleted) return;
      cancelThread(url, id);
      if (id) update({ comments: { ...state.comments, [url]: comments.map((comment) => comment === item
        ? { ...comment, body: "", deleted: true } : comment) } });
      else update({ posts: { ...state.posts, [url]: { ...post, title: "[Deleted post]", body: "", deleted: true } } });
      event(id ? "SOCIAL_COMMENT_DELETED" : "SOCIAL_POST_DELETED", url);
    },
    draft(community, title, body) {
      if (enabled() && communityAvailable(community, env.access.chapter)) {
        update({ drafts: { ...state.drafts, [community]: { title: title.slice(0, 100), body: body.slice(0, 1200), time: now() } } });
      }
    },
    discardDraft(community) {
      const drafts = { ...state.drafts };
      delete drafts[community];
      if (enabled()) update({ drafts });
    },
    toggle(key, url) {
      if (!enabled() || !thread(url) || !["saved", "hidden"].includes(key)) return;
      const had = state[key].includes(url);
      update({ [key]: had ? state[key].filter((value) => value !== url) : [...state[key], url] });
      if (key === "saved" && !had) event("SOCIAL_THREAD_SAVED", url);
    },
    savedHistorical(url) { if (thread(url)) event("SOCIAL_THREAD_SAVED", url); },
    vote(url, id, value) {
      if (!enabled() || ![-1, 1].includes(value) || !thread(url) || thread(url).deleted) return;
      const item = id ? threadComments(state, thread(url)).find((entry) => entry.id === id) : thread(url);
      if (!item || item.deleted || item.owner) return;
      const key = id ? url + ":" + id : url;
      update({ votes: { ...state.votes, [key]: state.votes[key] === value ? 0 : value } });
    },
    markRead(id) {
      if (enabled()) update({ notifications: state.notifications.map((item) => item.id === id || id === null ? { ...item, read: true } : item) });
    },
    toggleNotifications() { if (enabled()) update({ notificationEnabled: !state.notificationEnabled }); },
    cancelGeneration() { engine?.cancel(); },
  };
}
