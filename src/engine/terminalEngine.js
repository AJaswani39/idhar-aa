import { formatFragments, FRAGMENTS } from "./authorizationEngine.js";
import { CLASSIFIED_DOCUMENTS, SEALED_DOCUMENT } from "./archiveEngine.js";
import { DOCUMENTS } from "./storyEngine.js";

const COMMANDS = new Map([
  ["help", "List commands"],
  ["whoami", "Identify the current operator"],
  ["ls", "List workstation files"],
  ["ps", "List running processes"],
  ["clear", "Clear output"],
  ["cosmic --status", "Check the Cosmic Network"],
  ["cosmic --disconnect", "Disconnect from the Cosmic Network"],
  ["cosmic --locate", "Resolve the location of Instance 0"],
  ["cosmic --inspect", "Inspect Instance 0"],
  ["nullzone --status", "Read the Null Zone protocol status"],
  ["nullzone --diagnostics", "Run Null Zone diagnostics"],
  ["nullzone --fragments", "List recovered authorization fragments"],
  ["nullzone --authorize [code]", "Submit research credentials"],
  ["nullzone --enter", "Request Null Zone entry"],
]);

const INSPECT_REPORT = `PROCESS: mummyjaan.exe
PID: 0000
CPU USAGE: 0%
MEMORY USAGE: 0 B
EXECUTABLE PATH: NONE
PARENT PROCESS: NONE
UPTIME: UNDEFINED
PROCESS LOCATION: OUTSIDE SYSTEM BOUNDARY`;

const NULL_ZONE_REPORT = `NULL ZONE PROTOCOL
STATUS: DORMANT
NETWORK ISOLATION: THEORETICALLY POSSIBLE
COSMIC NETWORK ISOLATION: UNVERIFIED
AUTHORIZATION: REQUIRED`;

export const RECONNECT_DELAY_MS = 2000;

export function createTerminalState() {
  return {
    output: ["ConeOS Terminal — Research Workstation 001", 'Type "help" for available commands.'],
    history: [],
    instanceInspected: false,
    disconnectAttempted: false,
    reconnectDeadline: null,
  };
}

export function parseTerminalCommand(input) {
  return input.trim().toLowerCase().replace(/\s+/g, " ");
}

export function getTerminalResponse(command, { disconnected, locationQueries, nullZoneDiscovered, authorized, fragments, nullZoneCompleted }) {
  switch (command) {
    case "help":
      return [...COMMANDS].map(([name, description]) => `${name} — ${description}`).join("\n");
    case "whoami":
      return "Recovery Operator — Assignment CRW-001";
    case "ls":
      return [
        ...DOCUMENTS.map(({ name }) => name),
        "COSMIC_NETWORK/",
        ...CLASSIFIED_DOCUMENTS.map(({ name }) => `  ${name}`),
        `  DO_NOT_OPEN/${SEALED_DOCUMENT.name}`,
      ].join("\n");
    case "ps":
      return "PID   PROCESS           STATUS\n0001  conekernel.sys    RUNNING\n0024  filesystem.exe    RUNNING\n0082  network.exe       RUNNING\n0000  mummyjaan.exe     " +
        (disconnected ? "UNREACHABLE" : "CONNECTED");
    case "cosmic --status":
      return `COSMIC NETWORK: ${disconnected ? "DISCONNECTED" : "CONNECTED"}\nINSTANCE: 0000`;
    case "cosmic --disconnect":
      return disconnected ? "COSMIC NETWORK: DISCONNECTION ALREADY IN PROGRESS" : "COSMIC NETWORK: DISCONNECTED";
    case "cosmic --locate":
      if (locationQueries === 1) return "LOCATION UNRESOLVED";
      if (locationQueries === 2) return "LOCATION OUTSIDE SYSTEM BOUNDARY";
      return "LOCATION: BEHIND YOU";
    case "cosmic --inspect":
      return INSPECT_REPORT;
    case "nullzone --status":
      if (nullZoneCompleted) return "NULL ZONE PROTOCOL\nSTATUS: FIELD SESSION COMPLETE\nAUTHORIZATION: GRANTED";
      return authorized
        ? "NULL ZONE PROTOCOL\nSTATUS: READY\nAUTHORIZATION: GRANTED"
        : NULL_ZONE_REPORT;
    case "nullzone --diagnostics":
      return nullZoneDiscovered
        ? `NULL ZONE DIAGNOSTIC REPORT\nPROTOCOL: NZ-003\nISOLATION ENVIRONMENT: AVAILABLE\nAUTHORIZATION FRAGMENT 03: ${FRAGMENTS[2]}`
        : "DIAGNOSTICS UNAVAILABLE — NULL ZONE PROTOCOL UNDISCOVERED";
    case "nullzone --fragments":
      return formatFragments(fragments);
    case "nullzone --enter":
      if (nullZoneCompleted) return "NZ-003 FIELD SESSION COMPLETE — REVIEW THE REPORT IN MISSION CONTROL.";
      if (authorized) return "NZ-003 AUTHORIZATION VERIFIED — INITIATING ISOLATION.";
      return nullZoneDiscovered
        ? "ENTRY UNAVAILABLE — NULL ZONE PROTOCOL DORMANT"
        : "ENTRY DENIED — AUTHORIZATION REQUIRED";
    default:
      return 'Command not recognized. Type "help" for available commands.';
  }
}
