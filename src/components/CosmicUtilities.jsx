import { useEffect, useRef, useState } from "react";
import { CONTAMINATION_LEVELS, cosmicTimeText } from "../engine/cosmicTime";
import CosmicMessage from "./CosmicMessage";
import "./CosmicUtilities.css";

function useClockText(clock) {
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    if (clock.mode === "frozen" || clock.display !== null) return;
    const timer = setInterval(() => setNow(performance.now()), 250);
    return () => clearInterval(timer);
  }, [clock.display, clock.mode]);
  return cosmicTimeText(clock, Math.max(now, clock.anchor ?? 0));
}

function formatClock(time, format) {
  return format === "12" ? time.replace(/^([01]\d|2[0-3]):([0-5]\d:[0-5]\d)$/, (_, hours, rest) =>
    `${Number(hours) % 12 || 12}:${rest} ${Number(hours) < 12 ? "AM" : "PM"}`) : time;
}

export function CosmicClock({ clock, onOpen, format }) {
  const text = formatClock(useClockText(clock), format);
  return <button className="desktop-button cosmic-clock" onClick={onOpen} aria-label="Cosmic Standard Time">
    <span>CST</span> <span className={clock.display === "abhi, betu." ? "cosmic-font cosmic-font--betu" : undefined}>{text}</span>
  </button>;
}

const STARS = Array.from({ length: 60 }, (_, i) => ({
  left: `${(i * 47.37 + 9) % 100}%`,
  top: `${(i * 31.71 + 4) % 100}%`,
  opacity: 0.2 + (i % 5) * 0.13,
}));

export function CosmicStarfield({ pattern = "stars", subdued = false, communication }) {
  return (
    <div className="cosmic-stars" data-pattern={pattern} data-subdued={subdued}>
      <div aria-hidden="true" className="cosmic-star-points">
        {STARS.map((style, i) => <i key={i} style={style} />)}
        {pattern === "eyes" && <b className="cosmic-star-eyes" />}
        {pattern === "silhouette" && <b className="cosmic-star-silhouette" />}
      </div>
      {communication && <div className="cosmic-star-message" role="status"><CosmicMessage communication={communication} /></div>}
    </div>
  );
}

export function StandbyScreen({ pattern, communication, subdued, wake }) {
  const button = useRef(null);
  useEffect(() => { button.current?.focus({ preventScroll: true }); }, []);
  return (
    <section className="cosmic-standby" aria-label="ConeOS standby"
      onPointerMove={wake} onPointerDown={wake} onWheel={wake} onKeyDown={wake}>
      <CosmicStarfield pattern={pattern} subdued={subdued} communication={communication} />
      <button ref={button} className="desktop-button" onClick={wake}>Wake workstation</button>
    </section>
  );
}

function TemporalDiagnostics({ state, onScan, blocked, clockFormat }) {
  const text = formatClock(useClockText(state.clock), clockFormat);
  const [scanned, setScanned] = useState(false);
  const discovered = state.logs.some(({ id, text }) => id.startsWith("encounter-") && text.includes("predates workstation"));
  return (
    <div className="cosmic-utility">
      <p className="system-label">COSMIC STANDARD TIME</p>
      <p className="cosmic-time-display">{text}</p>
      <dl><dt>Clock mode</dt><dd>{state.clock.mode}</dd><dt>Clock source</dt><dd>Fictional workstation oscillator</dd></dl>
      <button className="desktop-button" disabled={blocked} onClick={() => { setScanned(true); onScan(); }}>Run temporal scan</button>
      {(scanned || discovered) && <p role="status">{discovered ? "Association established BEFORE INITIALIZATION." : "Scan complete. No earlier association record is available."}</p>}
    </div>
  );
}

const DELETED = [
  ["DRAFT_RECOVERY.tmp", "Interrupted recovery draft. Content unavailable."],
  ["CLOCK_SYNC.bak", "Previous synchronization table. Original source unresolved."],
  ["OPERATOR_NOTE.old", "Deletion restorable in this view. Text missing from the simulated record."],
  ["RETURN_ECHO.tmp", "Deletion timestamp reported as BEFORE INITIALIZATION."],
];

function RecycleBin({ echo }) {
  const [selected, setSelected] = useState(null);
  const items = echo ? DELETED : DELETED.slice(0, 3);
  const item = items.find(([name]) => name === selected);
  return (
    <div className="cosmic-utility">
      <p className="system-label">SIMULATED DELETION RECORDS</p>
      {items.map(([name]) => <button key={name} className="file-item" aria-pressed={name === selected}
        onClick={() => setSelected(name)}>{name}</button>)}
      {item && <p className="document-content">{item[1]}</p>}
    </div>
  );
}

