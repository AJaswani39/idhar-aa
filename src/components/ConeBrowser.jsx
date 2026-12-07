import { useEffect, useState } from "react";
import { COSMIC_HARMONICS } from "../engine/cosmicHarmonicRegistry";
import { ECHO_PAGE, HOME, SITES, COMMUNITIES, browserSignal, currentPage, getEntry,
  resolveAddress, searchIntranet, siteEntries, sortThreads } from "../engine/intranet";
import { useClockText } from "./useClockText";
import { BEHAVIOR_MESSAGES } from "../engine/behaviorEngine";
import { presenceCommunication } from "../engine/presenceEngine";
import CosmicMessage from "./CosmicMessage";
import "./ConeBrowser.css";

function Link({ to, open, children }) {
  return <button type="button" className="intranet-link" onClick={() => open(to)}>{children}</button>;
}

function siteName(url, access) {
  if (url === ECHO_PAGE) return "betu?";
  return getEntry(url, access)?.title ?? SITES.find(([host]) => host === url)?.[1] ??
    (url.startsWith("keenchhit.cone/") && communityFor(url) ? "r/" + communityFor(url) : "Intranet page");
}

function communityFor(url) {
  const match = /^keenchhit\.cone\/r\/(\w+)$/.exec(url);
  return match && Object.keys(COMMUNITIES).find((name) => name.toLowerCase() === match[1]);
}

function visibleUrl(url, access) {
  return SITES.some(([host]) => host === url) || Boolean(getEntry(url, access) || communityFor(url));
}

function SearchForm({ query = "", label, onSearch }) {
  return <form className="intranet-search" onSubmit={(event) => {
    event.preventDefault();
    onSearch(String(new FormData(event.currentTarget).get("query")).trim());
  }}>
    <label>{label}<input name="query" type="search" defaultValue={query} maxLength={180} /></label>
    <button type="submit">Search</button>
  </form>;
}

function EntryList({ entries, open }) {
  return <ul className="intranet-entries">{entries.map((entry) => <li key={entry.url}>
    <Link to={entry.url} open={open}>{entry.title}</Link>
    <small>{entry.kind}{entry.author ? " · " + entry.author : ""}</small>
  </li>)}</ul>;
}

function SearchPage({ access, query, open, search, anomaly }) {
  const results = searchIntranet(query, access);
  return <>
    <p className="intranet-kicker">CONEOS INTRANET</p>
    <h2>ConeSearch</h2>
    <SearchForm label="Search ConeSearch" query={query} onSearch={search} />
    {anomaly === "suggestion" && <p className="intranet-suggestion" role="status">Suggested result · betu, phir se?</p>}
    {query ? <>
      <h3>Results for “{query}”</h3>
      {results.length ? <EntryList entries={results} open={open} /> : <p>No available results.</p>}
    </> : <div className="intranet-sites">
      {SITES.filter(([host]) => host !== HOME).map(([host, title, description]) => <div key={host}>
        <Link to={host} open={open}>{title}</Link><small>{description}</small>
      </div>)}
    </div>}
  </>;
}

function Comments({ entries }) {
  return <ol className="intranet-comments">{entries.map(([name, text, replies], index) => <li key={index}>
    <strong className={name === "Instance_0" ? "intranet-root-name" : undefined}>u/{name}</strong>
    {name === "Instance_0" ? <CosmicMessage communication={{ content: text, renderedRegister: "betu" }} /> : <p>{text}</p>}
    {replies && <Comments entries={replies} />}
  </li>)}</ol>;
}

function VoteControls({ item, state, send }) {
  const vote = state.votes[item.url] ?? 0;
  return <div className="intranet-votes" aria-label="Post votes">
    <button type="button" aria-label="Upvote" aria-pressed={vote === 1} onClick={() => send({ type: "vote", url: item.url, value: 1 })}>▲</button>
    <output aria-label="Post score">{item.score + vote}</output>
    <button type="button" aria-label="Downvote" aria-pressed={vote === -1} onClick={() => send({ type: "vote", url: item.url, value: -1 })}>▼</button>
    <button type="button" aria-pressed={state.saved.includes(item.url)}
      onClick={() => send({ type: "bookmark", url: item.url })}>{state.saved.includes(item.url) ? "Saved post" : "Save post"}</button>
  </div>;
}

