import AnticipationButton from "./AnticipationButton";
import { INCIDENT_REPORT } from "../engine/rendererEngine";
import { FINAL_REPORT } from "../engine/dreadEngine";
import { createCommunication } from "../engine/communicationEngine";
import CosmicMessage from "./CosmicMessage";
import {
  CLASSIFIED_DOCUMENTS,
  SEALED_DOCUMENT,
} from "../engine/archiveEngine";

import "./ClassifiedArchives.css";

const sealedIntervention = createCommunication("sealed-record-intervention", "why are you still looking, betu?", "correction", "cosmic");

function ClassifiedArchives({
  classifiedOpened,
  postIsolation,
  reportRead,
  renderer,
  onAnticipate,
  sealedOpened,
  sealedCorrupted,
  selectedArchive,
  authorizationAppendix,
  onRead,
  onCloseDocument,
  onBack,
}) {
  const recoveredCount = classifiedOpened.length;
  const showingSealed = selectedArchive?.id === SEALED_DOCUMENT.id;

  return (
    <div className="classified-archives">
      <button
        className="desktop-button"
        onClick={onBack}
      >
        ← Documents
      </button>

      <header className="archive-header">
        <h2>COSMIC_NETWORK</h2>

        <p>RESTRICTED RESEARCH DIRECTORY</p>

        <span>AUTHORIZATION COULD NOT BE VERIFIED</span>
      </header>

      <div className="archive-progress">
        Classified records recovered: {recoveredCount}/
        {CLASSIFIED_DOCUMENTS.length}
      </div>

      <div className="archive-list">
        {CLASSIFIED_DOCUMENTS.map((document) => (
          <button
            key={document.id}
            className="archive-file"
            onClick={() => onRead(document)}
          >
            <span>
              {classifiedOpened.includes(document.id)
                ? "✓"
                : "▤"}
            </span>

            {document.name}
          </button>
        ))}
        {postIsolation && (
          <button className="archive-file" onClick={() => onRead(FINAL_REPORT)}>
            <span aria-hidden="true">{reportRead ? "✓" : "▤"}</span>
            {FINAL_REPORT.name}
          </button>
        )}
        {renderer.investigated && (
          <button className="archive-file" onClick={() => onRead(INCIDENT_REPORT)}>
            <span aria-hidden="true">{renderer.reportRead ? "✓" : "▤"}</span>
            {INCIDENT_REPORT.name}
          </button>
        )}
      </div>

      <div className="sealed-directory">
        <h3>🔒 DO_NOT_OPEN</h3>

        <p>Access expressly prohibited.</p>

        <AnticipationButton
          cue="anticipate-sealed"
          onAnticipate={onAnticipate}
          className="sealed-file"
          onClick={() => onRead(SEALED_DOCUMENT)}
        >
          {sealedOpened ? "✓" : "⚠"}{" "}
          {SEALED_DOCUMENT.name}
        </AnticipationButton>
      </div>

      {selectedArchive && (
        <article className="archive-document">
          <header>
            <span>CLASSIFIED RECORD</span>

            <button onClick={onCloseDocument} aria-label="Close classified document">
              ×
            </button>
          </header>

          <h3>{selectedArchive.title}</h3>

          {showingSealed && sealedCorrupted ? (
            <CosmicMessage communication={sealedIntervention} />
          ) : (
            <div className="archive-document-body">
              {selectedArchive.content}
              {authorizationAppendix && `\n\n${authorizationAppendix}`}
            </div>
          )}

          {showingSealed && (
            <div className="archive-security-alert">
              [ ALERT ] Unauthorized access recorded.
              <br />
              Instance 0 has been notified.
            </div>
          )}
        </article>
      )}

      {recoveredCount === CLASSIFIED_DOCUMENTS.length && (
        <div className="archive-complete">
          [ OK ] All classified research records recovered.
          <br />
          Further analysis required.
        </div>
      )}
    </div>
  );
}

export default ClassifiedArchives;