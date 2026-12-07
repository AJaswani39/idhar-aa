import { ORIGIN_RECORDS, canDiscussConnection, canDecideConnection, registryInvestigated } from "./chapterVEngine.js";
import { DIAGNOSTIC_SAMPLES } from "./rendererEngine.js";
import { DREAD_EVENTS } from "./dreadEngine.js";
import { ANOMALIES, canMaintainIsolation, NULL_ZONE_RECORDS, NZ_STAGE, SUBSYSTEMS } from "./nullZoneEngine.js";
import { CLASSIFIED_DOCUMENTS } from "./archiveEngine.js";
import { FRAGMENTS } from "./authorizationEngine.js";
import { COSMIC_EVENTS } from "./cosmicEventEngine.js";
import { canRestoreWorkstation, getMissionProgress } from "./storyEngine.js";

export const OBJECTIVE_STATUS = {
  LOCKED: "Locked",
  AVAILABLE: "Available",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  FAILED: "Attempted but failed",
  OPTIONAL: "Optional",
};

const { LOCKED, AVAILABLE, IN_PROGRESS, COMPLETED, FAILED, OPTIONAL } = OBJECTIVE_STATUS;

function objective(id, title, status, hint, details) {
  return { id, title, status, hint, ...details };
}

function collection(id, title, found, total, hint, unlocked = true) {
  const status = found === total ? COMPLETED : !unlocked ? LOCKED : found ? IN_PROGRESS : AVAILABLE;
  return objective(id, title, status, hint, { found, total });
}

function chapter(number, title, description, objectives) {
  const required = objectives.filter(({ optional }) => !optional);
  const done = ({ status }) => status === COMPLETED || status === FAILED;
  const completed = required.filter(done).length;
  const current = required.find(({ status }) => status === IN_PROGRESS || status === AVAILABLE)?.id;
  return { number, title, description, objectives, completed, total: required.length, current };
}

