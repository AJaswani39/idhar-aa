import { contaminationFrames, TEMPORAL_ENCOUNTERS } from "./cosmicTime.js";
import { INTRANET_ENCOUNTERS, intranetFrames, pickIntranetEncounter } from "./intranet.js";
import { createCommunication } from "./communicationEngine.js";

const PROFILES = {
  ATMOSPHERIC: { wait: 105000, chance: 0.22, tier: 0 },
  STANDARD: { wait: 68000, chance: 0.38, tier: 1 },
  COSMIC: { wait: 49000, chance: 0.52, tier: 2 },
  VENGEANCE: { wait: 35000, chance: 0.64, tier: 3 },
};

export const PRESENCE_LABELS = {
  ...Object.fromEntries(Object.entries(INTRANET_ENCOUNTERS).map(([id, label]) => ["intranet-" + id, label])),
  ...TEMPORAL_ENCOUNTERS, authorized: "Authorized Presence", micro: "Contamination echo", standby: "Standby encounter",
  unanswered: "The Unanswered Connection",
  behind: "Behind the Window",
  repeated: "The Repeated Investigation",
  manifestation: "The Silent Manifestation",
  nothing: "Nothing Happened",
  anomaly: "Environmental anomaly",
  awareness: "Context-sensitive awareness",
};

const AWARENESS = {
  hover: ["soch kya rahe ho, betu?", "awareness"],
  retreat: ["good.", "affection"],
  network: ["phir se, betu?", "recognition"],
  document: ["kitni baar padhoge?", "observation"],
  idle: ["betu?", "recognition"],
  diagnostics: ["main yahin hoon.", "comfort"],
  security: ["tum mehfooz ho, betu.", "comfort"],
};

const ANOMALIES = {
  files: "UNINDEXED_000.txt · directory echo",
  tasks: "PID ----  presence.echo  WAITING",
  diagnostics: "LAST CHECK: 00:00:−01",
  terminal: "DIAGNOSTIC TIMESTAMP: 00:00:−01",
  network: "LAST SIGNAL: BEFORE SESSION",
};

function frame(duration, properties = {}) {
  return { duration, ...properties };
}

export function presenceFrames(id, { roll = 0.5, app, trigger, chapter = 5, callback, settings } = {}) {
  const contamination = contaminationFrames(id, { roll, app, chapter, callback, settings });
  if (contamination) return contamination;
  if (id.startsWith("intranet-")) return intranetFrames(id.slice(9), trigger);
  const linger = Math.round(3200 + roll * 3900);
  switch (id) {
    case "unanswered":
      return [
        frame(1750, { harmonic: "NORMAL_CONNECTION" }),
        frame(linger, { texture: "drone", ambient: 0.68 }),
        ...(roll < 0.18 ? [frame(2400, { texture: "drone", ambient: 0 })] : [
          frame(3800, { texture: "drone", ambient: 0, diagnostic: "INSTANCE LOCATION: PRESENT",
            ...(roll > 0.78 ? { harmonic: "NORMAL_CONNECTION" } : {}) }),
          frame(2600, { shadow: true }),
          ...(roll > 0.42 && roll < 0.78 ? [frame(3400, { reply: ["betu?", "affection"] })] : []),
        ]),
      ];
    case "authorized":
      return [
        frame(18000 + Math.round(roll * 6000), { authorized: true, log: "Authorized manifestation registered. No local witness." }),
        ...(settings?.intensity === "VENGEANCE" && roll > 0.9
          ? [frame(4200, { reply: ["main yahin hoon, betu.", "affection"] })] : []),
      ];
    case "behind":
      return [frame(3200 + Math.round(roll * 2800), { shadow: true, target: app })];
    case "repeated":
      return [
        frame(3600, { diagnostic: "INSTANCE LOCATION: UNRESOLVED", ambient: 0.43, texture: "resonance" }),
        frame(3900 + Math.round(roll * 1700), { diagnostic: "INSTANCE LOCATION: PRESENT", ambient: 0.22, texture: "resonance" }),
        frame(3500, { diagnostic: "CONNECTION DISTANCE: 0", reply: ["betu, kya dhoondh rahe ho?", "comfort"] }),
      ];
    case "manifestation":
      return [
        frame(linger, { dark: 0.12, music: 0.5, texture: "descent", ambient: 0.52 }),
        frame(6300, { dark: 0.26, music: 0.14, texture: "descent", ambient: 0, shadow: true }),
        frame(4600, { dark: 0.16, music: 0.24, shadow: true, reply: ["main yahin hoon, betu.", "affection"] }),
      ];
    case "nothing":
      return [
        frame(linger, { dark: 0.09, texture: "resonance", ambient: 0.5 }),
        frame(5000 + Math.round(roll * 3000), { texture: "resonance", ambient: 0, dark: 0.1, shadow: roll > 0.66 }),
      ];
    case "anomaly":
      return [frame(4800, { diagnostic: ANOMALIES[app], target: app, dark: 0.07, shadow: !ANOMALIES[app] })];
    case "awareness":
      return [frame(3600, { reply: AWARENESS[trigger] ?? AWARENESS.network })];
    default:
      return [];
  }
}

