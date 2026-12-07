import { NULL_ZONE_CALL } from "../engine/nullZoneEngine";
import { useEffect, useRef, useState } from "react";
import { ANOMALIES, canMaintainIsolation, NULL_ZONE_RECORDS, NZ_STAGE, SUBSYSTEMS } from "../engine/nullZoneEngine";
import CosmicMessage from "./CosmicMessage";
import MissionControl from "./MissionControl";
import "./NullZone.css";

const SECTIONS = ["Diagnostics", "Research Archives", "Isolation Control", "Mission Control"];
const STAGE = NZ_STAGE;

function Diagnostics({ zone, onAction }) {
  const { initialized, networkVerified, instanceScanned, investigated, stage } = zone;
  return (
    <>
      <h2>Diagnostics</h2>
      <div className="nz-actions">
        <button onClick={() => onAction("initialize")} disabled={initialized}>Initialize NZ-003</button>
        <button onClick={() => onAction("verify-network")} disabled={!initialized || networkVerified}>Verify network isolation</button>
        <button onClick={() => onAction("scan-instance")} disabled={!networkVerified || instanceScanned}>Run Instance 0 detection scan</button>
      </div>
      <ul className="nz-status-list">
        <li>Environment: {initialized ? "initialized" : "awaiting initialization"}</li>
        <li>Network verification: {networkVerified ? "isolation confirmed" : "pending"}</li>
        <li>Detection scan: {instanceScanned ? "complete" : "pending"}</li>
      </ul>
      {zone.anomalies.length > 0 && (
        <>
          <h3>Anomaly log</h3>
          <ul className="nz-status-list">
            {zone.anomalies.map((anomaly) => (
              <li key={anomaly}>{anomaly} · {investigated.includes(anomaly) ? "investigated" : "detected"}</li>
            ))}
          </ul>
          <div className="nz-actions">
            {stage === STAGE.PHANTOM && <button onClick={() => onAction("investigate-phantom")}>Investigate phantom connection</button>}
            {stage === STAGE.PRIVILEGES && <button onClick={() => onAction("rescan-privileges")}>Run administrative discrepancy scan</button>}
            {stage === STAGE.ENDPOINT && <button onClick={() => onAction("trace-endpoint")}>Trace connection endpoint</button>}
          </div>
          {stage === STAGE.TIMESTAMP && <p>Modification discrepancy logged. Review Research Archives.</p>}
          {investigated.includes(ANOMALIES.PRIVILEGES) && (
            <p className="nz-output">INSTANCE 0: NOT DETECTED<br />INSTANCE 0 PRIVILEGES: ACTIVE</p>
          )}
        </>
      )}
    </>
  );
}

function ResearchArchives({ zone, onAction }) {
  const [selected, setSelected] = useState(null);
  const timestampChanged = zone.anomalies.includes(ANOMALIES.TIMESTAMP);
  const record = NULL_ZONE_RECORDS.find(({ id }) => id === selected);
  return (
    <>
      <h2>Research Archives</h2>
      {!zone.instanceScanned && <p>Complete the detection scan in Diagnostics to unlock the records.</p>}
      <ul className="nz-records">
        {NULL_ZONE_RECORDS.map(({ id, name }) => (
          <li key={id}>
            <button disabled={!zone.instanceScanned} aria-pressed={selected === id} onClick={() => {
              setSelected(id);
              onAction("read-record", id);
            }}>
              {name}{zone.recoveredRecords.includes(id) ? " ✓" : ""}
            </button>
            {id === "endpoint" && timestampChanged && <small>MODIFIED: CURRENT SESSION</small>}
          </li>
        ))}
      </ul>
      {record && (
        <article className="nz-record">
          <h3>{record.name}</h3>
          <p>{record.content}</p>
          {record.id === "endpoint" && zone.stage === STAGE.TIMESTAMP && (
            <button onClick={() => onAction("verify-timestamp")}>Verify modification timestamp</button>
          )}
          {record.id === "endpoint" && zone.investigated.includes(ANOMALIES.TIMESTAMP) && (
            <p>Timestamp verified. No active network connection recorded. Run the follow-up scan in Diagnostics.</p>
          )}
        </article>
      )}
    </>
  );
}

