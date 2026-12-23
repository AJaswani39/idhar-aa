import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { aiSettings } from "../ai/aiSettings";
import { buildNPCRequest, createNPCResponseEngine } from "../ai/npcResponseEngine";
import { normalizeProviderError } from "../ai/aiProvider";
import { offlineProvider } from "../ai/offlineProvider";
import { COMMUNITY_RECORDS } from "../coneverse/world";
import { CHARACTERS } from "../coneverse/characters";
import { MILESTONES } from "../coneverse/schema";
import SocialLab from "./SocialLab";
import CosmicTypography from "./CosmicTypography";
import IntelligenceSettings from "./IntelligenceSettings";
import "./CanonInspector.css";

const engine = createNPCResponseEngine(aiSettings.provider);
const scenarios = [
  "Why does mummyjaan.exe have infinite memory?",
  "Why does Tritonefinity sound like a chase?",
  "Can terminating the process disconnect the Cosmic Network?",
  "How do I distinguish a cosmic manifestation from a renderer malfunction?",
];

function ReplyList({ replies }) {
  return <ul>{replies.map(({ characterId, body, tone, replyToId }) => <li key={characterId}>
    <strong>{CHARACTERS.find(({ id }) => id === characterId)?.title} · {tone}</strong>
    {characterId === "instance-0" ? <CosmicTypography text={body} /> : <p>{body}</p>}{replyToId && <small>Reply to {replyToId}</small>}
  </li>)}</ul>;
}

