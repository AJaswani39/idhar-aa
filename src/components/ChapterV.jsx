import { useEffect, useRef, useState } from "react";
import {
  CHAPTER_V_CONCLUSION, CHAPTER_V_QUESTIONS, INSTANCE_RECORDS, ORIGIN_RECORDS,
  canDecideConnection, canDiscussConnection, connectionChoices, INSTANCE_ZERO_GREETING,
} from "../engine/chapterVEngine";
import CosmicMessage from "./CosmicMessage";
import "./ChapterV.css";

export function OriginArchives({ state, dispatch }) {
  const [selected, setSelected] = useState(null);
  const record = ORIGIN_RECORDS.find(({ id }) => id === selected);
  return (
    <div className="origin-archives">
      <p className="system-label">File Explorer / Origin Archives</p>
      {ORIGIN_RECORDS.map(({ id, name }) => (
        <button className="file-item" aria-pressed={record?.id === id} key={id} onClick={() => {
          setSelected(id);
          dispatch({ type: "read-origin", id });
        }}>{state.records.includes(id) ? "✓ " : ""}{name}</button>
      ))}
      {record && <article className="document-content">
        <h3>{record.name}</h3>
        <p className="document-text">{record.body}</p>
      </article>}
    </div>
  );
}

export function CosmicRegistry({ state, dispatch }) {
  const [inspected, setInspected] = useState(null);
  const record = INSTANCE_RECORDS.find(({ id }) => id === inspected);
  function button({ id, label }) {
    return <button key={id} className="desktop-button" aria-pressed={id === inspected} onClick={() => {
      setInspected(id);
      dispatch({ type: "inspect-registry", id });
    }}>{label}{state.registryRecords.includes(id) ? " ✓" : ""}</button>;
  }
  return (
    <div className="cosmic-registry">
      <p>Select an endpoint or instance to inspect its registry entry.</p>
      <div className="cosmic-registry-link" role="group" aria-label="Operator association">
        {button(INSTANCE_RECORDS[0])}<span aria-hidden="true">⟷</span>{button(INSTANCE_RECORDS.at(-1))}
      </div>
      <div className="cosmic-registry-index" role="group" aria-label="Other registered instances">
        {INSTANCE_RECORDS.slice(1, -1).map(button)}
      </div>
      {record && <section className="document-content" aria-live="polite">
        <h3>{record.label}</h3>
        <p>CLASSIFICATION: {record.classification.toUpperCase()}</p>
        {record.id === "operator" && <dl className="registry-details">
          <div><dt>OPERATOR</dt><dd>002</dd></div>
          <div><dt>ASSOCIATED JAAN</dt><dd>INSTANCE 0</dd></div>
          <div><dt>CONNECTION ORIGIN</dt><dd>UNRESOLVED</dd></div>
          <div><dt>CONNECTION AGE</dt><dd>PREDATES SESSION</dd></div>
        </dl>}
      </section>}
    </div>
  );
}

export function InstanceConversation({ session, dispatch, blocked }) {
  const state = session.chapterV;
  const pending = CHAPTER_V_QUESTIONS.find(({ id }) => id === state.pendingQuestion);
  const selectedChoice = connectionChoices(session.behavior).find(({ id }) => id === state.relationship.decision);
  if (!state.conversationStarted) {
    const ready = canDiscussConnection(state);
    return (
      <>
        <p>{ready ? "The channel is available." : "Recover six origin records and inspect Operator 002 and a registered instance."}</p>
        <button className="desktop-button" disabled={!ready || blocked} onClick={() => dispatch({ type: "initiate" })}>
          Initiate communication
        </button>
      </>
    );
  }

  return (
    <div className="instance-conversation">
      <p className="system-label">CHANNEL OPEN / INSTANCE 0</p>
      {state.answered.length === 0 && !pending && <CosmicMessage communication={INSTANCE_ZERO_GREETING} />}
      <div aria-live="polite" aria-atomic="true">
        {pending && <section className="document-content">
          <p>{pending.label}</p>
          <CosmicMessage communication={pending.response} />
          <button className="desktop-button" onClick={() => dispatch({ type: "acknowledge", id: pending.id })}>Acknowledge response</button>
        </section>}
      </div>
      {state.answered.length < CHAPTER_V_QUESTIONS.length && <div role="group" aria-label="Questions for Instance 0">
        {CHAPTER_V_QUESTIONS.filter(({ id }) => !state.answered.includes(id)).map(({ id, label }) => (
          <button className="desktop-button" key={id} disabled={Boolean(pending) || blocked}
            onClick={() => dispatch({ type: "ask", id })}>{label}</button>
        ))}
      </div>}
      {state.answered.length > 0 && <details>
        <summary>Conversation transcript</summary>
        {state.answered.map((id) => {
          const { label, response } = CHAPTER_V_QUESTIONS.find((item) => item.id === id);
          return <div key={id}><p>{label}</p><CosmicMessage communication={response} /></div>;
        })}
      </details>}
      {canDecideConnection(state) && !selectedChoice && <fieldset disabled={blocked}>
        <legend>How will you respond to the connection?</legend>
        {connectionChoices(session.behavior).map(({ id, label }) => (
          <button className="desktop-button" key={id} onClick={() => dispatch({ type: "decide", id })}>{label}</button>
        ))}
      </fieldset>}
      {selectedChoice && <p role="status">Response recorded · {selectedChoice.label}</p>}
    </div>
  );
}

export function ChapterVConclusion({ scene, onReturn, audioControls }) {
  const heading = useRef(null);
  const frame = CHAPTER_V_CONCLUSION[scene];
  const complete = frame.duration === null;
  useEffect(() => { heading.current?.focus(); }, [complete]);
  return (
    <main className="instance-conclusion">
      <section aria-live="polite">
        {complete ? <>
          <h1 tabIndex={-1} ref={heading}>CHAPTER V — INSTANCE 0</h1>
          <p>STATUS: COMPLETE</p>
          <p>NEXT CHAPTER:<br />IDHAR AA</p>
          <button className="desktop-button" onClick={onReturn}>Return to ConeOS</button>
        </> : <>
          <h1 tabIndex={-1} ref={heading}>INSTANCE IDENTITY: VERIFIED</h1>
          <p>COSMIC NETWORK: OPERATIONAL</p>
          <p>CONNECTION ENDPOINT: OPERATOR 002</p>
          {frame.communication && <CosmicMessage communication={frame.communication} />}
        </>}
      </section>
      {audioControls}
    </main>
  );
}
