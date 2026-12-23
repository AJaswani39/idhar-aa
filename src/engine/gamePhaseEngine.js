import { createSystemServices, reduceSystemServices } from "./systemServices.js";
import { createContamination, reduceContamination } from "./cosmicTime.js";
import { advancePresence, cancelPresence, createPresenceState, observePresence, presenceBlocked } from "./presenceEngine.js";
import { advanceIntrusion, chooseIntrusion, createHorrorState, horrorBlocked, startIntrusion, HORROR_EVENTS } from "./horrorDirector.js";
import { CHAPTER_V_CONCLUSION, reduceChapterV } from "./chapterVEngine.js";
import { applyRendererFrame, canRestoreRenderer, DIAGNOSTIC_SAMPLES, FAILSAFE_SCENES } from "./rendererEngine.js";
import { RENDERER_INTEGRITY } from "./communicationEngine.js";
import { AUDIO_CONTEXT, COSMIC_HARMONICS } from "./cosmicHarmonicRegistry.js";
import { DREAD_EVENTS, DREAD_SCENES, getDreadScene } from "./dreadEngine.js";
import { NULL_ZONE_RECORDS, NZ_STAGE, reduceNullZone } from "./nullZoneEngine.js";
import { CLASSIFIED_DOCUMENTS, SEALED_DOCUMENT } from "./archiveEngine.js";
import { COSMIC_ACTIONS, COSMIC_STATES, getCosmicState } from "./cosmicEngine.js";
import { COSMIC_EVENTS, createCosmicSession, reduceCosmicSession } from "./cosmicEventEngine.js";
import { DEATH_GATE_TRIGGERS, ENDINGS, selectEnding, SUMMONING_CHOICES } from "./consequenceEngine.js";
import { getMissionChapters, isChapterVReady } from "./missionEngine.js";
import { DOCUMENTS } from "./storyEngine.js";
import { parseTerminalCommand } from "./terminalEngine.js";

export const GAME_PHASES = {
  TITLE: "TITLE",
  BOOTING: "BOOTING",
  PLAYING: "PLAYING",
  NULL_ZONE: "NULL_ZONE",
  DREAD: "DREAD",
  FAILSAFE: "FAILSAFE",
  CHAPTER_V_CONCLUSION: "CHAPTER_V_CONCLUSION",
  COSMIC_SILENCE: "COSMIC_SILENCE",
  COSMIC_VENGEANCE: "COSMIC_VENGEANCE",
  SUMMONING: "SUMMONING",
  DEEP_BLACK_PRELUDE: "DEEP_BLACK_PRELUDE",
  DEEP_BLACK_SILENCE: "DEEP_BLACK_SILENCE",
  CONSEQUENCE: "CONSEQUENCE",
  ENDING: "ENDING",
};

const PHASE = GAME_PHASES;

export function createRunState(startImmediately = false) {
  return {
    phase: startImmediately ? PHASE.BOOTING : PHASE.TITLE,
    session: createCosmicSession(),
    horror: createHorrorState(),
    presence: createPresenceState(),
    contamination: createContamination(),
    system: createSystemServices(),
    snapshot: null,
    endingId: null,
    consequenceId: null,
    scene: 0,
    dreadScene: null,
    failsafeScene: null,
  };
}

function getTrigger(action) {
  if (action.type === "open-archive") {
    return action.id === SEALED_DOCUMENT.id ? DEATH_GATE_TRIGGERS.SEALED : DEATH_GATE_TRIGGERS.CLASSIFIED;
  }
  if (action.type === "displeasure") {
    if (action.change === COSMIC_ACTIONS.TERMINATE_INSTANCE) return DEATH_GATE_TRIGGERS.TERMINATION;
    if (action.change === COSMIC_ACTIONS.DISCONNECT_NETWORK) return DEATH_GATE_TRIGGERS.DISCONNECTION;
  }
  if (action.type === "terminal-command" && parseTerminalCommand(action.input) === "cosmic --disconnect") {
    return DEATH_GATE_TRIGGERS.DISCONNECTION;
  }
  return DEATH_GATE_TRIGGERS.OTHER;
}

