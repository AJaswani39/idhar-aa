import { useEffect, useReducer, useState, useSyncExternalStore } from "react";
import { createSocialSession } from "../engine/socialSession";
import { createNPCResponseEngine } from "../ai/npcResponseEngine";
import { browserReducer, createBrowser } from "../engine/intranet";
import ConeBrowser from "./ConeBrowser";

const view = {
  clock: { mode: "frozen", display: "08:43:19" }, system: { firmware: {} }, live: {},
  rows: [], events: [], power: "ONLINE",
};

export default function SocialLab() {
  const [mode, setMode] = useState("offline");
  const [status, setStatus] = useState("active");
  const [events, setEvents] = useState([]);
  const [sample, setSample] = useState(0);
  const [browser, send] = useReducer(browserReducer, undefined, () => createBrowser());
  const [simulation] = useState(() => {
    let mode = "offline";
    const provider = {
      id: "mock", available: () => true, signedIn: () => true,
      generate: async () => ({ text: "deliberately invalid JSON" }),
    };
    return {
      setMode(next) { mode = next; },
      store: createSocialSession({ engine: createNPCResponseEngine(provider), delays: { first: 900, interval: 1400, typing: 350 },
        settings: { getSnapshot: () => ({ enabled: mode === "invalid", status: "CONNECTED", model: "mock", limit: 20 }) } }),
    };
  });
  const social = simulation.store;
  const state = useSyncExternalStore(social.subscribe, social.getSnapshot);
  useEffect(() => () => social.dispose(), [social]);
  useEffect(() => {
    social.configure({
      status, access: { chapter: 3 }, context: { chapter: 3 }, timestamp: () => "LAB 08:43:19",
      emit: (event) => setEvents((previous) => [...previous.slice(-30), event]),
    });
  }, [social, status]);

  function populate(event) {
    const data = { community: "AskDaapu", title: "Laboratory evidence " + (sample + 1),
      body: "How should an operator compare conflicting manifestation observations?", preferOffline: mode === "offline" };
    const url = social.publish(data);
    if (event.shiftKey) social.publish(data);
    if (url) {
      setSample(sample + 1);
      send({ type: "navigate", url });
    }
  }

  return <section className="canon-control-panel">
    <h2>Keenchhit session simulator</h2>
    <p>Uses offline templates or a mock invalid response. No live AI requests.</p>
    <div className="canon-fields">
      <label>Test provider <select aria-label="Test provider" value={mode} onChange={(event) => {
        simulation.setMode(event.target.value); setMode(event.target.value);
      }}><option value="offline">Offline</option><option value="invalid">Mock malformed reply</option></select></label>
      <button disabled={status !== "active"} onClick={populate}>Populate test discussion</button>
      <button disabled={status !== "active"} onClick={() => populate({ shiftKey: true })}>Test duplicate submission</button>
      <button disabled={status === "terminal"} onClick={() => setStatus(status === "active" ? "paused" : "active")}>
        {status === "active" ? "Simulate restart pause" : "Resume simulated workstation"}
      </button>
      <button disabled={status === "terminal"} onClick={() => setStatus("terminal")}>Simulate Death Gate</button>
    </div>
    <p>{state.pending.length} pending replies · {state.notifications.length} notifications · {events.length} recent events</p>
    <details><summary>Inspect participants, context and delivery</summary><pre>{JSON.stringify({
      pending: state.pending, notifications: state.notifications, threads: state.comments,
      events, lastGeneration: state.diagnostic,
    }, null, 2)}</pre></details>
    {status !== "terminal" && <ConeBrowser state={browser} send={send} access={{ chapter: 3 }} view={view}
      social={social} socialState={state} />}
  </section>;
}
