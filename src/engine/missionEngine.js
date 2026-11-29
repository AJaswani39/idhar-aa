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
  ].slice(0, story.chapter);
}