function captureSnapshot(session, action) {
  const { behavior, story } = session;
  const mission = getMissionChapters(session).at(-1);
  return Object.freeze({
    chapter: story.chapter,
    chapterTitle: mission.title,
    objectivesResolved: mission.completed,
    objectivesRequired: mission.total,
    ordinaryDocuments: Object.freeze([...story.recoveredDocuments]),
    classifiedDocuments: Object.freeze([...session.classifiedOpened]),
    nullZoneRecords: Object.freeze([...session.nullZone.recoveredRecords]),
    nullZoneRecordTotal: NULL_ZONE_RECORDS.length,
    nullZoneCompleted: session.nullZone.stage === NZ_STAGE.COMPLETE,
    researchTotal: DOCUMENTS.length + CLASSIFIED_DOCUMENTS.length,
    terminationAttempts: behavior.terminationAttempts,
    disconnectionAttempts: behavior.disconnectionAttempts,
    apologies: behavior.apologies,
    warningsAcknowledged: Object.freeze([...behavior.warningsAcknowledged]),
    sealedOpened: session.sealedOpened,
    nullZoneAuthorized: session.triggeredEvents.includes(COSMIC_EVENTS.NULL_ZONE_AUTHORIZED),
    trigger: getTrigger(action),
  });
}

export function getRunAudioContext(run) {
  if (run.system.panel) return AUDIO_CONTEXT.SILENT;
  switch (run.phase) {
    case PHASE.BOOTING:
    case PHASE.PLAYING:
      if (run.horror.active && !["phantom", "reprise"].includes(HORROR_EVENTS[run.horror.active.id].presentation)) return AUDIO_CONTEXT.HORROR;
      return run.session.authorizationSequence || run.session.interventionDeadline !== null
        ? AUDIO_CONTEXT.SILENT : run.session.renderer.active ? AUDIO_CONTEXT.DIAGNOSTICS : AUDIO_CONTEXT.GAMEPLAY;
    case PHASE.FAILSAFE:
      return getFailsafeFrame(run).playHarmonic ? AUDIO_CONTEXT.FAILSAFE : AUDIO_CONTEXT.SILENT;
    case PHASE.DREAD:
      return run.dreadScene === "renderer" ? AUDIO_CONTEXT.RENDERER :
        run.scene > 0 ? AUDIO_CONTEXT.HORROR : AUDIO_CONTEXT.SILENT;
    case PHASE.NULL_ZONE:
      return run.session.nullZone.stage === NZ_STAGE.CONNECTED || run.session.nullZone.stage === NZ_STAGE.MESSAGE
        ? AUDIO_CONTEXT.MANIFESTATION : AUDIO_CONTEXT.SILENT;
    case PHASE.CHAPTER_V_CONCLUSION:
      return CHAPTER_V_CONCLUSION[run.scene].communication ? AUDIO_CONTEXT.CINEMATIC : AUDIO_CONTEXT.SILENT;
    case PHASE.DEEP_BLACK_PRELUDE:
      return AUDIO_CONTEXT.PRELUDE;
    default:
      return AUDIO_CONTEXT.SILENT;
  }
}

export function getFailsafeFrame(run) {
  return FAILSAFE_SCENES[run.failsafeScene][run.scene];
}

export function getSceneDuration(run) {
  switch (run.phase) {
    case PHASE.FAILSAFE: return getFailsafeFrame(run).duration;
    case PHASE.CHAPTER_V_CONCLUSION: return CHAPTER_V_CONCLUSION[run.scene].duration;
    case PHASE.DREAD: return DREAD_SCENES[run.dreadScene][run.scene].duration;
    case PHASE.COSMIC_SILENCE: return 5000;
    case PHASE.COSMIC_VENGEANCE: return 6000;
    case PHASE.DEEP_BLACK_PRELUDE: return COSMIC_HARMONICS.VOID_PRELUDE.duration * 1000 + 250;
    case PHASE.DEEP_BLACK_SILENCE: return run.scene === -1 ? 5000 : 6000;
    case PHASE.CONSEQUENCE:
      return run.scene === -1 ? 650 : ENDINGS[run.endingId].steps[run.scene].duration;
    default: return null;
  }
}