function Keenchhit({ access, url, item, state, send, open, anomaly, genuineLock, observedAction, intervention }) {
  const [sort, setSort] = useState("Hot");
  const [filter, setFilter] = useState("");
  const [savedOnly, setSavedOnly] = useState(false);
  const community = communityFor(url);
  const thread = item?.kind === "Discussion" ? item : null;
  const query = filter.trim().toLowerCase();
  const posts = sortThreads(siteEntries("keenchhit.cone", access, "Discussion"), sort, state.votes)
    .filter((post) => (!community || post.community === community) && (!savedOnly || state.saved.includes(post.url)) &&
      (!query || [post.title, post.community, post.author, post.body].some((field) => field.toLowerCase().includes(query))));
  return <>
    <p className="intranet-kicker"><Link to="keenchhit.cone" open={open}>Keenchhit</Link></p>
    {thread ? <>
      <p><Link to={"keenchhit.cone/r/" + thread.community} open={open}>r/{thread.community}</Link> · u/{thread.author}</p>
      <h2>{thread.title}</h2>
      {(thread.notice || genuineLock || anomaly === "root") &&
        <p className="intranet-advisory" role="status">{genuineLock || anomaly === "root" ? "THREAD TEMPORARILY LOCKED BY ROOT AUTHORITY" : thread.notice}</p>}
      {intervention && <CosmicMessage communication={intervention} />}
      <p>{thread.body}</p>
      <VoteControls item={thread} state={state} send={send} />
      <h3>Comments</h3>
      {anomaly === "thread" && <div className="intranet-advisory">
        <p><time>PRESESSION · 03:69:420</time> · u/SecondHand</p>
        <p>This reply was here when I opened the parent thread. Can someone check the posting order?</p>
        <p>u/ClockWitness · I checked twice. The reply has the earlier timestamp.</p>
      </div>}
      <Comments entries={thread.comments} />
    </> : <>
      <h2>{community ? "r/" + community : "Keenchhit home feed"}</h2>
      {community && <p>{COMMUNITIES[community]}</p>}
      <details className="intranet-communities"><summary>Communities</summary><ul>
        {Object.entries(COMMUNITIES).map(([name, description]) => <li key={name}>
          <Link to={"keenchhit.cone/r/" + name} open={open}>r/{name}</Link> <small>{description}</small>
        </li>)}
      </ul></details>
      <div className="intranet-thread-tools">
        <label>Sort posts <select value={sort} onChange={(event) => setSort(event.target.value)}>
          {["Hot", "New", "Top"].map((name) => <option key={name}>{name}</option>)}
        </select></label>
        <label>Search posts <input type="search" value={filter} onChange={(event) => setFilter(event.target.value)} maxLength={120} /></label>
        <label><input type="checkbox" checked={savedOnly} onChange={(event) => setSavedOnly(event.target.checked)} /> Saved posts</label>
      </div>
      {anomaly === "impossible" && !savedOnly && !query && <article className="intranet-post intranet-advisory">
        <small>PRESESSION · ARCHIVED · u/DeskWitness</small>
        <h3>The operator is doing it again</h3>
        <p>{observedAction ?? "The operator just opened the Keenchhit feed."} This copy was archived before their session started.</p>
      </article>}
      {!posts.length && <p>No matching discussions.</p>}
      {posts.map((post) => <article className="intranet-post" key={post.url}>
        <small>r/{post.community} · u/{post.author}{post.notice ? " · " + (post.notice.startsWith("ARCHIVED") ? "Archived" : "Locked") : ""}</small>
        <h3><Link to={post.url} open={open}>{post.title}</Link></h3>
        <p>{post.body}</p><VoteControls item={post} state={state} send={send} />
      </article>)}
    </>}
  </>;
}

function TemporalPage({ view }) {
  const time = useClockText(view.clock, view.system.firmware.clockFormat);
  return <>
    <h2>Cosmic Standard Time Authority</h2>
    <p className="intranet-clock">CST {time}</p>
    <p>Temporal integrity · {view.temporalIntegrity}</p>
    {view.live.temporalMode !== "ordinary" && <aside className="intranet-advisory">
      <strong>TEMPORAL SYNCHRONIZATION NOTICE</strong>
      <p>{view.live.temporalMode === "reversed" ? "Temporal readings are arriving in reverse order." :
        view.live.temporalMode === "accelerated" ? "The current minute has temporarily exceeded its authorized duration." :
          "The workstation has received a temporary synchronization value."}</p>
      <p>Operators are advised to continue ordinary activity.</p>
    </aside>}
    <h3>Recent temporal records</h3>
    <ul className="intranet-records">{view.events.filter(({ category }) => category === "TEMPORAL").slice(-5).reverse().map(({ id, time, text }) =>
      <li key={id}>{time} · {text}</li>)}</ul>
  </>;
}

