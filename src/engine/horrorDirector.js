export const HORROR_SETTINGS = {
  ATMOSPHERIC: { label: "Atmospheric", probability: 0.1, rest: 85000, visibility: 0.16 },
  STANDARD: { label: "Standard", probability: 0.28, rest: 54000, visibility: 0.32 },
  COSMIC: { label: "Cosmic", probability: 0.47, rest: 38000, visibility: 0.5 },
  VENGEANCE: { label: "Con Badi Vengeance", probability: 0.7, rest: 27000, visibility: 0.65 },
};
const KEY = "idhar-aa.horror";
export const DEFAULT_HORROR = { intensity: "STANDARD", disableJumpscares: false, atmosphericAudio: true };
const WINDOWS = { files: "betu, idhar dekho.", terminal: "i am talking to you, betu.", music: "INSTANCE 0 COMMUNICATION HAS PRIORITY" };

export function readHorrorSettings() {
  try {
    const saved = JSON.parse(globalThis.localStorage.getItem(KEY));
    return {
      intensity: Object.hasOwn(HORROR_SETTINGS, saved?.intensity) ? saved.intensity : DEFAULT_HORROR.intensity,
      disableJumpscares: saved?.disableJumpscares === true,
      atmosphericAudio: saved?.atmosphericAudio !== false,
    };
  } catch {
    return DEFAULT_HORROR;
  }
}

export function saveHorrorSettings(settings) {
  try {
    globalThis.localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Settings still apply in memory when browser storage is unavailable.
  }
}

export const HORROR_EVENTS = {
  caps: { label: "Cosmic Caps Lock", intensity: "severe", priority: 6, cooldown: 0, max: 1,
    presentation: "caps", recovery: "warning", frames: [{ duration: 1650, harmonic: "TRITONE_MARCATO" }] },
  brink: { label: "Tritonefinity interruption", intensity: "severe", priority: 7, cooldown: 4500, max: 1,
    presentation: "caps", recovery: "final-warning",
    frames: [{ duration: 420 }, { duration: 2050, harmonic: "PETRUSHKA" }] },
  keenchh: { label: "Digital Kaan Keenchh", intensity: "severe", priority: 6, cooldown: 0, max: 1,
    presentation: "distortion", recovery: "correction", frames: [{ duration: 1460, harmonic: "DOMINANT_SHARP_FIVE" }] },
  proximity: { label: "Cosmic proximity", intensity: "moderate", priority: 5, cooldown: 0, max: 1,
    presentation: "proximity", recovery: "resume", frames: [{ duration: 2400, harmonic: "NORMAL_CONNECTION" }] },
  window: { label: "Window intrusion", intensity: "moderate", priority: 3, cooldown: 70000, max: 2,
    presentation: "window", recovery: "resume", frames: [{ duration: 2350 }] },
  phantom: { label: "Phantom manifestation", intensity: "ambient", priority: 1, cooldown: 50000, max: 3,
    presentation: "phantom", recovery: "resume", frames: [{ duration: 1850 }] },
  pursuitGap: { label: "Interrupted pursuit", intensity: "moderate", priority: 4, cooldown: 16000, max: 1,
    presentation: "stillness", recovery: "resume", frames: [{ duration: 2800 }] },
  reprise: { label: "Atmospheric reprise", intensity: "ambient", priority: 1, cooldown: 42000, max: 1,
    presentation: "reprise", recovery: "resume", frames: [{ duration: 2250 }] },
  falseSummons: { label: "False summons", intensity: "moderate", priority: 5, cooldown: 0, max: 1,
    presentation: "blackout", recovery: "resume", frames: [{ duration: 1500 }, { duration: 2600, harmonic: "MAJOR_NINTH" }] },
};

export function createHorrorState() {
  return { active: null, counts: {}, lastAt: null, notice: null, serial: 0, eligibleSince: null, reconciledAt: null };
}