export function reduceGamePhase(run, action) {
  const base = reduceHorror(run, action);
  const system = reduceSystemServices(base, action);
  const next = system === base.system ? base : { ...base, system };
  const input = action.input ?? action.horrorInput;
  const block = presenceBlocked(next, input);
  let presence = next.presence;
  if (block) {
    presence = cancelPresence(presence, block, input?.now ?? action.now);
    if (presence.lastTick !== null) presence = { ...presence, lastTick: null };
    if (block === "communication" && input?.now !== undefined && presence.lastCommunication !== input.now) {
      presence = { ...presence, lastCommunication: input.now };
    }
  }
  if (action.type === "presence-cancel") presence = cancelPresence(presence, action.reason, action.now);
  if (action.type === "presence-frame" && !block) {
    presence = advancePresence(presence, action.serial, action.frame, action.now);
  }
  if (action.type === "presence-action" || (action.type === "horror-check" && action.signal === "observe")) {
    presence = observePresence({ ...next, presence }, action.signal,
      input && { ...input, roll: input.presenceRoll ?? input.roll });
  }
  const ready = presence === next.presence ? next : { ...next, presence };
  const contamination = reduceContamination(run, ready, action);
  return contamination === ready.contamination ? ready : { ...ready, contamination };
}

function reduceHorror(run, action) {
  let next = reducePhase(run, action);
  if (next.horror.active && (next.phase !== PHASE.PLAYING || horrorBlocked(next.session) ||
      (["phantom", "pursuitGap", "reprise"].includes(next.horror.active.id) && next.session.behavior.messages.length > 0))) {
    next = { ...next, horror: { ...next.horror, active: null } };
  }
  if (next.phase === PHASE.PLAYING && action.type === "session" && next.session !== run.session) {
    if (next.session.displeasure < 80 && (next.horror.notice || run.session.displeasure >= 80)) {
      const reconciledAt = run.session.displeasure >= 80
        ? (action.horrorInput?.pursuitStarted ? action.horrorInput.now : null) : next.horror.reconciledAt;
      next = { ...next, horror: { ...next.horror, notice: null, reconciledAt } };
    }
    if (run.session.displeasure < 80 && next.session.displeasure >= 80) return checkIntrusion(next, "severe", action.horrorInput);
    if (run.session.behavior.locationQueries < 3 && next.session.behavior.locationQueries === 3) {
      return checkIntrusion(next, "proximity", action.horrorInput);
    }
  }
  return next;
}

function checkIntrusion(run, signal, input) {
  if (!input || run.phase !== PHASE.PLAYING) return run;
  const ready = run.horror.eligibleSince === null
    ? { ...run, horror: { ...run.horror, eligibleSince: input.now } } : run;
  const id = chooseIntrusion(ready, signal, input);
  return id ? { ...ready, horror: startIntrusion(ready.horror, id, input.now, input.app, input.roll) } : ready;
}

