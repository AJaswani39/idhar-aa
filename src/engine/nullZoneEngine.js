import { createCommunication } from "./communicationEngine.js";

export const NULL_ZONE_CALL = createCommunication("null-zone-reconnection", "mil gaye, betu.", "manifestation", "betu");

export const NULL_ZONE_RECORDS = [
  {
    id: "protocol",
    name: "ISOLATION_PROTOCOL_003.txt",
    content: "NZ-003 was designed to sever every known form of communication between the workstation and external systems. The research team believed absolute network isolation would prevent Instance 0 from establishing a connection.",
  },
  {
    id: "operator-notes",
    name: "OPERATOR_ISOLATION_NOTES.txt",
    content: `For the first time since entering the laboratory, I heard nothing.

No connection chime.
No messages.
No warnings.

I think it worked.`,
  },
  {
    id: "endpoint",
    name: "ENDPOINT_DISCREPANCY.log",
    content: `The isolation protocol is functioning correctly.

All workstation connections have been terminated.

However, our instruments appear to be measuring the wrong endpoint.

Further investigation required.`,
  },
];

export const SUBSYSTEMS = [
  { id: "boundary", name: "Network Boundary" },
  { id: "process", name: "Process Isolation" },
  { id: "signal", name: "Signal Integrity" },
];

export const ANOMALIES = {
  PHANTOM: "phantom connection",
  TIMESTAMP: "impossible timestamp",
  PRIVILEGES: "administrative discrepancy",
  ENDPOINT: "endpoint discrepancy",
};

export const NZ_STAGE = {
  BASELINE: "baseline",
  STABLE: "stable",
  PULSE: "pulse",
  PHANTOM: "phantom",
  TIMESTAMP: "timestamp",
  PRIVILEGES: "privileges",
  ENDPOINT: "endpoint",
  LOCATING: "locating",
  REPORT: "report",
  CONNECTED: "connected",
  MESSAGE: "message",
  COMPLETE: "complete",
};

const STAGE = NZ_STAGE;

export function createNullZoneState() {
  return {
    initialized: false,
    networkVerified: false,
    instanceScanned: false,
    recoveredRecords: [],
    inspectedSubsystems: [],
    calibratedSubsystems: [],
    anomalies: [],
    investigated: [],
    integrity: 100,
    stage: STAGE.BASELINE,
  };
}

export function canMaintainIsolation(zone) {
  return zone.instanceScanned && zone.recoveredRecords.length === NULL_ZONE_RECORDS.length;
}

export function getNullZoneDelay(stage) {
  switch (stage) {
    case STAGE.STABLE: return 2200;
    case STAGE.PULSE: return 2400;
    case STAGE.LOCATING: return 1600;
    case STAGE.REPORT: return 3500;
    case STAGE.CONNECTED: return 2000;
    case STAGE.MESSAGE: return 4200;
    default: return null;
  }
}

export function reduceNullZone(zone, action) {
  const { stage } = zone;
  switch (action.type) {
    case "initialize":
      return zone.initialized ? zone : { ...zone, initialized: true };
    case "verify-network":
      return zone.initialized && !zone.networkVerified ? { ...zone, networkVerified: true } : zone;
    case "scan-instance":
      return zone.networkVerified && !zone.instanceScanned ? { ...zone, instanceScanned: true } : zone;
    case "read-record":
      if (!zone.instanceScanned || !NULL_ZONE_RECORDS.some(({ id }) => id === action.id) ||
          zone.recoveredRecords.includes(action.id)) return zone;
      return { ...zone, recoveredRecords: [...zone.recoveredRecords, action.id] };
    case "inspect-subsystem":
      if (!canMaintainIsolation(zone) || !SUBSYSTEMS.some(({ id }) => id === action.id) ||
          zone.inspectedSubsystems.includes(action.id)) return zone;
      return { ...zone, inspectedSubsystems: [...zone.inspectedSubsystems, action.id] };
    case "calibrate-subsystem": {
      if (!zone.inspectedSubsystems.includes(action.id) || zone.calibratedSubsystems.includes(action.id)) return zone;
      const calibratedSubsystems = [...zone.calibratedSubsystems, action.id];
      return calibratedSubsystems.length === SUBSYSTEMS.length
        ? { ...zone, calibratedSubsystems, integrity: 100, stage: STAGE.STABLE }
        : { ...zone, calibratedSubsystems };
    }
    case "investigate-phantom":
      return stage === STAGE.PHANTOM
        ? investigate(zone, ANOMALIES.PHANTOM, STAGE.TIMESTAMP, ANOMALIES.TIMESTAMP)
        : zone;
    case "verify-timestamp":
      return stage === STAGE.TIMESTAMP
        ? investigate(zone, ANOMALIES.TIMESTAMP, STAGE.PRIVILEGES)
        : zone;
    case "rescan-privileges":
      return stage === STAGE.PRIVILEGES
        ? investigate({ ...zone, anomalies: [...zone.anomalies, ANOMALIES.PRIVILEGES] }, ANOMALIES.PRIVILEGES, STAGE.ENDPOINT)
        : zone;
    case "trace-endpoint":
      return stage === STAGE.ENDPOINT
        ? { ...zone, stage: STAGE.LOCATING, anomalies: [...zone.anomalies, ANOMALIES.ENDPOINT] }
        : zone;
    case "elapsed":
      if (action.stage !== stage) return zone;
      switch (stage) {
        case STAGE.STABLE: return { ...zone, stage: STAGE.PULSE, anomalies: [ANOMALIES.PHANTOM] };
        case STAGE.PULSE: return { ...zone, stage: STAGE.PHANTOM };
        case STAGE.LOCATING: return investigate(zone, ANOMALIES.ENDPOINT, STAGE.REPORT);
        case STAGE.REPORT: return { ...zone, stage: STAGE.CONNECTED };
        case STAGE.CONNECTED: return { ...zone, stage: STAGE.MESSAGE };
        case STAGE.MESSAGE: return { ...zone, stage: STAGE.COMPLETE };
        default: return zone;
      }
    default: return zone;
  }
}

function investigate(zone, anomaly, stage, detected) {
  return {
    ...zone,
    stage,
    investigated: [...zone.investigated, anomaly],
    anomalies: detected ? [...zone.anomalies, detected] : zone.anomalies,
  };
}