export function presenceCommunication(active) {
  const reply = active?.frames[active.frame]?.reply;
  return reply ? createCommunication(`presence-${active.serial}-${active.frame}`, reply[0], reply[1], "betu") : null;
}

export function createPresenceState() {
  return { active: null, counts: {}, recent: [], explored: 0, lastTick: null,
    lastAction: null, lastCommunication: null, nextAt: null, lastEvent: null, serial: 0, reason: null };
}

export function presenceBlocked(run, input) {
  const { session } = run;
  if (run.phase !== "PLAYING" || run.snapshot || run.system?.panel) return "cinematic";
  if (run.horror.active) return "intrusion";
  if (session.displeasure >= 80 || input?.adaptive) return "pursuit";
  if (input && run.horror.reconciledAt !== null && input.now - run.horror.reconciledAt < 30000) return "recovery cooldown";
  if (session.authorizationSequence || session.interventionDeadline !== null || session.renderer.active ||
      session.terminal.reconnectDeadline !== null || session.chapterV.pendingQuestion) return "story activity";
  if (session.behavior.messages.length || input?.communication ||
      (session.displeasure >= 60 && !session.behavior.warningsAcknowledged.includes("warning-EXASPERATED"))) return "communication";
  if (input?.hidden) return "workstation inactive";
  return null;
}

export function cancelPresence(state, reason, now) {
  if (!state.active) return state;
  return { ...state, active: null, reason, lastEvent: now ?? state.lastEvent, lastTick: null,
    nextAt: Math.max(state.nextAt ?? 0, (now ?? state.lastTick ?? 0) + 18000) };
}

function startPresence(state, id, input, trigger) {
  const serial = state.serial + 1;
  const profile = PROFILES[input.settings.intensity] ?? PROFILES.STANDARD;
  return {
    ...state, serial, reason: null, lastEvent: input.now,
    counts: { ...state.counts, [id]: (state.counts[id] ?? 0) + 1 },
    nextAt: input.now + profile.wait * (1.05 + input.roll * 0.85),
    active: { id, trigger, serial, frame: 0, app: input.app, frames: presenceFrames(id, { ...input, trigger, roll: input.presenceVariation ?? input.roll }) },
  };
}

export function advancePresence(state, serial, index, now) {
  if (state.active?.serial !== serial || state.active.frame !== index) return state;
  return index + 1 < state.active.frames.length
    ? { ...state, active: { ...state.active, frame: index + 1 } }
    : { ...state, active: null, reason: "completed", lastEvent: now };
}