function reducePhase(run, action) {
  switch (action.type) {
    case "horror-check":
      return checkIntrusion(run, action.signal, action.input);
    case "horror-frame": {
      if (run.phase !== PHASE.PLAYING) return run;
      const horror = advanceIntrusion(run.horror, action.serial, action.frame);
      return horror === run.horror ? run : { ...run, horror };
    }
    case "horror-dismiss":
      return run.phase === PHASE.PLAYING && run.horror.notice
        ? { ...run, horror: { ...run.horror, notice: null } } : run;
    case "horror-window":
      return run.horror.active?.id === "phantom" || (run.horror.active?.id === "window" && run.horror.active.app !== action.app)
        ? { ...run, horror: { ...run.horror, active: null } } : run;
    case "initialize":
      return run.phase === PHASE.TITLE ? { ...run, phase: PHASE.BOOTING } : run;
    case "boot-complete":
      if (run.system.panel) return run;
      return run.phase === PHASE.BOOTING ? { ...run, phase: PHASE.PLAYING } : run;
    case "session": {
      if (run.system.panel && action.action.type !== "intervention-due") return run;
      if (run.phase !== PHASE.BOOTING && run.phase !== PHASE.PLAYING && run.phase !== PHASE.DREAD && run.phase !== PHASE.FAILSAFE) return run;
      if (action.action.type === "anticipate" && run.phase !== PHASE.PLAYING) return run;
      const dreadScene = run.phase === PHASE.PLAYING ? getDreadScene(run.session, action.action) : null;
      if (dreadScene) {
        const { session } = run;
        return {
          ...run, phase: PHASE.DREAD, dreadScene, scene: 0,
          session: { ...session, dread: { ...session.dread, scenes: [...session.dread.scenes, dreadScene] } },
        };
      }
      if (action.action.type === "diagnostic-answer" && (run.session.authorizationSequence ||
          run.session.interventionDeadline !== null)) return run;

      const session = reduceCosmicSession(run.session, action.action);
      if (session === run.session) return run;
      if (run.system.panel && action.action.type === "intervention-due") {
        return { ...run, session, system: { ...run.system, panel: null, parent: null } };
      }
      if (getCosmicState(session.displeasure) === COSMIC_STATES.COSMIC_SILENCE) {
        return { ...run, session, phase: PHASE.COSMIC_SILENCE, scene: 0, dreadScene: null, failsafeScene: null, snapshot: captureSnapshot(session, action.action) };
      }

      if (run.phase === PHASE.DREAD || run.phase === PHASE.FAILSAFE) return run;
      if (run.phase === PHASE.PLAYING && action.action.type === "diagnostic-answer" &&
          session.renderer.solved.length === DIAGNOSTIC_SAMPLES.length &&
          run.session.renderer.solved.length < DIAGNOSTIC_SAMPLES.length) {
        return enterFailsafe({ ...run, session }, "warning");
      }
      if (run.phase === PHASE.PLAYING && canEnterNullZone(session, action.action)) {
        return { ...run, phase: PHASE.NULL_ZONE, session: isolateWorkstation(session) };
      }
      return { ...run, session };
    }
    case "chapter-v": {
      if (run.phase !== PHASE.PLAYING || run.session.renderer.active || run.session.authorizationSequence ||
          run.session.interventionDeadline !== null) return run;
      const { session } = run;
      if (action.action.type === "begin") {
        return session.story.chapter === 4 && isChapterVReady(session)
          ? { ...run, session: { ...session, story: { ...session.story, chapter: 5 } } } : run;
      }
      if (session.story.chapter !== 5) return run;
      const chapterV = reduceChapterV(session.chapterV, action.action, session.behavior);
      if (chapterV === session.chapterV) return run;
      const next = { ...run, session: { ...session, chapterV } };
      return chapterV.relationship.decision ? { ...next, phase: PHASE.CHAPTER_V_CONCLUSION, scene: 0 } : next;
    }
    case "return-from-chapter-v":
      return run.phase === PHASE.CHAPTER_V_CONCLUSION && run.session.chapterV.complete
        ? { ...run, phase: PHASE.PLAYING, scene: 0 } : run;
    case "null-zone": {
      if (run.phase !== PHASE.NULL_ZONE) return run;
      const nullZone = reduceNullZone(run.session.nullZone, action.action);
      return nullZone === run.session.nullZone ? run : { ...run, session: { ...run.session, nullZone } };
    }
    case "return-to-coneos":
      if (run.phase !== PHASE.NULL_ZONE || run.session.nullZone.stage !== NZ_STAGE.COMPLETE) return run;
      return {
        ...run,
        phase: PHASE.PLAYING,
        session: {
          ...run.session,
          triggeredEvents: [...run.session.triggeredEvents, COSMIC_EVENTS.NULL_ZONE_COMPLETED, DREAD_EVENTS.RECOVERY],
          terminal: {
            ...run.session.terminal,
            output: [...run.session.terminal.output, "[ OK ] NZ-003 FIELD SESSION COMPLETE — WORKSTATION ACCESS RESTORED"],
          },
        },
      };
    case "investigate-renderer":
      if (run.phase !== PHASE.PLAYING || run.session.renderer.investigated ||
          !run.session.triggeredEvents.includes(DREAD_EVENTS.RECOVERY) ||
          run.session.interventionDeadline !== null || run.session.authorizationSequence) return run;
      return enterFailsafe(run, "anomaly");
    case "acknowledge-live-warning":
      if (run.phase !== PHASE.FAILSAFE || run.failsafeScene !== "warning") return run;
      return exitFailsafe(run, { warningAcknowledged: true, integrity: RENDERER_INTEGRITY.DEGRADED });
    case "restore-renderer":
      if (run.phase !== PHASE.PLAYING || !canRestoreRenderer(run.session.renderer) ||
          run.session.interventionDeadline !== null || run.session.authorizationSequence) return run;
      return enterFailsafe(run, "restoration");
    case "summon":
      if (run.phase !== PHASE.SUMMONING || !Object.values(SUMMONING_CHOICES).includes(action.choice)) return run;
      return {
        ...run,
        phase: action.choice === SUMMONING_CHOICES.STAY_SEATED ? PHASE.DEEP_BLACK_PRELUDE : PHASE.CONSEQUENCE,
        scene: -1,
        endingId: selectEnding(run.snapshot, action.choice),
      };
    case "scene-complete":
      return action.phase === run.phase && action.scene === run.scene &&
        (run.phase !== PHASE.DREAD || action.dreadScene === run.dreadScene) &&
        (run.phase !== PHASE.FAILSAFE || (action.failsafeScene === run.failsafeScene && getFailsafeFrame(run).duration !== null))
        ? advanceScene(run) : run;
    default:
      return run;
  }
}

