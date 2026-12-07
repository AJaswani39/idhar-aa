import { useEffect, useRef } from "react";
import { ENDINGS } from "../engine/consequenceEngine";
import "./EndingScreens.css";

function ReportHeading({ children }) {
  const heading = useRef(null);

  useEffect(() => {
    heading.current.focus();
  }, []);

  return <h1 ref={heading} tabIndex={-1}>{children}</h1>;
}

export function EndingScreen({ endingId, snapshot, onNewGame, onTitle, onCollection }) {
  const ending = ENDINGS[endingId];
  const chapterNumber = ["I", "II", "III", "IV", "V"][snapshot.chapter - 1] ?? snapshot.chapter;
  const stats = [
    ["Operator status", ending.status],
    ["Workstation access", "Revoked"],
    ["Chapter reached", `${chapterNumber} — ${snapshot.chapterTitle}`],
    ["Chapter objectives resolved", `${snapshot.objectivesResolved}/${snapshot.objectivesRequired}`],
    ["Research documents recovered", `${snapshot.ordinaryDocuments.length + snapshot.classifiedDocuments.length}/${snapshot.researchTotal}`],
    ["Ordinary documents recovered", snapshot.ordinaryDocuments.length],
    ["Classified documents recovered", snapshot.classifiedDocuments.length],
    ["Termination attempts", snapshot.terminationAttempts],
    ["Network disconnection attempts", snapshot.disconnectionAttempts],
    ["Apologies", snapshot.apologies],
    ["Warnings acknowledged", snapshot.warningsAcknowledged.length],
    ["Sealed archive accessed", snapshot.sealedOpened ? "Yes" : "No"],
    ["Null Zone authorized", snapshot.nullZoneAuthorized ? "Yes" : "No"],
    ...(snapshot.chapter >= 4 ? [
      ["Null Zone research recovered", `${snapshot.nullZoneRecords.length}/${snapshot.nullZoneRecordTotal}`],
      ["Null Zone chapter completed", snapshot.nullZoneCompleted ? "Yes" : "No"],
    ] : []),
    ["Final action", snapshot.trigger],
  ];

  return (
    <main className="ending-screen">
      <div className="ending-panel">
        <p className="ending-label">IDHAR AA · ENDING {endingId}</p>
        <ReportHeading>{ending.title}</ReportHeading>
        <p>{ending.description}</p>
        <h2>Session report</h2>
        <dl>
          {stats.map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
          ))}
        </dl>
        <div className="ending-actions">
          <button onClick={onNewGame}>New Game</button>
          <button onClick={onTitle}>Return to Title</button>
          <button onClick={onCollection}>Ending Collection</button>
        </div>
      </div>
    </main>
  );
}

export function EndingCollection({ discovered, onBack }) {
  const entries = Object.entries(ENDINGS);

  return (
    <main className="ending-screen">
      <div className="ending-panel">
        <ReportHeading>Ending Collection</ReportHeading>
        <p className="ending-label">ENDINGS DISCOVERED: {discovered.length}/{entries.length}</p>
        <ul className="ending-list">
          {entries.map(([id, ending]) => {
            const unlocked = discovered.includes(id);
            return (
              <li key={id}>
                <h2>{id} — {unlocked ? ending.title : "Locked"}</h2>
                {unlocked && <p>{ending.description}</p>}
              </li>
            );
          })}
        </ul>
        <div className="ending-actions"><button onClick={onBack}>Back</button></div>
      </div>
    </main>
  );
}
