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
  ["indexer.sys", "Local document indexing"],
  ["desktopcache.exe", "Desktop layout cache"],
];

const SAFE = ["indexer.sys", "desktopcache.exe"];
const CLASSIFIED = ["voidbell.sys", "silence.sys"];

export function createSystemServices() {
  return {
    panel: null, parent: null, firmware: { ...FIRMWARE_DEFAULTS }, stopped: [],
    layoutRevision: 0, permissions: { indexer: true, cache: true },
    entry: null, revision: 0, feedback: null, shutdownManifested: false, recoveryEcho: false, recoveryEchoSeen: false,
  };
}

function notice(state, category, text, changes = {}) {
  const revision = state.revision + 1;
  return { ...state, ...changes, revision, feedback: text, entry: { id: `service-${revision}`, category, text } };
}

export function canUseSystem(run) {
  return !run.snapshot && (run.phase === "PLAYING" || run.phase === "BOOTING" || run.phase === "TITLE") &&
    !run.horror.active && !run.session.authorizationSequence && run.session.interventionDeadline === null &&
    !run.session.renderer.active && !run.session.chapterV.pendingQuestion && run.session.terminal.reconnectDeadline === null;
}

export function reduceSystemServices(run, action) {
  const state = run.system;
  if (!canUseSystem(run)) return state.panel ? { ...state, panel: null, parent: null } : state;
  if (action.type !== "system") return state;
  const { command, value, id } = action;
  const desktop = run.phase === "PLAYING" && !state.panel;
  const canChangePower = desktop && !action.dangerActive && !action.adaptive && !action.communication;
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
    case "resume":
      if (state.panel === "bios") return { ...state, panel: state.parent, parent: null, feedback: null };
      return state.panel ? notice(state, "SYSTEM", "Workstation display resumed.", { panel: null, parent: null }) : state;
    case "restart":
      return canChangePower || state.panel === "recovery"
        ? notice(state, "SYSTEM", "ConeOS restart requested. Session retained.", { panel: "restart", parent: null })
        : state;
    case "shutdown": {
      if (!canChangePower) return state;
      const manifestation = !state.shutdownManifested && run.session.story.chapter >= 3 &&
        !action.settings?.disableJumpscares && ["COSMIC", "VENGEANCE"].includes(action.settings?.intensity) && action.roll < 0.34;
      return notice(state, "SYSTEM", manifestation ? "Workstation endpoint powered down. Operator association retained." : "Workstation endpoint powered down.", {
        panel: "shutdown", shutdownManifested: state.shutdownManifested || manifestation, manifestation,
      });
    }
    case "recovery":
      return canChangePower || state.panel === "restart" ? notice(state, "RECOVERY", "Recovery environment opened.", { panel: "recovery", recoveryEcho: false }) : state;
    case "repair":
      return state.panel === "recovery" ? notice(state, "RECOVERY", "Startup record verified. Startup repair complete.") : state;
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
      const stopped = value === "stop" ? [...new Set([...state.stopped, id])] : state.stopped.filter((service) => service !== id);
      return notice(state, "SYSTEM", `${id} ${value === "stop" ? "suspended" : "restarted"}.`, { stopped });
    }
    case "permission":
      return desktop && Object.hasOwn(state.permissions, id) && typeof value === "boolean"
        ? notice(state, "SECURITY", "Application permission updated.", { permissions: { ...state.permissions, [id]: value } }) : state;
    case "blacklist":
      return desktop ? notice(state, "SECURITY", "ERROR: Cannot blacklist root authority.") : state;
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
      "cosmictime.sys": live.standby ? "SUSPENDED" : "RUNNING",
      "betu_guard.sys": "PROTECTED",
      "harmonicd.exe": live.communication ? "RUNNING" : "IDLE",
      "cosmicfont.dll": session.renderer.integrity === "FAILED" ? "SUSPENDED" : "RUNNING",
      "presence.sys": live.presence ? "MANIFESTING" : "IDLE",
      "keenchhd.exe": "PROTECTED",
      "tritonefinity.exe": live.pursuit ? live.playing ? "RUNNING" : "SUSPENDED" : "IDLE",
    }[id] ?? (classified ? "CLASSIFIED" : (system.stopped.includes(id) ||
      !system.permissions[id === "indexer.sys" ? "indexer" : "cache"]) ? "SUSPENDED" : "RUNNING");
    return { id, description, classified, mutable, status };
  });
}
