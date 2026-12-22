import { MEMORY_EVENTS } from "./memory/memoryRules.js";
import { SOCIAL_EVENTS } from "../coneverse/social.js";
import { appendSystemEvents } from "./systemEventBus.js";

const EPOCH = 8 * 3600 + 43 * 60 + 19;
const DAY = 86400;
const RATES = { ordinary: 1, accelerated: 8, reversed: -1, impossible: 0, frozen: 0, synchronized: 0 };

export const TEMPORAL_ENCOUNTERS = {
  missing: "The Missing Minute",
  reversal: "Time Reversal",
  authority: "Temporal Authority",
  before: "Before Initialization",
};

export function createCosmicTime() {
  return { anchor: null, seconds: EPOCH, mode: "ordinary", display: null };
}

export function cosmicSeconds(clock, now) {
  const elapsed = clock.anchor === null ? 0 : Math.max(0, now - clock.anchor) / 1000;
  return clock.seconds + elapsed * RATES[clock.mode];
}

export function cosmicTimeText(clock, now) {
  if (clock.display !== null) return clock.display;
  const total = ((Math.floor(cosmicSeconds(clock, now)) % DAY) + DAY) % DAY;
  return [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60]
    .map((part) => String(part).padStart(2, "0")).join(":");
}

export function setCosmicTime(clock, now, change = {}) {
  return {
    anchor: now,
    seconds: cosmicSeconds(clock, now) + (change.jump ?? 0),
    mode: change.mode ?? "ordinary",
    display: change.display ?? null,
  };
}

export const CONTAMINATION_LEVELS = [
  { label: "Stable", permission: "Local operator", description: "Standard process", tint: 0 },
  { label: "Residual", permission: "Operator · association pending", description: "Resident process", tint: 0.12 },
  { label: "Entangled", permission: "Operator · connection retained", description: "Endpoint-bound process", tint: 0.24 },
  { label: "Synchronized", permission: "Operator · Instance 0 association", description: "Manifestation interface", tint: 0.38 },
];

const HISTORICAL = [
  { id: "bootstrap", time: "PRESESSION", text: "Workstation image sealed. The preparation report contains no operator name." },
  { id: "archive", time: "UNRESOLVED", category: "CLASSIFIED", text: "Historical synchronization record recovered without a source timestamp." },
];

export function createContamination() {
  return { clock: createCosmicTime(), logs: HISTORICAL, standby: true };
}

export function contaminationLevel(session) {
  const chapter = session.story.chapter;
  return chapter >= 5 ? 3 : chapter >= 3 ? 2 : chapter === 2 ? 1 : 0;
}

export function reduceContamination(before, next, action) {
  let state = next.contamination;
  const now = action.now ?? action.input?.now ?? action.horrorInput?.now ?? before.presence.lastTick ?? state.clock.anchor ?? 0;
  const oldEncounter = before.presence.active;
  const encounter = next.presence.active;
  const changed = oldEncounter !== encounter;
  const frame = encounter?.frames[encounter.frame];
  const prior = oldEncounter?.frames[oldEncounter.frame];
  let change;
  if (next.phase === "COSMIC_SILENCE" && before.phase !== next.phase) {
    change = { mode: "frozen", display: cosmicTimeText(state.clock, now) };
  } else if (!next.snapshot && changed && (prior?.clock || frame?.clock)) {
    change = frame?.clock ?? {};
  } else if (state.clock.anchor === null && before.phase === "BOOTING" && next.phase === "PLAYING") {
    change = {};
  }
  if (change) state = { ...state, clock: setCosmicTime(state.clock, now, change) };
  if (action.type === "contamination-power" && next.phase === "PLAYING" && state.standby !== action.enabled) {
    state = { ...state, standby: action.enabled };
  }

  const entries = [];
  const social = action.type === "social-event" && action.event;
  if (!next.snapshot && next.phase === "PLAYING" && !next.system.panel && social &&
    SOCIAL_EVENTS.includes(social.kind) && /^social-\d+$/.test(social.id) &&
    /^[a-z0-9-]{1,40}$/.test(social.threadId)) {
    const label = social.kind.slice(7).replaceAll("_", " ").toLowerCase();
    entries.push({ id: social.id, service: "Keenchhit", kind: social.kind, threadId: social.threadId,
      category: "SYSTEM", text: "Keenchhit · " + label + "." });
  }
  if (!next.snapshot && next.phase === "PLAYING" && !next.system.panel && social &&
    MEMORY_EVENTS.includes(social.kind) && /^social-\d+$/.test(social.id) && /^[a-z0-9-]{1,40}$/.test(social.threadId)) {
    const memoryEvents = appendSystemEvents(state.memoryEvents ?? [], [{
      id: social.id, kind: social.kind, threadId: social.threadId, service: "Memoryfinity",
      text: "Fictional memory lifecycle event.", category: "SYSTEM",
    }], cosmicTimeText(state.clock, now));
    if (memoryEvents !== state.memoryEvents) state = { ...state, memoryEvents };
  }
  if (before.session.story.chapter !== next.session.story.chapter) {
    entries.push({ id: `chapter-${next.session.story.chapter}`, text: "Workstation permissions reclassified." });
  }
  if (before.phase === "NULL_ZONE" && next.phase === "PLAYING") {
    entries.push({ id: "return", text: "Isolation report received. An endpoint remained associated." });
  }
  if (encounter && changed && frame?.log) {
    entries.push({ id: `encounter-${encounter.serial}-${encounter.frame}`, text: frame.log,
      category: frame.eventCategory ?? (frame.clock ? "TEMPORAL" : "MANIFESTATION"),
      kind: frame.intranet ? "INTRANET_ANOMALY" : frame.clock ? "TEMPORAL_ANOMALY" : "MANIFESTATION_DETECTED",
      service: frame.intranet ? "ConeBrowser" : frame.clock ? "cosmictime.sys" : "presence.sys",
      ...(frame.clock?.mode === "reversed" || frame.intranet === "thread" ? { time: "03:69:420" } : {}),
    });
  }
  if (changed && frame?.reply) {
    entries.push({ id: `presence-harmonic-${encounter.serial}-${encounter.frame}`, category: "HARMONIC",
      kind: "COSMIC_COMMUNICATION", service: "harmonicd.exe", text: "Cosmic communication registered." });
  }
  if (!next.snapshot && changed && prior?.clock?.mode === "reversed") {
    entries.push({ id: `clock-restored-${oldEncounter.serial}`, category: "TEMPORAL",
      kind: "TEMPORAL_RESTORED", service: "cosmictime.sys", text: "Normal temporal operation restored." });
  }
  if (before.session.chimeCount !== next.session.chimeCount) {
    entries.push({ id: `connection-${next.session.chimeCount}`, category: "HARMONIC", text: "Connection chime registered." });
  }
  for (const message of next.session.behavior.messages) {
    if (!before.session.behavior.messages.includes(message)) entries.push({ id: `harmonic-${message}`,
      category: "HARMONIC", kind: "COSMIC_COMMUNICATION", service: "harmonicd.exe", text: "Cosmic communication registered." });
  }
  if (before.system.entry !== next.system.entry && next.system.entry) entries.push(next.system.entry);
  if (before.session.terminal.reconnectDeadline === null && next.session.terminal.reconnectDeadline !== null) {
    entries.push({ id: `endpoint-${next.session.behavior.disconnectionAttempts}`, category: "NETWORK", kind: "OPERATOR_ENDPOINT_RETAINED",
      text: "Workstation endpoint disconnected. Operator endpoint remains connected." });
  }
  if (action.command === "restart" && next.system.entry !== before.system.entry && next.system.restartEcho) {
    entries.push({ id: "impossible-restart", kind: "WORKSTATION_RESTART", time: "BEFORE REQUEST",
      service: "coneos_kernel.sys", text: "Restart completed before the request was received." });
  }
  const logs = appendSystemEvents(state.logs, entries, cosmicTimeText(state.clock, now));
  return logs === state.logs ? state : { ...state, logs };
}