function IsolationControl({ zone, onAction }) {
  const available = canMaintainIsolation(zone);
  return (
    <>
      <h2>Isolation Control</h2>
      {zone.calibratedSubsystems.length === SUBSYSTEMS.length && <p>Maintenance complete. All subsystems calibrated.</p>}
      {!available && <p>Complete the detection scan and recover all three research records to begin maintenance.</p>}
      {SUBSYSTEMS.map(({ id, name }) => {
        const inspected = zone.inspectedSubsystems.includes(id);
        const calibrated = zone.calibratedSubsystems.includes(id);
        return (
          <section className="nz-subsystem" key={id}>
            <div><h3>{name}</h3><small>{calibrated ? "Calibrated" : inspected ? "Inspection complete · calibration due" : "Awaiting inspection"}</small></div>
            <div className="nz-actions">
              <button disabled={!available || inspected} onClick={() => onAction("inspect-subsystem", id)}>Inspect {name}</button>
              <button disabled={!inspected || calibrated} onClick={() => onAction("calibrate-subsystem", id)}>Calibrate {name}</button>
            </div>
          </section>
        );
      })}
    </>
  );
}

function ReconnectionReport({ stage, onReturn, audioControls }) {
  const title = useRef(null);
  useEffect(() => title.current.focus(), []);

  return (
    <main className="null-zone nz-reconnection">
      <section className="nz-panel">
        <div className="nz-kicker">NZ-003 / ENDPOINT TRACE</div>
        <h1 ref={title} tabIndex={-1}>Connection report</h1>
        <div className="nz-output" aria-live="polite">
          <p>ISOLATION INTEGRITY: 100%</p>
          <p>WORKSTATION CONNECTIONS: 0<br />EXTERNAL CONNECTIONS: 0<br />COSMIC CONNECTIONS: 1</p>
          <p>Locating connection endpoint...</p>
          {stage !== STAGE.LOCATING && (
            <>
              <p>WORKSTATION: NOT CONNECTED<br />OPERATOR: CONNECTED</p>
              <p>Isolation protocol functioning as designed.<br />No system fault detected.</p>
            </>
          )}
          {[STAGE.CONNECTED, STAGE.MESSAGE, STAGE.COMPLETE].includes(stage) && (
            <p>mummyjaan.exe instance connected.</p>
          )}
          {[STAGE.MESSAGE, STAGE.COMPLETE].includes(stage) && (
            <CosmicMessage communication={NULL_ZONE_CALL} />
          )}
        </div>
        {stage === STAGE.COMPLETE && (
          <>
            <p>CHAPTER IV COMPLETE</p>
            <button onClick={onReturn}>Return to ConeOS</button>
          </>
        )}
        {audioControls}
      </section>
    </main>
  );
}

export default function NullZone({ session, onAction, onReturn, audioControls, contextHint }) {
  const [section, setSection] = useState(SECTIONS[0]);
  const heading = useRef(null);
  useEffect(() => { heading.current?.focus(); }, []);
  const zone = session.nullZone;

  if ([STAGE.LOCATING, STAGE.REPORT, STAGE.CONNECTED, STAGE.MESSAGE, STAGE.COMPLETE].includes(zone.stage)) {
    return <ReconnectionReport stage={zone.stage} onReturn={onReturn} audioControls={audioControls} />;
  }

  const pulse = zone.stage === STAGE.PULSE;

  return (
    <main className="null-zone">
      <header className="nz-header">
        <div>
          <p className="nz-kicker">RESEARCH PROTOCOL / NZ-003</p>
          <h1 ref={heading} tabIndex={-1}>The Null Zone</h1>
        </div>
        <div className="nz-integrity">
          <span>ISOLATION INTEGRITY</span>
          <strong>{zone.integrity}%</strong>
          <meter aria-label="Isolation integrity" min={0} max={100} value={zone.integrity} />
        </div>
      </header>
      {audioControls}
      {contextHint}
      <dl className="nz-telemetry" aria-live="polite">
        <div><dt>LOCAL CONNECTIONS</dt><dd>0</dd></div>
        <div><dt>EXTERNAL CONNECTIONS</dt><dd>0</dd></div>
        <div><dt>COSMIC CONNECTIONS</dt><dd>{pulse ? 1 : 0}</dd></div>
        <div><dt>INSTANCE 0</dt><dd>{zone.instanceScanned ? "NOT DETECTED" : "SCAN PENDING"}</dd></div>
        <div><dt>STATUS</dt><dd>{zone.networkVerified ? "ISOLATED" : "VERIFICATION PENDING"}</dd></div>
      </dl>
      <nav className="nz-navigation" aria-label="Null Zone sections">
        {SECTIONS.map((name) => (
          <button key={name} aria-current={name === section ? "page" : undefined} onClick={() => setSection(name)}>{name}</button>
        ))}
      </nav>
      <section className="nz-panel">
        {section === "Diagnostics" && <Diagnostics zone={zone} onAction={onAction} />}
        {section === "Research Archives" && <ResearchArchives zone={zone} onAction={onAction} />}
        {section === "Isolation Control" && <IsolationControl zone={zone} onAction={onAction} />}
        {section === "Mission Control" && <MissionControl session={session} isolated />}
      </section>
    </main>
  );
}