function StatusPage({ view }) {
  const services = ["harmonicd.exe", "cosmictime.sys", "presence.sys", "coneos_kernel.sys", "betu_guard.sys", "tritonefinity.exe"];
  return <>
    <h2>Workstation status</h2>
    <dl className="intranet-status">
      <div><dt>Cosmic Network</dt><dd>{view.networkIntegrity}</dd></div>
      <div><dt>ConeBrowser</dt><dd>{view.power === "ONLINE" ? "LOCAL SESSION ACTIVE" : view.power}</dd></div>
      <div><dt>ConeTunes</dt><dd>{view.live.musicPlaying ? "PLAYING" : "STANDBY"}</dd></div>
      {view.rows.filter(({ id }) => services.includes(id)).map(({ id, description, status }) =>
        <div key={id}><dt>{description}<small>{id}</small></dt><dd>{status}</dd></div>)}
    </dl>
    {view.pursuitAdvisory && <p className="intranet-advisory" role="status">{view.pursuitAdvisory}</p>}
    <h3>Recent system notices</h3>
    <ul className="intranet-records">{view.events.filter(({ category }) => ["SECURITY", "MANIFESTATION", "NETWORK", "HARMONIC"].includes(category))
      .slice(-5).reverse().map(({ id, time, text }) => <li key={id}>{time} · {text}</li>)}</ul>
  </>;
}

function HarmonicEntry({ item, playSample, stopSample, sampleAllowed }) {
  const cue = COSMIC_HARMONICS[item.id];
  return <>
    <h2>{item.title}</h2>
    <p>{cue.meaning}</p>
    <dl className="intranet-status">
      <div><dt>Note spellings</dt><dd>{cue.voicings.map((group) => group.join(" ")).join(" / ")}</dd></div>
      <div><dt>Classification</dt><dd>{cue.designation} · {cue.playback}</dd></div>
    </dl>
    {item.sample && <div className="intranet-thread-tools">
      <button type="button" disabled={!sampleAllowed} onClick={() => playSample?.(item.id)}>Play reference sample</button>
      <button type="button" onClick={stopSample}>Stop sample</button>
    </div>}
  </>;
}

function BrowserPage({ state, send, page, access, view, open, search, encounter, communicationId, playSample, stopSample, sampleAllowed }) {
  const { url, query } = page;
  const frame = encounter?.frames[encounter.frame];
  const anomaly = frame?.intranet;
  const host = url.split("/")[0];
  const item = getEntry(url, access);
  const site = SITES.find(([name]) => name === host);
  if (url === ECHO_PAGE) return frame?.intranet === "unopened" ? <div className="intranet-echo">
    <CosmicMessage communication={{ content: "betu?", renderedRegister: "betu" }} />
  </div> : <p>This local session has closed.</p>;
  if (anomaly === "missing" && url === "research.cone/clock-study") return <>
    <h2>THIS PAGE WAS NEVER CREATED.</h2><p><Link to="research.cone" open={open}>Research portal</Link></p>
  </>;
  if (url === HOME) return <SearchPage access={access} query={query} open={open} search={search} anomaly={anomaly} />;
  if (url === "keenchhit.cone" || communityFor(url) || item?.kind === "Discussion") {
    const relevant = (["termination", "anticipate-termination"].includes(communicationId) && url.endsWith("/terminate")) ||
      (["disconnection", "anticipate-disconnect"].includes(communicationId) && url.endsWith("/bios"));
    const intervention = relevant ? BEHAVIOR_MESSAGES[communicationId] : anomaly === "root" ? presenceCommunication(encounter) : null;
    return <Keenchhit access={access} url={url} item={item} state={state} send={send} open={open}
      anomaly={anomaly} genuineLock={relevant} intervention={intervention} observedAction={frame?.observedAction} />;
  }
  if (url === "status.cone") return <StatusPage view={view} />;
  if (url === "instance0.cone") return <div className="intranet-root">
    <h2>COSMIC ROOT AUTHORITY</h2>
    {access.chapter >= 5 ? <><p>OPERATOR RECOGNIZED</p><p>CONNECTION ALREADY ESTABLISHED</p><p>No authentication required.</p></>
      : <p>ACCESS: RESTRICTED</p>}
    <p>AUTHORITY: INDRĀṆĪ</p>
    {anomaly === "recognized" && <CosmicMessage communication={presenceCommunication(encounter)} />}
  </div>;
  if (item?.kind === "Harmonic") return <><Link to={host} open={open}>Harmonic Reference</Link>
    <HarmonicEntry item={item} playSample={playSample} stopSample={stopSample} sampleAllowed={sampleAllowed} />
  </>;
  if (item) return <>
    <p className="intranet-kicker"><Link to={host} open={open}>{site?.[1]}</Link></p>
    <h2>{item.title}</h2>
    <small>{item.author}{url.endsWith("/observations") ? " · " + (anomaly === "offline" ? "TYPING" : "OFFLINE") : ""}</small>
    <p className="intranet-article">{item.body}</p>
  </>;
  if (site && host === url) return <>
    {host === "temporal.cone" ? <TemporalPage view={view} /> : <>
      <h2>{site[1]}</h2><p>{site[2]}</p>
    </>}
    {host === "research.cone" && access.chapter >= 2 &&
      <p>Archived researcher · <strong>{anomaly === "offline" ? "TYPING" : "OFFLINE"}</strong></p>}
    {host === "hrnk.cone" && <p className="intranet-advisory">Public notice · Preserve conflicting records for review by the investigation desk.</p>}
    <EntryList entries={siteEntries(host, access)} open={open} />
  </>;
  return <>
    <h2>Local connection unavailable</h2>
    <p>This address has no accessible record in the current ConeOS session.</p>
    <Link to={HOME} open={open}>Return to ConeSearch</Link>
  </>;
}

