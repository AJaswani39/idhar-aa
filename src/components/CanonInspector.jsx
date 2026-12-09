import { useEffect, useMemo, useState } from "react";
import { buildNPCContext, estimateContextSize } from "../coneverse/context";
import { getCharacterKnowledge, getEligibleKnowledge, KIND_ORDER } from "../coneverse/knowledge";
import { REGISTRY } from "../coneverse/registry";
import { AUTHORITY_LABELS, CHANNELS, MILESTONES, SOURCES, STATUS } from "../coneverse/schema";
import { validateRegistry } from "../coneverse/validate";
import "./CanonInspector.css";

const issues = validateRegistry();
const kinds = Object.fromEntries(KIND_ORDER.map((kind) => [kind, kind[0].toUpperCase() + kind.slice(1)]));
const characters = REGISTRY.filter(({ kind }) => kind === "character");
const communities = REGISTRY.filter(({ kind }) => kind === "community");
const displayMilestone = (milestone) => milestone.replaceAll("-", " ");
const review = REGISTRY.filter(({ status }) => status === STATUS.UNKNOWN || status === STATUS.PROVISIONAL);

function RecordDetail({ item, eligible }) {
  if (!item) return <p>Select a registry record to inspect.</p>;
  const { permissions } = item;
  return <article className="canon-record">
    <p className="canon-meta">{kinds[item.kind]} · L{item.authority} {AUTHORITY_LABELS[item.authority]} · {item.status}</p>
    <h2>{item.title}</h2>
    <p>{item.summary}</p>
    <dl><dt>Record ID</dt><dd><code>{item.id}</code></dd>
      <dt>Disclosure</dt><dd>{permissions.visibility} · Chapter {permissions.minChapter}+
        {permissions.milestones.length ? " · " + permissions.milestones.map(displayMilestone).join(", ") : ""}</dd>
      <dt>Eligible in preview</dt><dd>{eligible ? "Yes" : "Unavailable for this chapter, character or surface"}</dd>
      <dt>Authorized characters</dt><dd>{permissions.characters.join(", ") || "Public scope"}</dd>
      <dt>Channels</dt><dd>{CHANNELS.filter((channel) => permissions.channels[channel]).join(", ") || "None"}</dd>
    </dl>
    <h3>Provenance</h3>
    <ul>{item.provenance.map(({ id, reference }) => <li key={id + reference}>
      {SOURCES[id].label} · {reference}{SOURCES[id].path && <small>{SOURCES[id].path}</small>}
    </li>)}</ul>
    {(item.profile || item.community || item.reference) && <>
      <h3>{item.profile ? "Character profile" : item.community ? "Community profile" : "Runtime reference"}</h3>
      <pre>{JSON.stringify(item.profile ?? item.community ?? item.reference, null, 2)}</pre>
    </>}
  </article>;
}

