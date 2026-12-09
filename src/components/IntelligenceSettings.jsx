import "./IntelligenceSettings.css";
import { useSyncExternalStore } from "react";
import { aiSettings } from "../ai/aiSettings";

export default function IntelligenceSettings() {
  const state = useSyncExternalStore(aiSettings.subscribe, aiSettings.getSnapshot);
  return <details className="keenchhit-intelligence">
    <summary>Keenchhit Intelligence</summary>
    <section className="keenchhit-settings">
      <h2>KEENCHHIT INTELLIGENCE</h2>
      <p>Mode: {state.enabled ? "AI ENHANCED" : "OFFLINE"} · Provider: Puter.js · Connection: {state.status}</p>
      <p>AI is optional. Fictional posts and relevant game context may be sent to Puter and an external model.
        Requests use your signed-in account’s allowance. Additional usage may require payment.
        Offline play remains available. Use fictional content only.</p>
      {!state.enabled && <button onClick={aiSettings.enable}>Enable AI-enhanced NPC responses</button>}
      {state.enabled && <>
        {!state.ready && !state.busy && <button onClick={aiSettings.enable}>Retry provider initialization</button>}
        <button disabled={!state.ready || state.busy || state.status === "CONNECTED"} onClick={aiSettings.connect}>Connect Puter account</button>
        <button disabled={!state.ready || state.busy} onClick={aiSettings.disconnect}>Disconnect Puter account</button>
        <button disabled={state.status !== "CONNECTED" || state.busy} onClick={aiSettings.testConnection}>Test connection</button>
        <button onClick={aiSettings.disable}>Disable AI integration</button>
      </>}
      <label>Supported model <select value={state.model} disabled={!state.models.length} onChange={(event) => aiSettings.selectModel(event.target.value)}>
        {!state.models.length && <option value="">Test connection to discover models</option>}
        {state.models.map(({ id, name }) => <option key={id} value={id}>{name} ({id})</option>)}
      </select></label>
      <label>Session AI request limit <input type="number" min="1" max="20" value={state.limit}
        onChange={(event) => aiSettings.setLimit(event.target.valueAsNumber)} /></label>
      {(state.busy || state.notice) && <p role="status">{state.busy ? "Checking provider…" : state.notice}</p>}
    </section>
  </details>;
}