export default function ConeBrowser({ state, send, access, view, encounter, communicationId, onBrowse,
  playSample, stopSample, sampleAllowed = false }) {
  const page = currentPage(state);
  const tab = state.tabs.find(({ id }) => id === state.active);
  const [loaded, setLoaded] = useState(-1);
  const [drawer, setDrawer] = useState(null);
  useEffect(() => {
    const timer = setTimeout(() => setLoaded(state.revision), 180);
    return () => clearTimeout(timer);
  }, [state.revision]);
  const serial = encounter?.id === "intranet-unopened" ? encounter.serial : null;
  useEffect(() => {
    send(serial === null ? { type: "echo-end" } : { type: "echo", serial });
  }, [send, serial]);

  function navigate(url, query) {
    const resolved = resolveAddress(url);
    stopSample?.();
    send({ type: "navigate", url: resolved, query });
    onBrowse?.(browserSignal(resolved, query));
    setDrawer(null);
  }

  function control(action) {
    stopSample?.();
    send(action);
    setDrawer(null);
  }

  return <div className="cone-browser">
    <nav className="cone-browser-tabs" aria-label="Browser tabs">
      {state.tabs.map(({ id, stack, cursor }) => {
        const title = siteName(stack[cursor].url, access);
        return <div key={id} className="cone-browser-tab">
          <button type="button" aria-current={id === state.active ? "page" : undefined} onClick={() => control({ type: "select", id })}>{title}</button>
          <button type="button" aria-label={"Close tab " + title} onClick={() => control({ type: "close", id })}>×</button>
        </div>;
      })}
      <button type="button" aria-label="New tab" disabled={state.tabs.length >= 12} onClick={() => control({ type: "new" })}>+</button>
    </nav>
    <div className="cone-browser-tools">
      <button type="button" aria-label="Back" disabled={tab.cursor === 0} onClick={() => control({ type: "step", direction: -1 })}>←</button>
      <button type="button" aria-label="Forward" disabled={tab.cursor === tab.stack.length - 1} onClick={() => control({ type: "step", direction: 1 })}>→</button>
      <button type="button" aria-label="Refresh" onClick={() => control({ type: "refresh" })}>↻</button>
      <button type="button" onClick={() => navigate(HOME)}>Home</button>
      <form key={state.revision} onSubmit={(event) => {
        event.preventDefault();
        navigate(String(new FormData(event.currentTarget).get("address")));
      }}>
        <input name="address" aria-label="Address" defaultValue={page.url} maxLength={180} />
        <button type="submit">Go</button>
      </form>
      <button type="button" disabled={!visibleUrl(page.url, access)} aria-pressed={state.saved.includes(page.url)}
        aria-label="Bookmark page" onClick={() => send({ type: "bookmark", url: page.url })}>{state.saved.includes(page.url) ? "★" : "☆"}</button>
      <button type="button" aria-pressed={drawer === "history"} onClick={() => setDrawer(drawer === "history" ? null : "history")}>History</button>
      <button type="button" aria-pressed={drawer === "bookmarks"} onClick={() => setDrawer(drawer === "bookmarks" ? null : "bookmarks")}>Bookmarks</button>
    </div>
    <div className="cone-browser-page" aria-busy={loaded !== state.revision}>
      {drawer ? <>
        <h2>{drawer === "history" ? "ConeBrowser history" : "ConeBrowser bookmarks"}</h2>
        <ul className="intranet-entries">{(drawer === "history" ? [...state.history].reverse() : state.saved.map((url) => ({ url })))
          .filter(({ url }) => visibleUrl(url, access)).map(({ url, query }, index) => <li key={index}>
            <button type="button" className="intranet-link" onClick={() => navigate(url, query)}>{siteName(url, access)}{query ? " · " + query : ""}</button>
          </li>)}</ul>
      </> : loaded !== state.revision ? <p role="status">Resolving local address…</p> :
        <BrowserPage key={page.url + "\n" + page.query} page={page} state={state} send={send} access={access}
          view={view} open={navigate} search={(query) => navigate(HOME, query)} encounter={encounter} communicationId={communicationId}
          playSample={playSample} stopSample={stopSample} sampleAllowed={sampleAllowed} />}
    </div>
  </div>;
}