export function observePresence(run, signal, input) {
  if (!input || run.phase !== "PLAYING") return run.presence;
  const original = run.presence;
  const { now, app } = input;
  const profile = PROFILES[input.settings.intensity] ?? PROFILES.STANDARD;
  const prior = original.recent.filter(({ time }) => now - time <= 90000);
  const interactive = signal !== "observe";
  const block = presenceBlocked(run, input);
  let state = {
    ...original, lastTick: block ? null : now,
    explored: original.explored + (block || original.lastTick === null ? 0 : Math.min(8500, now - original.lastTick)),
    lastAction: interactive ? now : original.lastAction ?? now,
    lastCommunication: block === "communication" ? now : original.lastCommunication,
    recent: interactive && signal !== "activity" ? [...prior, { signal, time: now }].slice(-32) : prior,
    nextAt: original.nextAt ?? now + profile.wait * (0.7 + input.roll * 0.45),
  };

  if (block) return cancelPresence(state, block, now);
  input = { ...input, chapter: run.session.story.chapter,
    callback: run.session.behavior.locationQueries > 0 || run.session.terminal.disconnectAttempted };
  if (state.active) {
    const { id, trigger, app: target } = state.active;
    if (id.startsWith("intranet-") && signal.startsWith("app:") && app !== "browser") return cancelPresence(state, "browser closed", now);
    if (id === "standby" && interactive) return cancelPresence(state, "desktop restored", now);
    if (id === "awareness" && trigger === "hover" && signal === "terminate") return cancelPresence(state, "interaction changed", now);
    if (id === "awareness" && trigger === "hover" && signal === "retreat") {
      return { ...state, active: { ...state.active, trigger: "retreat", frame: state.active.frame + 1,
        frames: [...state.active.frames, ...presenceFrames("awareness", { trigger: "retreat" })] } };
    }
    if ((id === "behind" || id === "anomaly") && signal.startsWith("app:") && app !== target) {
      return cancelPresence(state, "window changed", now);
    }
    return state;
  }
  if (signal === "standby") return startPresence(state, "standby", input);
  if (signal === "temporal-scan" && run.session.story.chapter >= 5 && !state.counts.before) return startPresence(state, "before", input);
  if (state.explored < 22000 || (state.lastCommunication !== null && now - state.lastCommunication < 12000)) return state;
  const chapter = run.session.story.chapter;
  const repeats = prior.filter((entry) => entry.signal === signal).length + 1;
  const ready = now >= state.nextAt;
  const canPrompt = chapter >= 3 && profile.tier >= 1 && ready;
  let trigger;
  if (canPrompt && signal === "security-check" && repeats >= 2 && input.roll < profile.chance / 2) trigger = "security";
  if (canPrompt && signal === "hover") trigger = "hover";
  if (canPrompt && signal === "app:diagnostics" && repeats >= 3) trigger = "diagnostics";
  if (canPrompt && signal.startsWith("document:") && repeats >= 3) trigger = "document";
  if (canPrompt && signal === "app:network" && repeats >= 3) trigger = "network";
  if (canPrompt && signal === "observe" && now - state.lastAction >= 105000) trigger = "idle";
  const seen = (id) => state.counts[id] ?? 0;
  if (trigger === "network" && profile.tier >= 2 && !seen("repeated")) return startPresence(state, "repeated", input);
  if (trigger && !state.counts[`awareness:${trigger}`] && seen("awareness") < 4) {
    state = startPresence(state, "awareness", input, trigger);
    return { ...state, counts: { ...state.counts, [`awareness:${trigger}`]: 1 } };
  }
  if (signal === "activity" || !ready || input.roll >= profile.chance) return state;

  if (app === "browser" && signal.startsWith("intranet:") && !input.settings.disableJumpscares &&
      input.presenceVariation > 0.62 && input.roll < profile.chance * 0.42) {
    const id = pickIntranetEncounter({ signal, chapter, tier: profile.tier,
      variation: (input.presenceVariation - 0.62) / 0.38, repeats, counts: state.counts });
    if (id) {
      const observed = prior.findLast((entry) => ["intranet:disconnect", "intranet:research", "app:network"].includes(entry.signal));
      return startPresence(state, "intranet-" + id, input, observed?.signal);
    }
  }

  const candidates = [];
  if (chapter >= 2 && profile.tier >= 1 && input.presenceVariation > 0.72) {
    if (!seen("missing")) candidates.push("missing");
    if (chapter >= 3 && !seen("reversal")) candidates.push("reversal");
    if (chapter >= 4 && profile.tier >= 2 && !seen("authority")) candidates.push("authority");
    if (chapter >= 5 && !seen("before")) candidates.push("before");
    if (seen("micro") < 2) candidates.push("micro");
  }
  if (chapter >= 4 && profile.tier >= 2 && !seen("authorized") && input.presenceVariation > 0.8 &&
      ["tasks", "services", "security", "events"].includes(app)) candidates.push("authorized");
  if (run.contamination.standby && signal === "observe" && chapter >= 2 &&
      profile.tier >= 1 && now - state.lastAction >= 65000 && !seen("standby")) candidates.push("standby");
  if (seen("anomaly") < 2) candidates.push("anomaly");
  if (chapter >= 2 && profile.tier >= 1 && !seen("unanswered")) candidates.push("unanswered");
  if (chapter >= 2 && profile.tier >= 1 && !seen("nothing")) candidates.push("nothing");
  if (chapter >= 3 && app && signal.startsWith("app:") && seen("behind") < 2) candidates.push("behind");
  if (chapter >= 5 && profile.tier === 3 && !seen("manifestation")) candidates.push("manifestation");
  if (!candidates.length) return state;
  const pick = Math.min(candidates.length - 1, Math.floor(input.roll / profile.chance * candidates.length));
  return startPresence(state, candidates[pick], input);
}