const MONTHS = ["Initialization", "Observation", "Synchronization"];
function CosmicCalendar({ level, echo }) {
  const [month, setMonth] = useState(0);
  const [day, setDay] = useState(null);
  const appointment = (echo || level >= 2) && month === 1 ? 17 : null;
  return (
    <div className="cosmic-utility">
      <h2>{MONTHS[month]}</h2>
      <div><button className="desktop-button" disabled={month === 0} onClick={() => { setMonth(month - 1); setDay(null); }}>Previous cycle</button>
        <button className="desktop-button" disabled={month === MONTHS.length - 1} onClick={() => { setMonth(month + 1); setDay(null); }}>Next cycle</button></div>
      <div className="cosmic-calendar" role="group" aria-label="Fictional calendar days">
        {Array.from({ length: 28 }, (_, index) => index + 1).map((date) =>
          <button key={date} className="desktop-button" aria-pressed={day === date}
            onClick={() => setDay(date)}>{date}{date === appointment ? " ·" : ""}</button>)}
      </div>
      {day && <p role="status">{day === appointment ? "Appointment: Already here. Organizer unresolved." : "No entries for this day."}</p>}
    </div>
  );
}

export function EventViewer({ logs }) {
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const categories = ["ALL", "SYSTEM", "SECURITY", "TEMPORAL", "HARMONIC", "NETWORK", "MANIFESTATION", "RECOVERY", "CLASSIFIED"];
  const query = search.trim().toLowerCase();
  const entries = [...logs].reverse().filter(({ category = "SYSTEM", text, time, service }) =>
    (filter === "ALL" || filter === category) && [text, time, category, service].join(" ").toLowerCase().includes(query));
  return <div className="cosmic-utility">
    <label>Event category <select value={filter} onChange={(event) => setFilter(event.target.value)}>
      {categories.map((category) => <option key={category}>{category}</option>)}
    </select></label>
    <label>Search events <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
    {!entries.length && <p>No matching events.</p>}
    <ol className="cosmic-logs">{entries.map(({ id, time, text, category = "SYSTEM", source = "HISTORICAL", service }) =>
      <li key={id}><details><summary><small>{time}</small> · <span>{text}</span></summary><p>{category} · {source}</p>{service && <p>Source service · {service}</p>}</details></li>)}</ol>
  </div>;
}

export function CosmicUtility({ app, state, level, echo, settings, blocked, onAction, onPower, onSystem, powerBlocked, clockFormat, systemView }) {
  const profile = CONTAMINATION_LEVELS[level];
  switch (app) {
    case "time": return <TemporalDiagnostics state={state} onScan={() => onAction("temporal-scan")} blocked={blocked} clockFormat={clockFormat} />;
    case "system": return (
      <div className="cosmic-utility">
        <dl><dt>Workstation</dt><dd>{level >= 2 ? "ConeOS · operator-associated" : "ConeOS · research build"}</dd>
          <dt>System condition</dt><dd>{echo ? "Awaiting operator confirmation" : profile.label}</dd>
          <dt>Permissions</dt><dd>{profile.permission}</dd><dt>Clock</dt><dd>Cosmic Standard Time</dd></dl>
      </div>
    );
    case "events": return <EventViewer logs={systemView.events} />;
    case "calendar": return <CosmicCalendar level={level} echo={echo} />;
    case "deleted": return <RecycleBin echo={echo} />;
    case "screensaver": return <div className="cosmic-utility">
      <CosmicStarfield subdued={settings.disableJumpscares} />
      <button className="desktop-button" disabled={blocked} onClick={() => onAction("standby")}>Enter standby</button>
    </div>;
    case "recovery": return <button className="desktop-button" disabled={powerBlocked} onClick={() => onSystem("recovery")}>Enter Recovery Environment</button>;
    case "power": return <div className="cosmic-utility">
      <p className="system-label">WORKSTATION DISPLAY POLICY</p>
      <p>Power state · {systemView.power}</p>
      <label><input type="checkbox" checked={state.standby} onChange={(event) => onPower(event.target.checked)} /> Allow idle standby</label>
      <p>Standby pauses the display. Activity returns to the open application.</p>
      <button className="desktop-button" disabled={blocked} onClick={() => onAction("standby")}>Sleep / Enter standby</button>
      <button className="desktop-button" disabled={powerBlocked} onClick={() => onSystem("restart")}>Restart ConeOS</button>
      <button className="desktop-button" disabled={powerBlocked} onClick={() => onSystem("shutdown")}>Shut Down ConeOS</button>
      <button className="desktop-button" disabled={powerBlocked} onClick={() => onSystem("recovery")}>Recovery Environment</button>
    </div>;
    default: return null;
  }
}