export function contaminationFrames(id, { roll = 0.5, app, chapter = 5, callback, settings } = {}) {
  switch (id) {
    case "missing": return [
      { duration: 3200, clock: { mode: "accelerated", jump: 60 }, log: "An extra minute was recorded. No request to advance the clock was logged." },
      { duration: 3600, diagnostic: "CST OFFSET: UNEXPLAINED" },
    ];
    case "reversal": return [
      { duration: 8000, clock: { mode: "reversed" }, log: "Cosmic Standard Time reported a negative interval." },
    ];
    case "authority": return [
      { duration: 4200, clock: { mode: "synchronized", display: "abhi, betu." }, log: "Clock ownership changed to Instance 0." },
      { duration: 1800, clock: { mode: "impossible", display: "03:69:420" } },
    ];
    case "before": return [
      { duration: 2750, clock: { mode: "frozen", display: "00:00:00" } },
      { duration: 5600, clock: { mode: "synchronized", display: "BEFORE INITIALIZATION" },
        diagnostic: "INSTANCE 0 CONNECTION ESTABLISHED BEFORE WORKSTATION CREATION",
        log: "Association timestamp predates workstation creation. No earlier workstation record exists." },
    ];
    case "micro": {
      const signal = roll > 0.72 ? "INCOMPLETE_CONNECTION" : undefined;
      const diagnostics = { files: "Creation index · BEFORE INITIALIZATION", tasks: "PID ----  watchkeeper.echo  SUSPENDED",
        services: "mummyjaan.exe · STATUS: PRESENT", security: "INSTANCE LOCATION: PRESENT",
        recovery: "Startup completed before restart request.", events: "Manifestation recorded. No local witness.",
        deleted: "The deleted directory contains a new echo.", calendar: "Appointment received without an organizer.",
        system: "Permission label resynchronized.",
        terminal: callback ? "Previous endpoint request echoed without a sender." : "TIMESTAMP: 00:00:−01",
        network: callback ? "Previous connection inquiry echoed without a sender." : "LAST SIGNAL: BEFORE SESSION" };
      return [{ duration: 5300, micro: true, target: app, harmonic: signal, diagnostic: diagnostics[app],
        log: ["services", "security", "recovery", "events"].includes(app)
          ? "A service manifestation was logged without a local witness."
          : "A temporary display discrepancy resolved without changes to user records." }];
    }
    case "standby": {
      const eyes = chapter >= 2 && settings?.intensity !== "ATMOSPHERIC" && roll > 0.66;
      return [
        { duration: 5400, screensaver: "stars", music: 0.26 },
        { duration: 7600, screensaver: eyes ? chapter >= 4 && roll > 0.87 ? "silhouette" : "eyes" : "stars",
          music: 0.12, ...(eyes && roll > 0.77 ? { reply: ["so gaye, betu?", "observation"] } : {}) },
      ];
    }
    default: return null;
  }
}

export const COSMIC_UTILITIES = [
  ["time", "Cosmic Time and Temporal Diagnostics"], ["system", "Cosmic System Properties"],
  ["events", "Cosmic Event Viewer"], ["calendar", "Cosmic Calendar"],
  ["deleted", "Cosmic Recycle Bin"], ["screensaver", "Cosmic Screensaver"], ["power", "Cosmic Power Manager"],
  ["services", "Cosmic Service Manager"], ["security", "Cosmic Security Center"], ["recovery", "Cosmic Recovery Environment"],
];