export function horrorBlocked(session) {
  return session.interventionDeadline !== null || Boolean(session.authorizationSequence) || session.renderer.active ||
    session.terminal.reconnectDeadline !== null || Boolean(session.chapterV.pendingQuestion);
}

export function chooseIntrusion(run, signal, input) {
  if (!input || run.phase !== "PLAYING" || run.snapshot || run.system?.panel || horrorBlocked(run.session) ||
      run.session.displeasure >= 100) return null;
  const { horror, session } = run;
  const { now, settings, roll = 1, adaptive, app } = input;
  const since = now - (horror.lastAt ?? horror.eligibleSince ?? now);
  const profile = HORROR_SETTINGS[settings.intensity] ?? HORROR_SETTINGS.STANDARD;
  const quiet = !session.behavior.messages.length && !input.communication;
  const candidates = [];
  const optionalCorruption = settings.intensity !== "ATMOSPHERIC" && !settings.disableJumpscares;
  if (signal === "observe" && quiet && optionalCorruption) {
    if (adaptive && session.displeasure >= 90 && roll < profile.probability * 0.42) candidates.push("pursuitGap");
    if (settings.intensity === "VENGEANCE" && horror.reconciledAt !== null && now - horror.reconciledAt >= 36000 &&
        !input.musicBusy && session.displeasure < 80 && roll < profile.probability * 0.55) candidates.push("reprise");
  }
  if (session.displeasure >= 80 && (signal === "severe" || signal === "observe")) candidates.push("caps");
  if (signal === "disregard" && ["warning", "final-warning"].includes(horror.notice) && session.displeasure >= 80) candidates.push("keenchh");
  if (signal === "observe" && adaptive && session.displeasure >= 95) candidates.push("brink");
  if ((signal === "proximity" || signal === "observe") && session.behavior.locationQueries >= 3 && session.story.chapter >= 3) candidates.push("proximity");
  if (!run.presence?.active && quiet && since >= profile.rest && roll < profile.probability) {
    if (signal === "close-files" || (signal === "observe" && !app)) candidates.push("phantom");
    if (signal === "observe" && session.story.chapter >= 2 && WINDOWS[app] && settings.intensity !== "ATMOSPHERIC") candidates.push("window");
  }
  return candidates
    .filter((id) => {
      const event = HORROR_EVENTS[id];
      const optional = event.priority <= 3;
      return (horror.counts[id] ?? 0) < event.max && since >= event.cooldown * (optional ? profile.rest / 54000 : 1) &&
        (!horror.active || event.priority > HORROR_EVENTS[horror.active.id].priority);
    })
    .sort((a, b) => HORROR_EVENTS[b].priority - HORROR_EVENTS[a].priority)[0] ?? null;
}

export function startIntrusion(state, id, now, app, roll = 0) {
  const serial = state.serial + 1;
  return {
    ...state, serial, lastAt: now,
    counts: { ...state.counts, [id]: (state.counts[id] ?? 0) + 1 },
    active: { id, serial, frame: 0, app,
      ...(id === "pursuitGap" ? { resume: roll < 0.08 ? "immediate" : roll < 0.16 ? "fade" : "pulse" } : {}),
    },
  };
}

export function advanceIntrusion(state, serial, frame) {
  const { active } = state;
  if (!active || active.serial !== serial || active.frame !== frame) return state;
  const event = HORROR_EVENTS[active.id];
  if (frame + 1 < event.frames.length) return { ...state, active: { ...active, frame: frame + 1 } };
  return { ...state, active: null, notice: event.recovery === "resume" ? state.notice : event.recovery };
}

export function windowMessage(app) {
  return WINDOWS[app];
}

export function proximityText(count) {
  if (count < 2) return "INSTANCE LOCATION: UNRESOLVED";
  if (count === 2) return "INSTANCE LOCATION: NEARBY";
  return "INSTANCE LOCATION: PRESENT\nDISTANCE: 0";
}
