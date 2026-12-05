import { useState } from "react";
import { describeRegister, verifyCommunication } from "../engine/communicationEngine";
import { COSMIC_HARMONICS } from "../engine/cosmicHarmonicRegistry";
import { canRestoreRenderer, DIAGNOSTIC_ANSWERS, DIAGNOSTIC_SAMPLES } from "../engine/rendererEngine";
import CosmicMessage from "./CosmicMessage";
import "./CommunicationDiagnostics.css";

export default function CommunicationDiagnostics({ renderer, dispatch, onPlay, onStop, onRestore, onAnswer, blocked }) {
  const [selection, setSelection] = useState("A");
  const [feedback, setFeedback] = useState("");
  const sample = DIAGNOSTIC_SAMPLES.find(({ id }) => id === selection);
  const { communication } = sample;
  const harmonic = COSMIC_HARMONICS[communication.harmonic];
  const solved = renderer.solved.includes(selection);
  const lastLive = renderer.history.filter(({ eventId }) => !eventId.startsWith("sample-")).at(-1);
  const comparison = renderer.restored ? lastLive
    : renderer.history.findLast((entry) => entry.intendedRegister !== entry.renderedRegister);
  const results = comparison ? verifyCommunication(comparison) : null;

  function answer(id, target) {
    if (id !== sample.answer) {
      setFeedback("Interpretation does not match. Review the harmonic evidence and try again.");
      return;
    }
    setFeedback("Interpretation verified.");
    onAnswer({ type: "diagnostic-answer", id: selection, answer: id }, target);
  }

  return (
    <section className="communication-diagnostics" aria-label="Communication Diagnostics">
      <dl className="diagnostics-status">
        <div><dt>Font renderer</dt><dd>{renderer.integrity}</dd></div>
        <div><dt>Harmonic channel</dt><dd>OPERATIONAL</dd></div>
        <div><dt>Visual integrity</dt><dd>{results?.visual ?? "PENDING"}</dd></div>
        <div><dt>Semantic integrity</dt><dd>{renderer.verified ? results?.semantic : "PENDING"}</dd></div>
      </dl>

      <button className="desktop-button" disabled={renderer.verified}
        onClick={() => dispatch({ type: "verify-harmonic-channel" })}>
        {renderer.verified ? "Harmonic channel verified" : "Verify Harmonic Channel"}
      </button>

      <details>
        <summary>Harmonic reference guide</summary>
        <dl>
          <dt>Cmaj9</dt><dd>Deep maternal affection.</dd>
          <dt>C–F♯ Cosmic Tritone</dt><dd>Genuine warning. Stop and acknowledge.</dd>
          <dt>Petrushka chord</dt><dd>Two major triads a tritone apart. Non-negotiable instruction.</dd>
          <dt>C6/9</dt><dd>Warmth, comfort and home.</dd>
        </dl>
      </details>

      {renderer.verified && (
        <fieldset className="diagnostics-samples">
          <legend>Controlled samples ({renderer.solved.length}/{DIAGNOSTIC_SAMPLES.length})</legend>
          <label>
            Diagnostic sample
            <select value={selection} onChange={(event) => {
              onStop();
              setSelection(event.target.value);
              setFeedback("");
            }}>
              {DIAGNOSTIC_SAMPLES.map(({ id }) =>
                <option key={id} value={id}>Sample {id}{renderer.solved.includes(id) ? " · Verified" : ""}</option>
              )}
            </select>
          </label>
          <p>Displayed register: {describeRegister(communication.renderedRegister)}</p>
          <CosmicMessage communication={communication} />
          <p>Harmonic evidence: {harmonic.name} · {harmonic.meaning}</p>
          <button className="desktop-button" disabled={blocked} onClick={() => onPlay(communication.harmonic)}>Replay Sample {selection}</button>
          <div className="diagnostic-answers" aria-label="Choose a semantic interpretation" role="group">
            {Object.entries(DIAGNOSTIC_ANSWERS).map(([id, label]) =>
              <button className="desktop-button" key={id} disabled={solved || blocked} onClick={(event) => answer(id, event.currentTarget)}>{label}</button>
            )}
          </div>
          <p role="status">{solved ? "Interpretation verified." : feedback}</p>
        </fieldset>
      )}

      <details>
        <summary>Communication history</summary>
        {renderer.history.map((entry) => {
          const verification = verifyCommunication(entry);
          return (
            <article className="diagnostic-history-item" key={entry.eventId}>
              <p><strong>{entry.content}</strong></p>
              <p>Event {entry.eventId} · Renderer {entry.integrity}</p>
              <p>Intended: {describeRegister(entry.intendedRegister)} · Rendered: {describeRegister(entry.renderedRegister)}</p>
              <p>{COSMIC_HARMONICS[entry.harmonic]?.meaning} · Visual {verification.visual} · Semantic {verification.semantic}</p>
            </article>
          );
        })}
      </details>

      {renderer.warningAcknowledged && (
        <p className="system-label">Live warning acknowledged. Optional integrity probe stopped.</p>
      )}
      {!renderer.reportRead && <p>Recover Incident Report 069 from COSMIC_NETWORK to enable restoration.</p>}
      <button className="desktop-button" disabled={blocked || !canRestoreRenderer(renderer)} onClick={onRestore}>
        {renderer.restored ? "Renderer restored" : "Restore Cosmic Font Renderer"}
      </button>
    </section>
  );
}