export default function CanonInspector() {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("");
  const [authority, setAuthority] = useState("");
  const [status, setStatus] = useState("");
  const [selected, setSelected] = useState("cosmic-name");
  const [chapter, setChapter] = useState(1);
  const [actor, setActor] = useState("daapu");
  const [community, setCommunity] = useState("askdaapu");
  const [surface, setSurface] = useState("dialogue");
  const [milestones, setMilestones] = useState([]);
  const [eligibleOnly, setEligibleOnly] = useState(false);
  const [topic, setTopic] = useState("workstation investigation");
  const [quotation, setQuotation] = useState("");
  const [sessionEvidence, setSessionEvidence] = useState(false);

  const context = useMemo(() => ({
    chapter, milestones, verifiedEvents: sessionEvidence ? ["TEMPORAL_ANOMALY", "SECURITY_EVENT"] : [],
  }), [chapter, milestones, sessionEvidence]);
  const access = useMemo(() => ({ characterId: actor, communityId: community, surface }), [actor, community, surface]);
  const eligible = useMemo(() => new Set(getEligibleKnowledge(context, access).map(({ id }) => id)), [context, access]);
  const characterKnowledge = useMemo(() => getCharacterKnowledge(actor, context, access), [actor, context, access]);
  const packet = useMemo(() => buildNPCContext({ ...access, topic, sessionContext: context,
    discussion: quotation ? { text: quotation } : undefined,
  }), [access, context, quotation, topic]);
  const size = estimateContextSize(packet);
  const fold = (value) => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const normalized = fold(query.trim());
  const results = REGISTRY.filter((item) => (!kind || kind === item.kind) &&
    (authority === "" || Number(authority) === item.authority) && (!status || status === item.status) &&
    (!eligibleOnly || eligible.has(item.id)) && (!normalized || fold([item.title, item.summary, item.id,
      ...item.tags, ...(item.profile?.aliases ?? [])].join(" ")).includes(normalized)));
  const inspected = results.find(({ id }) => id === selected) ?? results[0];

  useEffect(() => {
    window.render_game_to_text = () => JSON.stringify({ view: "canon-inspector", chapter, actor, surface,
      matches: results.length, eligible: eligible.size, validationIssues: issues.length, record: inspected?.id });
    return () => { delete window.render_game_to_text; };
  }, [actor, chapter, eligible, inspected, results.length, surface]);

  return <main className="canon-inspector">
    <header>
      <div><p className="canon-meta">CONEOS DEVELOPMENT</p><h1>Canon Inspector</h1></div>
      <nav aria-label="Development navigation"><a href="/">Game title</a><a href="/horror-soundboard">Horror soundboard</a><a href="/npc-lab">NPC Laboratory</a></nav>
    </header>
    <section className="canon-control-panel" aria-labelledby="canon-filters">
      <h2 id="canon-filters">Registry filters</h2>
      <div className="canon-fields">
        <label>Search lore <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
        <label>Category <select aria-label="Category" value={kind} onChange={(event) => setKind(event.target.value)}>
          <option value="">All categories</option>{Object.entries(kinds).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select></label>
        <label>Authority <select aria-label="Authority" value={authority} onChange={(event) => setAuthority(event.target.value)}>
          <option value="">All levels</option>{AUTHORITY_LABELS.map((label, index) => <option key={label} value={index}>L{index} · {label}</option>)}
        </select></label>
        <label>Status <select aria-label="Status" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">All statuses</option>{Object.values(STATUS).map((value) => <option key={value}>{value}</option>)}
        </select></label>
      </div>
    </section>
    <section className="canon-control-panel" aria-labelledby="canon-access">
      <h2 id="canon-access">Knowledge preview</h2>
      <div className="canon-fields">
        <label>Chapter <select aria-label="Chapter" value={chapter} onChange={(event) => setChapter(Number(event.target.value))}>
          {[1, 2, 3, 4, 5].map((value) => <option key={value}>{value}</option>)}
        </select></label>
        <label>Character <select aria-label="Character" value={actor} onChange={(event) => setActor(event.target.value)}>
          {characters.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
        </select></label>
        <label>Surface <select aria-label="Surface" value={surface} onChange={(event) => setSurface(event.target.value)}>
          {CHANNELS.map((value) => <option key={value}>{value}</option>)}
        </select></label>
        {surface === "keenchhit" && <label>Community <select aria-label="Community" value={community} onChange={(event) => setCommunity(event.target.value)}>
          {communities.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
        </select></label>}
        <label className="canon-inline"><input type="checkbox" checked={eligibleOnly} onChange={(event) => setEligibleOnly(event.target.checked)} /> Eligible records only</label>
      </div>
      <details><summary>Narrative milestones</summary>
        <div className="canon-checks">{MILESTONES.map((milestone) => <label className="canon-inline" key={milestone}>
          <input type="checkbox" checked={milestones.includes(milestone)} onChange={(event) => {
            setMilestones((current) => event.target.checked ? [...current, milestone] : current.filter((id) => id !== milestone));
          }} /> {displayMilestone(milestone)}
        </label>)}</div>
      </details>
      <p className="canon-meta">{eligible.size} eligible records · {characterKnowledge.length} in character scope</p>
    </section>
    <section className="canon-browser" aria-label="Registry records">
      <div className="canon-results">
        <h2>Records <span>{results.length}</span></h2>
        {!results.length && <p>No records match these filters.</p>}
        {results.map(({ id, title, authority }) => <button key={id} aria-pressed={id === inspected?.id}
          onClick={() => setSelected(id)}><span>{title}</span><small>L{authority}</small></button>)}
      </div>
      <RecordDetail item={inspected} eligible={eligible.has(inspected?.id)} />
    </section>
    <section className="canon-control-panel" aria-labelledby="canon-packet">
      <h2 id="canon-packet">NPC context packet</h2>
      <div className="canon-fields">
        <label>Topic <input value={topic} maxLength={180} onChange={(event) => setTopic(event.target.value)} /></label>
        <label className="canon-inline"><input type="checkbox" checked={sessionEvidence} onChange={(event) => setSessionEvidence(event.target.checked)} /> Include sample session evidence</label>
      </div>
      <label>Fictional discussion quotation <textarea value={quotation} maxLength={520} rows={3}
        onChange={(event) => setQuotation(event.target.value)} /></label>
      {packet ? <>
        <p className="canon-meta">{size.bytes.toLocaleString()} bytes · about {size.approximateTokens.toLocaleString()} tokens</p>
        <pre>{JSON.stringify(packet, null, 2)}</pre>
      </> : <p>This character is unavailable in the selected preview scope.</p>}
    </section>
    <section className="canon-control-panel" aria-labelledby="canon-validation">
      <h2 id="canon-validation">Validation and creator review</h2>
      <p>{issues.length ? issues.length + " validation findings" : "No structural validation issues."}</p>
      {issues.length > 0 && <ul>{issues.map(({ id, code, message }, index) =>
        <li key={index}>{id} · {code} · {message}</li>)}</ul>}
      <details><summary>Provisional and unknown records ({review.length})</summary><ul>{review.map(({ id, title, summary }) =>
        <li key={id}><strong>{title}</strong> · {summary}</li>)}</ul></details>
    </section>
  </main>;
}