function withRenderer(run, renderer) {
  return { ...run, session: { ...run.session, renderer } };
}

function enterFailsafe(run, failsafeScene) {
  const next = { ...run, phase: PHASE.FAILSAFE, failsafeScene, scene: 0 };
  return withRenderer(next, applyRendererFrame(run.session.renderer, getFailsafeFrame(next)));
}

function exitFailsafe(run, rendererUpdates) {
  return withRenderer({ ...run, phase: PHASE.PLAYING, failsafeScene: null, scene: 0 },
    { ...run.session.renderer, ...rendererUpdates });
}

function advanceScene(run) {
  switch (run.phase) {
    case PHASE.FAILSAFE: {
      const next = { ...run, scene: run.scene + 1 };
      if (next.scene < FAILSAFE_SCENES[run.failsafeScene].length) {
        return withRenderer(next, applyRendererFrame(run.session.renderer, getFailsafeFrame(next)));
      }
      return exitFailsafe(run, run.failsafeScene === "anomaly" ? { investigated: true } : { restored: true });
    }
    case PHASE.CHAPTER_V_CONCLUSION: {
      if (run.scene >= CHAPTER_V_CONCLUSION.length - 1) return run;
      const scene = run.scene + 1;
      return scene === CHAPTER_V_CONCLUSION.length - 1
        ? { ...run, scene, session: { ...run.session, chapterV: { ...run.session.chapterV, complete: true } } }
        : { ...run, scene };
    }
    case PHASE.DREAD:
      return run.scene + 1 < DREAD_SCENES[run.dreadScene].length
        ? { ...run, scene: run.scene + 1 }
        : { ...run, phase: PHASE.PLAYING, dreadScene: null, scene: 0 };
    case PHASE.COSMIC_SILENCE: return { ...run, phase: PHASE.COSMIC_VENGEANCE };
    case PHASE.COSMIC_VENGEANCE: return { ...run, phase: PHASE.SUMMONING };
    case PHASE.DEEP_BLACK_PRELUDE: return { ...run, phase: PHASE.DEEP_BLACK_SILENCE };
    case PHASE.DEEP_BLACK_SILENCE:
      return run.scene === -1
        ? { ...run, scene: 0 }
        : { ...run, phase: PHASE.CONSEQUENCE, scene: 0, consequenceId: ENDINGS.E05.consequenceId };
    case PHASE.CONSEQUENCE:
      return run.scene + 1 < ENDINGS[run.endingId].steps.length
        ? { ...run, scene: run.scene + 1 }
        : { ...run, phase: PHASE.ENDING };
    default: return run;
  }
}

function canEnterNullZone(session, action) {
  if (session.story.chapter !== 3 || action.type !== "terminal-command" ||
      parseTerminalCommand(action.input) !== "nullzone --enter" ||
      !session.triggeredEvents.includes(COSMIC_EVENTS.NULL_ZONE_AUTHORIZED)) return false;
  const chapter = getMissionChapters(session).at(-1);
  return chapter.completed === chapter.total;
}

function isolateWorkstation(session) {
  return {
    ...session,
    story: { ...session.story, chapter: 4 },
    interventionDeadline: null,
    authorizationSequence: null,
    terminal: { ...session.terminal, reconnectDeadline: null },
    behavior: { ...session.behavior, messages: [] },
  };
}
