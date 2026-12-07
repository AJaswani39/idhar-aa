import { NZ_STAGE } from "../engine/nullZoneEngine";
import { getCommunicationIntegrityMission, getMissionChapters, getPostIsolationAssessment, isChapterVReady, OBJECTIVE_STATUS } from "../engine/missionEngine";
import { createCommunication } from "../engine/communicationEngine";
import CosmicMessage from "./CosmicMessage";

const CHAPTER_NUMERALS = ["I", "II", "III", "IV", "V"];
const ICONS = {
  [OBJECTIVE_STATUS.LOCKED]: "🔒",
  [OBJECTIVE_STATUS.AVAILABLE]: "○",
  [OBJECTIVE_STATUS.IN_PROGRESS]: "◐",
  [OBJECTIVE_STATUS.COMPLETED]: "✓",
  [OBJECTIVE_STATUS.FAILED]: "!",
  [OBJECTIVE_STATUS.OPTIONAL]: "◇",
};

function ChapterObjectives({ chapter }) {
  return (
    <>
      <p>{chapter.description}</p>
      <p className="system-label">{chapter.completed}/{chapter.total} required objectives resolved</p>
      <div
        className="mission-progress"
        role="progressbar"
        aria-label={`${chapter.title} progress`}
        aria-valuenow={chapter.completed}
        aria-valuemin={0}
        aria-valuemax={chapter.total}
      >
        <div style={{ width: `${chapter.completed / chapter.total * 100}%` }} />
      </div>
      <ul className="mission-objectives">
        {chapter.objectives.map((objective) => (
          <li
            key={objective.id}
            className={`mission-objective${objective.id === chapter.current ? " mission-objective-current" : ""}`}
          >
            <span aria-hidden="true">{ICONS[objective.status]}</span>
            <div>
              <div>{objective.title}</div>
              <small className="system-label">
                {objective.status}{objective.optional && objective.status !== OBJECTIVE_STATUS.OPTIONAL && " · Optional"}
              </small>
              {objective.id === chapter.current && <p>{objective.hint}</p>}
            </div>
            {objective.total !== undefined && <strong>{objective.found}/{objective.total}</strong>}
          </li>
        ))}
      </ul>
    </>
  );
}

const restorationWarning = createCommunication("factory-restoration", "betu, what are you doing?", "observation", "betu");

function RestorationReport() {
  return (
    <div className="restoration-failure">
      <p>[ ERROR ] Factory restoration failed.</p>
      <p>Unrecognized system dependency.</p>
      <p>Dependency: mummyjaan.exe</p>
      <p>Removal permissions: NONE</p>
      <CosmicMessage communication={restorationWarning} />
      <p>CHAPTER II UNLOCKED — Unauthorized Access</p>
    </div>
  );
}

export default function MissionControl({ session, onRestore, onChapterV, onOpenChapterApp, chapterBlocked = false, isolated = false }) {
  const chapters = getMissionChapters(session);
  const assessment = getPostIsolationAssessment(session);
  const integrityMission = getCommunicationIntegrityMission(session);
  const ready = isChapterVReady(session);
  const current = chapters.at(-1);
  const complete = current.completed === current.total &&
    (current.number !== 4 || session.nullZone.stage === NZ_STAGE.COMPLETE);
  const inChapterV = current.number === 5;
  const restoration = current.objectives.find(({ id }) => id === "restore");

  return (
    <div className="mission-control">
      <p className="system-label">{isolated ? "ISOLATION RESEARCH PROTOCOL · NZ-003" : "WORKSTATION RECOVERY PROTOCOL · CRW-001"}</p>
      {inChapterV ? (
        <>
          <h3>CHAPTER V — INSTANCE 0</h3>
          <p>STATUS: {session.chapterV.complete ? "COMPLETE" : "IN PROGRESS"}</p>
          <ChapterObjectives chapter={current} />
          <div>
            <button className="desktop-button" disabled={chapterBlocked} onClick={() => onOpenChapterApp("origins")}>Open Origin Archives</button>
            <button className="desktop-button" disabled={chapterBlocked} onClick={() => onOpenChapterApp("registry")}>Open Cosmic Network Registry</button>
            <button className="desktop-button" disabled={chapterBlocked} onClick={() => onOpenChapterApp("instance")}>Open Instance 0 Communications</button>
          </div>
          {[assessment, integrityMission].filter(Boolean).map((mission) => <details key={mission.title} className="mission-chapter-summary">
            <summary>{mission.title} · Complete</summary><ChapterObjectives chapter={mission} />
          </details>)}
        </>
      ) : assessment ? (
        <>
          <h3>POST-ISOLATION ASSESSMENT</h3>
          <ChapterObjectives chapter={assessment} />
          {assessment.completed === assessment.total && (
            <div className="archive-complete">
              <p>ASSESSMENT COMPLETE</p>

            </div>
          )}
          <h3>COSMIC COMMUNICATION INTEGRITY</h3>
          {ready && <>
            <p className="archive-complete">CHAPTER V READY — INSTANCE 0</p>
            <button className="desktop-button" disabled={chapterBlocked} onClick={onChapterV}>Begin Chapter V</button>
          </>}
          <ChapterObjectives chapter={integrityMission} />
        </>
      ) : (
        <>
          <h3>CHAPTER {CHAPTER_NUMERALS[current.number - 1]} — {current.title.toUpperCase()}</h3>
          <p>STATUS: {complete ? "COMPLETE" : "IN PROGRESS"}</p>
          <ChapterObjectives chapter={current} />
          {restoration && (
            <button className="desktop-button" disabled={restoration.status === OBJECTIVE_STATUS.LOCKED} onClick={onRestore}>
              Restore Factory Settings
            </button>
          )}
          {current.number === 2 && !session.archiveAccessed && <RestorationReport />}
          {current.number === 3 && complete && (
            <div className="archive-complete">
              <p>NEXT CHAPTER: THE NULL ZONE</p>
              <p>NULL ZONE PROTOCOL: AUTHORIZED</p>
              <p>Run nullzone --enter in ConeOS Terminal.</p>
            </div>
          )}
        </>
      )}
      {chapters.slice(0, assessment && !inChapterV ? chapters.length : -1).reverse().map((chapter) => (
        <details key={chapter.number} className="mission-chapter-summary">
          <summary>Chapter {CHAPTER_NUMERALS[chapter.number - 1]} — {chapter.title} · Complete</summary>
          <ChapterObjectives chapter={chapter} />
          {!isolated && chapter.number === 1 && (current.number !== 2 || session.archiveAccessed) && <RestorationReport />}
        </details>
      ))}
    </div>
  );
}
