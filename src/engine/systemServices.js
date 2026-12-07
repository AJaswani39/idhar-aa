export const FIRMWARE_DEFAULTS = { bootDetail: "verbose", clockFormat: "24", auditChecks: true };

const SERVICES = [
  ["mummyjaan.exe", "Manifestation interface"],
  ["cosmictime.sys", "Temporal synchronization"],
  ["betu_guard.sys", "Operator protection"],
  ["harmonicd.exe", "Harmonic communication"],
  ["cosmicfont.dll", "Cosmic typography renderer"],
  ["presence.sys", "Environmental manifestation"],
  ["keenchhd.exe", "Disciplinary consequence interface"],
  ["tritonefinity.exe", "Pursuit audio subsystem"],
  ["voidbell.sys", "Classified"],
  ["silence.sys", "Classified"],
  ["coneos_kernel.sys", "Workstation kernel"],
  ["recovery.sys", "Workstation recovery"],
  ["eventlog.sys", "Cosmic event recording"],
  ["indexer.sys", "Local document indexing"],
  ["desktopcache.exe", "Desktop layout cache"],
];

const SAFE = ["indexer.sys", "desktopcache.exe"];
const DEPENDENCIES = {
  "coneos_kernel.sys": [], "mummyjaan.exe": ["presence.sys"], "presence.sys": ["cosmictime.sys"],
  "cosmicfont.dll": ["harmonicd.exe"], "tritonefinity.exe": ["harmonicd.exe"],
  "recovery.sys": ["eventlog.sys"], "desktopcache.exe": ["indexer.sys"],
};
const CLASSIFIED = ["voidbell.sys", "silence.sys"];

export function createSystemServices() {
  return {
    panel: null, parent: null, firmware: { ...FIRMWARE_DEFAULTS }, stopped: [],
    layoutRevision: 0, permissions: { indexer: true, cache: true },
    entry: null, revision: 0, pursuit: { stage: null, playing: false }, protectedRecord: false,
    restartEcho: false, restartEchoSeen: false, diagnosticClock: null, powerStep: 0, feedback: null, shutdownManifested: false, recoveryEcho: false, recoveryEchoSeen: false,
  };
}

function notice(state, category, text, changes = {}, details = {}) {
  const revision = state.revision + 1;
  return { ...state, ...changes, revision, feedback: text, entry: { id: `service-${revision}`, category, text, ...details } };
}

export function canUseSystem(run) {
  return !run.snapshot && (run.phase === "PLAYING" || run.phase === "BOOTING" || run.phase === "TITLE") &&
    !run.horror.active && !run.session.authorizationSequence && run.session.interventionDeadline === null &&
    !run.session.renderer.active && !run.session.chapterV.pendingQuestion && run.session.terminal.reconnectDeadline === null;
}