export function getMissionChapters(session) {
  const { story, terminal, fragments, classifiedOpened, sealedOpened, triggeredEvents } = session;
  const progress = getMissionProgress(story);
  const zone = session.nullZone;
  const archiveAccessed = session.archiveAccessed || classifiedOpened.length > 0 || sealedOpened;
  const discovered = triggeredEvents.includes(COSMIC_EVENTS.NULL_ZONE_DISCOVERED);
  const authorized = triggeredEvents.includes(COSMIC_EVENTS.NULL_ZONE_AUTHORIZED);

  return [
    chapter(1, "The Workstation", "Recover the workstation research and investigate the unidentified connection.", [
      collection("research", "Recover ordinary research documents", progress.recovered, progress.required,
        "Open File Explorer and read the five research documents."),
      objective("network", "Investigate the unidentified network connection", story.networkInvestigated ? COMPLETED : AVAILABLE,
        "Use Investigate Connection in Network Manager."),
      objective("restore", "Attempt factory restoration", story.restorationAttempted ? FAILED : canRestoreWorkstation(story) ? AVAILABLE : LOCKED,
        "Recover the research and investigate the connection to enable Restore Factory Settings."),
    ]),
    chapter(2, "Unauthorized Access", "Investigate the classified directory exposed by the failed restoration.", [
      objective("directory", "Access the Cosmic Network classified directory", archiveAccessed ? COMPLETED : AVAILABLE,
        "Open COSMIC_NETWORK in File Explorer."),
      collection("classified", "Recover standard classified research documents", classifiedOpened.length,
        CLASSIFIED_DOCUMENTS.length, "Open the five standard records inside COSMIC_NETWORK.", archiveAccessed),
      objective("unlock", "Unlock Chapter III", story.chapter >= 3 ? COMPLETED : LOCKED,
        "Recover all standard classified records to unlock She Knows."),
      objective("sealed", "Investigate the sealed document", sealedOpened ? COMPLETED : OPTIONAL,
        "The sealed record is in DO_NOT_OPEN inside COSMIC_NETWORK.", { optional: true }),
    ]),
    chapter(3, "She Knows", "Investigate Instance 0 and prepare the Null Zone isolation protocol.", [
      objective("inspect", "Inspect Instance 0 through Terminal", terminal.instanceInspected ? COMPLETED : AVAILABLE,
        "Run cosmic --inspect in ConeOS Terminal."),
      objective("disconnect", "Attempt a terminal-based network disconnection", terminal.disconnectAttempted ? COMPLETED : AVAILABLE,
        "Run cosmic --disconnect in ConeOS Terminal."),
      objective("discover", "Discover the Null Zone protocol", discovered ? COMPLETED : LOCKED,
        "Complete both Terminal investigations to reveal the protocol."),
      collection("fragments", "Recover authorization fragments", fragments.length, FRAGMENTS.length,
        "Revisit the Null Zone experiment record, read the Previous Operator’s new ConeMail, and run nullzone --diagnostics.", discovered),
      objective("authorize", "Authorize Null Zone access", authorized ? COMPLETED : fragments.length === FRAGMENTS.length ? AVAILABLE : LOCKED,
        "Use nullzone --fragments to review your findings, then submit them with nullzone --authorize [code]."),
      objective("prepare", "Prepare to enter the Null Zone", authorized ? COMPLETED : LOCKED,
        "Authorization prepares the protocol for deployment."),
    ]),
    chapter(4, "The Null Zone", "Run the NZ-003 isolation protocol and account for any unexpected diagnostic findings.", [
      objective("initialize-zone", "Initialize the isolation environment", zone.initialized ? COMPLETED : AVAILABLE,
        "Initialize NZ-003 in Diagnostics."),
      objective("verify-isolation", "Verify network isolation", zone.networkVerified ? COMPLETED : zone.initialized ? AVAILABLE : LOCKED,
        "Run Verify network isolation in Diagnostics."),
      objective("scan-instance", "Perform an Instance 0 detection scan", zone.instanceScanned ? COMPLETED : zone.networkVerified ? AVAILABLE : LOCKED,
        "Run the Instance 0 detection scan in Diagnostics."),
      collection("zone-records", "Recover Null Zone research records", zone.recoveredRecords.length, NULL_ZONE_RECORDS.length,
        "Open all three records in Research Archives.", zone.instanceScanned),
      collection("maintenance", "Complete isolation maintenance", zone.calibratedSubsystems.length, SUBSYSTEMS.length,
        "Inspect and calibrate each subsystem in Isolation Control.", canMaintainIsolation(zone)),
      objective("anomaly", "Investigate the unexpected connection anomaly",
        zone.investigated.includes(ANOMALIES.PRIVILEGES) ? COMPLETED : zone.stage === NZ_STAGE.PHANTOM ? AVAILABLE :
          zone.investigated.length > 0 ? IN_PROGRESS : LOCKED,
        zone.stage === NZ_STAGE.TIMESTAMP ? "Check the modified record in Research Archives." :
          zone.stage === NZ_STAGE.PRIVILEGES ? "Run the administrative discrepancy scan in Diagnostics." :
            "Review the phantom connection in Diagnostics."),
      objective("endpoint", "Determine the unidentified connection endpoint",
        zone.investigated.includes(ANOMALIES.ENDPOINT) ? COMPLETED : zone.stage === NZ_STAGE.LOCATING ? IN_PROGRESS :
          zone.stage === NZ_STAGE.ENDPOINT ? AVAILABLE : LOCKED,
        "Trace the connection endpoint in Diagnostics."),
    ]),
    ...(story.chapter >= 5 ? [getChapterVChapter(session.chapterV)] : []),
  ].slice(0, story.chapter);
}

export function getPostIsolationAssessment(session) {
  if (!session.triggeredEvents.includes(DREAD_EVENTS.RECOVERY)) return null;
  const { network, tasks, report, recoveryRead, dinnerRead } = session.dread;
  return chapter(4, "Post-Isolation Assessment", "Review ConeOS after the return from NZ-003.", [
    objective("classification", "Review the updated connection classification", network ? COMPLETED : AVAILABLE,
      "Open Network Manager to review the current endpoint."),
    objective("tasks", "Inspect the post-isolation Task Manager", tasks ? COMPLETED : AVAILABLE,
      "Open Task Manager to check the current process association."),
    objective("report", "Review the previous operator’s final session report", report ? COMPLETED : AVAILABLE,
      "Look for the final session report in File Explorer → COSMIC_NETWORK."),
    objective("correspondence", "Review new recovery correspondence", dinnerRead ? COMPLETED : recoveryRead ? IN_PROGRESS : AVAILABLE,
      recoveryRead ? "Review the new correspondence in ConeMail after consulting the final session report." :
        "Check ConeMail for the endpoint classification update."),
  ]);
}