export default function NPCLaboratory() {
  const settings = useSyncExternalStore(aiSettings.subscribe, aiSettings.getSnapshot);
  const [provider, setProvider] = useState("offline");
  const [characters, setCharacters] = useState(["daapu"]);
  const [communityId, setCommunity] = useState("askdaapu");
  const [post, setPost] = useState(scenarios[0]);
  const [chapter, setChapter] = useState(1);
  const [milestones, setMilestones] = useState([]);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const lifecycle = useRef({ ticket: 0, active: false });

  function invalidate() {
    lifecycle.current.ticket++;
    lifecycle.current.active = false;
    engine.cancel();
    setBusy(false);
    setResult(null);
  }

  useEffect(() => {
    const requestState = lifecycle.current;
    const unsubscribe = aiSettings.onInvalidate(() => {
      requestState.ticket++;
      requestState.active = false;
      engine.cancel();
      setBusy(false);
      setResult(null);
    });
    return () => {
      unsubscribe();
      requestState.ticket++;
      requestState.active = false;
      engine.cancel();
    };
  }, []);

  const request = useMemo(() => buildNPCRequest({ characters, communityId, post,
    sessionContext: { chapter, milestones } }, { laboratory: true }), [characters, communityId, post, chapter, milestones]);
  const contextBytes = new TextEncoder().encode(JSON.stringify(request.messages)).length;

  async function generate() {
    if (lifecycle.current.active || !request.packets.length) return;
    const ticket = ++lifecycle.current.ticket;
    lifecycle.current.active = true;
    setBusy(true);
    const state = aiSettings.getSnapshot();
    try {
      const value = await engine.generate(request, {
        enabled: state.enabled && state.status === "CONNECTED", model: state.model, limit: state.limit,
        preferOffline: provider === "offline",
      });
      if (lifecycle.current.ticket === ticket && !value.stale) setResult(value);
    } finally {
      if (lifecycle.current.ticket === ticket) {
        lifecycle.current.active = false;
        setBusy(false);
      }
    }
  }

  useEffect(() => {
    window.render_game_to_text = () => JSON.stringify({ view: "npc-lab", provider, chapter, speakers: request.packets.length,
      contextBytes, source: result?.provider, fallback: result?.fallback });
    return () => { delete window.render_game_to_text; };
  }, [chapter, contextBytes, provider, request.packets.length, result]);

  return <main className="canon-inspector">
    <header><h1>NPC Laboratory</h1><nav><a href="/canon-inspector">Canon Inspector</a><a href="/">Game title</a></nav></header>
    <IntelligenceSettings />
    <section className="canon-control-panel">
      <h2>Fictional discussion</h2>
      <div className="canon-fields">
        <label>Provider <select aria-label="Provider" value={provider} onChange={(event) => { invalidate(); setProvider(event.target.value); }}>
          <option value="offline">Offline templates</option><option value="puter">Puter.js</option>
        </select></label>
        <label>Chapter <select aria-label="Chapter" value={chapter} onChange={(event) => { invalidate(); setChapter(Number(event.target.value)); }}>
          {[1, 2, 3, 4, 5].map((number) => <option key={number}>{number}</option>)}
        </select></label>
        <label>Community <select aria-label="Community" value={communityId} onChange={(event) => { invalidate(); setCommunity(event.target.value); }}>
          {COMMUNITY_RECORDS.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
        </select></label>
        <label>Test scenario <select aria-label="Test scenario" value={scenarios.includes(post) ? post : ""} onChange={(event) => {
          invalidate(); setPost(event.target.value);
        }}>
          <option value="">Custom discussion</option>
          {scenarios.map((scenario) => <option key={scenario}>{scenario}</option>)}
        </select></label>
      </div>
      <fieldset><legend>Characters (up to three)</legend>
        <div className="canon-checks">{CHARACTERS.map(({ id, title }) => <label className="canon-inline" key={id}>
          <input type="checkbox" checked={characters.includes(id)} disabled={characters.length >= 3 && !characters.includes(id)}
            onChange={(event) => { invalidate(); setCharacters(event.target.checked ? [...characters, id] : characters.filter((value) => value !== id)); }} /> {title}
        </label>)}</div>
      </fieldset>
      <details><summary>Simulated milestones</summary><div className="canon-checks">
        {MILESTONES.map((id) => <label className="canon-inline" key={id}><input type="checkbox" checked={milestones.includes(id)}
          onChange={(event) => { invalidate(); setMilestones(event.target.checked ? [...milestones, id] : milestones.filter((value) => value !== id)); }} /> {id.replaceAll("-", " ")}</label>)}
      </div></details>
      <label>Fictional test post <textarea rows="3" maxLength="520" value={post} onChange={(event) => { invalidate(); setPost(event.target.value); }} /></label>
      <p>{request.packets.length} eligible speakers · {contextBytes} context bytes · {engine.requestCount()} / {settings.limit} AI requests</p>
      <p>Provider: {settings.ready ? "Available" : "Uninitialized"} · Connection: {settings.status} · Model: {settings.model || "None selected"}</p>
      <button disabled={busy || !request.packets.length || !post.trim()} onClick={generate}>{busy ? "Generating…" : "Generate responses"}</button>
      {busy && <button onClick={invalidate}>Cancel request</button>}
    </section>
    <section className="canon-control-panel"><h2>Eligible context</h2>
      <details><summary>Inspect assembled request</summary><pre>{JSON.stringify(request.messages, null, 2)}</pre></details>
      <ul>{request.packets.map(({ character, core, canon }) => <li key={character.id}>
        {character.name} · {[...core, ...canon].map(({ title }) => title).join(", ") || "No matching canon"}
      </li>)}</ul>
    </section>
    {result && <section className="canon-control-panel" aria-live="polite">
      <h2>Generated replies</h2>
      <p>{result.provider === "puter" ? "Puter · validated" : "Offline templates"} · {result.latency} ms
        {result.model && " · " + result.model}</p>
      {result.usage && <p>Tokens · input {result.usage.inputTokens ?? "unreported"} · output {result.usage.outputTokens ?? "unreported"}</p>}
      {result.fallback && <p>Fallback · {normalizeProviderError({ code: result.fallback }).message}</p>}
      <ReplyList replies={result.replies} />
      {result.provider === "puter" && <><h3>Offline comparison</h3><ReplyList replies={offlineProvider.generate(request)} /></>}
    </section>}
    <SocialLab />
  </main>;
}
