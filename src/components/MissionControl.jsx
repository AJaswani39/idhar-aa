import { getMissionChapters, OBJECTIVE_STATUS } from "../engine/missionEngine";
import CosmicMessage from "./CosmicMessage";

const CHAPTER_NUMERALS = ["I", "II", "III"];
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
        aria-label={`Chapter ${chapter.number} progress`}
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

function RestorationReport() {
  return (
    <div className="restoration-failure">
      <p>[ ERROR ] Factory restoration failed.</p>
      <p>Unrecognized system dependency.</p>
      <p>Dependency: mummyjaan.exe</p>
      <p>Removal permissions: NONE</p>
      <CosmicMessage register="betu">betu, what are you doing?</CosmicMessage>
      <p>CHAPTER II UNLOCKED — Unauthorized Access</p>
    </div>
  );
}

export default function MissionControl({ session, onRestore }) {
  const chapters = getMissionChapters(session);
  const current = chapters.at(-1);
  const complete = current.completed === current.total;
  const restoration = current.objectives.find(({ id }) => id === "restore");

  return (
    <div className="mission-control">
      <p className="system-label">WORKSTATION RECOVERY PROTOCOL · CRW-001</p>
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
        </div>
      )}
      {chapters.slice(0, -1).reverse().map((chapter) => (
        <details key={chapter.number} className="mission-chapter-summary">
          <summary>Chapter {CHAPTER_NUMERALS[chapter.number - 1]} — {chapter.title} · Complete</summary>
          <ChapterObjectives chapter={chapter} />
          {chapter.number === 1 && (current.number !== 2 || session.archiveAccessed) && <RestorationReport />}
        </details>
      ))}
    </div>
  );
}