export function reduceSystemServices(run, action) {
  const state = run.system;
  if (run.snapshot) {
    return state.panel || state.pursuit.stage !== null
      ? { ...state, panel: null, parent: null, pursuit: { stage: null, playing: false } } : state;
  }
  if (action.type === "system-audio") {
    if (run.phase !== "PLAYING" || state.panel) return state;
    const prior = state.pursuit;
    const { stage = prior.stage, playing } = action;
    if (stage === prior.stage && playing === prior.playing) return state;
    const pursuit = { stage, playing };
    if (stage === prior.stage) return { ...state, pursuit };
    const kind = stage === null ? "PURSUIT_RESOLVED" : prior.stage === null ? "PURSUIT_STARTED"
      : stage > prior.stage ? "PURSUIT_ESCALATED" : "PURSUIT_DE_ESCALATED";
    const text = {
      PURSUIT_STARTED: "Adaptive soundtrack override detected.",
      PURSUIT_ESCALATED: "Harmonic interference intensified.",
      PURSUIT_DE_ESCALATED: "Harmonic interference diminished.",
      PURSUIT_RESOLVED: "Harmonic interference resolved.",
    }[kind];
    return { ...notice(state, "HARMONIC", text, { pursuit }, { kind, service: "tritonefinity.exe" }), feedback: state.feedback };
  }
  if (!canUseSystem(run)) return state.panel ? { ...state, panel: null, parent: null } : state;
  if (action.type !== "system") return state;
  const { command, value, id } = action;
  const desktop = run.phase === "PLAYING" && !state.panel;
  const canChangePower = desktop && state.pursuit.stage === null && !run.session.behavior.messages.length &&
    !action.dangerActive && !action.adaptive && !action.communication;
  switch (command) {
    case "bios":
      if (!["TITLE", "BOOTING"].includes(run.phase) && state.panel !== "restart") return state;
      return { ...state, parent: state.panel, panel: "bios", feedback: null };
    case "firmware-setting": {
      const allowed = { bootDetail: ["verbose", "compact"], clockFormat: ["24", "12"], auditChecks: [true, false] };
      if (state.panel !== "bios" || !allowed[id]?.includes(value)) return state;
      return notice(state, "SYSTEM", "Firmware configuration saved.", {
        firmware: { ...state.firmware, [id]: value },
      });
    }
    case "disable-network":
      return state.panel === "bios" ? notice(state, "NETWORK", "ERROR: Connection exists independently of firmware.") : state;
    case "power-step":
      return state.panel === "shutdown" && value === state.powerStep && value < 2
        ? { ...state, powerStep: value + 1 } : state;
    case "resume":
      if (state.panel === "bios") return { ...state, panel: state.parent, parent: null, feedback: null };
      if (!state.panel) return state;
      return notice(state, "SYSTEM", "Workstation display resumed.", {
        panel: state.panel === "shutdown" ? "restart" : null, parent: null,
        restartEcho: false, diagnosticClock: null,
      }, { kind: state.panel === "restart" ? "WORKSTATION_STARTED" : "WORKSTATION_RESUMED", service: "coneos_kernel.sys" });
    case "restart": {
      if (!canChangePower && state.panel !== "recovery") return state;
      const restartEcho = !state.restartEchoSeen && (run.horror.reconciledAt === null || action.now - run.horror.reconciledAt >= 30000) &&
        !run.presence.active && action.now >= (run.presence.nextAt ?? 0) && run.presence.explored >= 22000 &&
        run.session.story.chapter >= 4 && !action.settings?.disableJumpscares &&
        ["COSMIC", "VENGEANCE"].includes(action.settings?.intensity) && action.roll < 0.22;
      return notice(state, "SYSTEM", "ConeOS restart requested. Session retained.", {
        panel: "restart", parent: null, restartEcho, restartEchoSeen: state.restartEchoSeen || restartEcho,
        diagnosticClock: run.contamination.clock.mode,
      }, { kind: "WORKSTATION_RESTART", service: "coneos_kernel.sys" });
    }
    case "shutdown": {
      if (!canChangePower) return state;
      const manifestation = !state.shutdownManifested && !run.presence.active &&
        action.now >= (run.presence.nextAt ?? 0) && run.session.story.chapter >= 3 &&
        !action.settings?.disableJumpscares && ["COSMIC", "VENGEANCE"].includes(action.settings?.intensity) && action.roll < 0.34;
      return notice(state, "SYSTEM", manifestation ? "Workstation endpoint powered down. Operator association retained." : "Workstation endpoint powered down.", {
        panel: "shutdown", powerStep: 0, shutdownManifested: state.shutdownManifested || manifestation, manifestation,
      }, { kind: "WORKSTATION_SHUTDOWN", service: "coneos_kernel.sys" });
    }
    case "recovery":
      return canChangePower || state.panel === "restart" ? notice(state, "RECOVERY", "Recovery environment opened.", { panel: "recovery", recoveryEcho: false }) : state;
    case "repair":
      return state.panel === "recovery" ? notice(state, "RECOVERY", "Startup record verified. Startup repair complete.", {}, { kind: "RECOVERY_COMPLETED", service: "recovery.sys" }) : state;
    case "restore":
      return state.panel === "recovery" ? notice(state, "RECOVERY", "Workstation configuration restored.", {
        firmware: { ...FIRMWARE_DEFAULTS }, permissions: { indexer: true, cache: true }, stopped: [],
      }) : state;
    case "layout":
      return state.panel === "recovery" ? notice(state, "RECOVERY", "Window layout reset.", { layoutRevision: state.layoutRevision + 1 }) : state;
    case "recovery-disconnect": {
      if (state.panel !== "recovery") return state;
      const recoveryEcho = !state.recoveryEchoSeen && run.session.story.chapter >= 3 &&
        !action.settings?.disableJumpscares && action.roll < 0.35;
      return notice(state, "NETWORK", "Workstation diagnostics paused. Operator endpoint remains connected.", {
        recoveryEcho, recoveryEchoSeen: state.recoveryEchoSeen || recoveryEcho,
      });
    }
    case "diagnostics":
      return state.panel === "recovery" ? notice(state, "RECOVERY", `Startup record readable. Clock format ${state.firmware.clockFormat}h. Harmonic registry available. ${state.stopped.length} local services suspended.`) : state;
    case "service": {
      if (!desktop || !SERVICES.some(([name]) => name === id) || !["stop", "restart"].includes(value)) return state;
      if (!SAFE.includes(id)) return notice(state, "SECURITY", "ERROR: Service is protected by root authority.");
      if (value === "stop" && state.stopped.includes(id)) return state;
      const stopped = value === "stop" ? [...new Set([...state.stopped, id])] : state.stopped.filter((service) => service !== id);
      return notice(state, "SYSTEM", `${id} ${value === "stop" ? "suspended" : "restarted"}.`, { stopped }, { kind: value === "stop" ? "SERVICE_STOPPED" : "SERVICE_RESTARTED", service: id });
    }
    case "permission":
      return desktop && Object.hasOwn(state.permissions, id) && typeof value === "boolean"
        ? notice(state, "SECURITY", "Application permission updated.", { permissions: { ...state.permissions, [id]: value } }) : state;
    case "blacklist":
      return desktop ? notice(state, "SECURITY", "ERROR: Cannot blacklist root authority.", { protectedRecord: true }, { kind: "SECURITY_EVENT", service: "mummyjaan.exe" }) : state;
    case "check":
      if (desktop && !state.firmware.auditChecks) return { ...state, feedback: "Connection integrity verified. Operator endpoint remains associated." };
      return desktop ? notice(state, "SECURITY", "Connection integrity verified. Operator endpoint remains associated.") : state;
    default:
      return state;
  }
}