export function getCommunicationIntegrityMission(session) {
  if (!session.triggeredEvents.includes(DREAD_EVENTS.RECOVERY)) return null;
  const renderer = session.renderer;
  const readyToRestore = renderer.reportRead && renderer.warningAcknowledged;
  return chapter(4, "Cosmic Communication Integrity", "Compare ConeOS typography with the independent harmonic channel.", [
    objective("renderer-anomaly", "Investigate the renderer anomaly", renderer.investigated ? COMPLETED : AVAILABLE,
      "Select Investigate Renderer Anomaly in Network Manager."),
    objective("incident-069", "Recover Incident Report 069", renderer.reportRead ? COMPLETED : renderer.investigated ? AVAILABLE : LOCKED,
      "Read COSMIC_RENDERER_INCIDENT_069.log in File Explorer → COSMIC_NETWORK."),
    objective("open-diagnostics", "Open Communication Diagnostics", renderer.opened ? COMPLETED : renderer.investigated ? AVAILABLE : LOCKED,
      "Open Communication Diagnostics from the ConeOS desktop."),
    objective("verify-harmonics", "Verify harmonic channel integrity", renderer.verified ? COMPLETED : renderer.opened ? AVAILABLE : LOCKED,
      "Use Verify Harmonic Channel in Communication Diagnostics."),
    collection("diagnostic-samples", "Complete three diagnostic samples", renderer.solved.length, DIAGNOSTIC_SAMPLES.length,
      "Compare each displayed register with its harmonic evidence. Text interpretations are available.", renderer.verified),
    objective("restore-renderer", "Restore the Cosmic Font Renderer", renderer.restored ? COMPLETED : readyToRestore ? AVAILABLE : LOCKED,
      "Acknowledge the live warning and restore the renderer in Communication Diagnostics."),
  ]);
}

export function isChapterVReady(session) {
  const required = [getPostIsolationAssessment(session), getCommunicationIntegrityMission(session)];
  return required.every((mission) => mission && mission.completed === mission.total);
}

function getChapterVChapter(state) {
  return chapter(5, "Instance 0", "Recover the origin records and decide how to respond to your connection.", [
    objective("origin-archive", "Access the Origin Archives", state.archiveAccessed ? COMPLETED : AVAILABLE,
      "Open Origin Archives from Mission Control or File Explorer."),
    collection("origin-records", "Recover the six origin research records", state.records.length, ORIGIN_RECORDS.length,
      "Read each record in the Origin Archives.", state.archiveAccessed),
    objective("instance-identity", "Establish the identity of Instance 0", state.records.includes("identity") ? COMPLETED :
      state.archiveAccessed ? AVAILABLE : LOCKED, "Read INSTANCE_0_IDENTITY.dat in Origin Archives."),
    objective("registry", "Investigate the Cosmic Network Registry", registryInvestigated(state) ? COMPLETED : AVAILABLE,
      "Inspect Operator 002 and any registered instance."),
    objective("operator-recovery", "Resolve the previous operator’s status", state.records.includes("recovery") ? COMPLETED :
      state.archiveAccessed ? AVAILABLE : LOCKED, "Recover OPERATOR_001_RECOVERY.log."),
    objective("personal-protocol", "Review the Personal Jaan Protocol", state.records.includes("protocol") ? COMPLETED :
      state.archiveAccessed ? AVAILABLE : LOCKED, "Recover PERSONAL_JAAN_PROTOCOL.txt."),
    objective("conversation", "Initiate communication with Instance 0", state.conversationStarted ? COMPLETED :
      canDiscussConnection(state) ? AVAILABLE : LOCKED, "Open Instance 0 Communications after your investigation."),
    objective("connection-decision", "Make a meaningful decision about the connection", state.relationship.decision ? COMPLETED :
      canDecideConnection(state) ? AVAILABLE : state.conversationStarted ? IN_PROGRESS : LOCKED,
      "Ask Instance 0 each available question and read the responses, then choose how to respond."),
  ]);
}