export function serviceRows(session, system, live = {}) {
  return SERVICES.map(([id, description]) => {
    const classified = CLASSIFIED.includes(id);
    const mutable = SAFE.includes(id);
    const status = {
      "mummyjaan.exe": live.presence ? "MANIFESTING" : session.story.chapter >= 5 ? "UNQUANTIFIABLE" : "PROTECTED",
      "cosmictime.sys": live.standby || live.temporalMode === "reversed" ? "SUSPENDED" : "RUNNING",
      "coneos_kernel.sys": "RUNNING", "recovery.sys": system.panel === "recovery" ? "RUNNING" : "IDLE", "eventlog.sys": "RUNNING",
      "betu_guard.sys": "PROTECTED",
      "harmonicd.exe": live.communication ? "RUNNING" : "IDLE",
      "cosmicfont.dll": session.renderer.integrity === "FAILED" ? "SUSPENDED" : "RUNNING",
      "presence.sys": live.presence ? "MANIFESTING" : "IDLE",
      "keenchhd.exe": "PROTECTED",
      "tritonefinity.exe": live.pursuit ? live.playing ? "RUNNING" : "SUSPENDED" : "IDLE",
    }[id] ?? (classified ? "CLASSIFIED" : system.stopped.includes(id) ? "STOPPED" :
      !system.permissions[id === "indexer.sys" ? "indexer" : "cache"] ||
      (DEPENDENCIES[id] ?? []).some((dependency) => system.stopped.includes(dependency) ||
        (dependency === "indexer.sys" && !system.permissions.indexer)) ? "SUSPENDED" : "RUNNING");
    const offline = system.panel === "shutdown" && !classified;
    return { id, description, classified, mutable, status: offline ? "STOPPED" : status,
      dependencies: classified ? [] : DEPENDENCIES[id] ?? ["coneos_kernel.sys"],
      owner: mutable ? "Local operator" : classified ? "Restricted" : "ConeOS",
      startup: classified ? "Restricted" : mutable ? "Operator managed" : "Automatic",
      location: id === "mummyjaan.exe" && live.authorizedPresence ? "BEHIND OPERATOR" : "Workstation",
      cpu: status === "RUNNING" ? (mutable ? "< 1%" : "1%") : "0%",
      memory: mutable ? "4 KiB" : "16 KiB" };
  });
}

export function selectSystemView(run, { communication = false, standby = false, musicActive = false, musicPlaying = false, restrained = false } = {}) {
  const { system, contamination, session, presence } = run;
  const authorizedPresence = presence.active?.id === "authorized";
  const temporalMode = system.panel === "bios" && system.diagnosticClock
    ? system.diagnosticClock : contamination.clock.mode;
  const live = { authorizedPresence, temporalMode, communication, standby, restrained,
    presence: Boolean(presence.active || run.horror.active), pursuit: musicActive || system.pursuit.stage !== null,
    playing: system.pursuit.stage !== null ? system.pursuit.playing : musicPlaying };
  return {
    system, rows: serviceRows(session, system, live), events: contamination.logs, clock: contamination.clock,
    chapter: session.story.chapter, authorizedPresences: authorizedPresence ? 2 : 1,
    temporalIntegrity: temporalMode === "reversed" ? "SYNCHRONIZATION FAILED" : temporalMode === "ordinary" ? "CST synchronized" : "Check in progress",
    clockEvidence: contamination.logs.findLast(({ kind }) => kind === "TEMPORAL_ANOMALY") ?? null,
    networkIntegrity: session.terminal.reconnectDeadline === null ? "Associated" : "Workstation endpoint interrupted",
    power: system.panel === "shutdown" ? (system.powerStep ? "OFFLINE" : "STOPPING")
      : standby ? "ASLEEP" : system.panel?.toUpperCase() ?? "ONLINE",
    live: { ...live, musicPlaying },
    pursuitAdvisory: system.pursuit.stage !== null ? "Harmonic disturbance · adaptive soundtrack override" : null,
  };
}
