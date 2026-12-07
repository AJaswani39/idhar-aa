import { useEffect, useRef, useState } from "react";
import { serviceRows } from "../engine/systemServices";
import CosmicMessage from "./CosmicMessage";
import "./SystemServices.css";

const tabs = ["System Information", "Boot Configuration", "Temporal Configuration", "Security", "Cosmic Network", "Exit"];
const recovery = [
  ["Repair Startup", "repair"], ["Restore Workstation Settings", "restore"],
  ["Reset Desktop Layout", "layout"], ["Advanced Diagnostics", "diagnostics"],
  ["Restart ConeOS", "restart"], ["Disconnect Cosmic Network", "recovery-disconnect"],
];
const post = [
  "Checking workstation memory........ OK", "Checking temporal integrity........ OK",
  "Checking operator identity......... OK", "Checking cosmic connection......... PRESENT",
];

export function SystemPanel({ system, onSystem, anomaly = false, chapter = 1, inline = false }) {
  const [tab, setTab] = useState(tabs[0]);
  const screen = useRef(null);
  useEffect(() => {
    if (!inline) screen.current?.focus({ preventScroll: true });
  }, [inline, system.panel]);
  const button = (label, command) => <button key={command} className="desktop-button" onClick={() => onSystem(command)}>{label}</button>;
  const setting = (id, value) => onSystem("firmware-setting", value, id);
  const { panel, firmware, feedback } = system;
  return <section ref={screen} tabIndex={-1} data-mode={panel} className={inline ? "system-panel system-panel--inline" : "system-panel"} aria-label={panel === "bios" ? "Cosmic BIOS" : "ConeOS power and recovery"}>
    {panel === "bios" && <>
      <h1>COSMIC BIOS v6.9.420</h1>
      {firmware.bootDetail === "verbose" && <pre>{post.join("\n")}</pre>}
      <p>COSMIC ROOT AUTHORITY: INSTANCE 0</p>
      <nav aria-label="Firmware sections">{tabs.map((name) =>
        <button className="desktop-button" key={name} aria-pressed={name === tab} onClick={() => setTab(name)}>{name}</button>
      )}</nav>
      <h2>{tab}</h2>
      {tab === tabs[0] && <p>Workstation identity verified. Temporal oscillator synchronized.</p>}
      {tab === tabs[1] && <label>Startup detail <select value={firmware.bootDetail} onChange={(e) => setting("bootDetail", e.target.value)}>
        <option value="verbose">Verbose</option><option value="compact">Compact</option>
      </select></label>}
      {tab === tabs[2] && <label>Clock format <select value={firmware.clockFormat} onChange={(e) => setting("clockFormat", e.target.value)}>
        <option value="24">24 hour</option><option value="12">12 hour</option>
      </select></label>}
      {tab === tabs[3] && <label><input type="checkbox" checked={firmware.auditChecks} onChange={(e) => setting("auditChecks", e.target.checked)} /> Log integrity checks</label>}
      {tab === tabs[4] && <><p>Connection present{anomaly ? " · established BEFORE INITIALIZATION" : ""}.</p>{button("Disable Cosmic Network", "disable-network")}</>}
      {tab === tabs[5] && button("Exit BIOS", "resume")}
    </>}
    {panel === "restart" && <><h1>Restart ConeOS</h1><p>Operator session retained.</p><nav>
      {button("Open Cosmic BIOS (F2 / F12)", "bios")}{button("Recovery Environment", "recovery")}{button("Continue startup", "resume")}
    </nav></>}
    {panel === "recovery" && <><h1>Cosmic Recovery Environment</h1><nav>{recovery.map(([label, command]) => button(label, command))}
      {button("Return to ConeOS", "resume")}</nav>
      {chapter >= 3 && system.recoveryEcho && <CosmicMessage communication={{ renderedRegister: "betu", content: "betu." }} />}
    </>}
    {panel === "shutdown" && <><h1>Workstation powered down</h1>
      {system.manifestation && <div className="shutdown-echo"><CosmicMessage communication={{ renderedRegister: "betu", content: "good night, betu." }} /></div>}
      {button("Power on", "resume")}</>}
    {feedback && <p role="status">{feedback}</p>}
  </section>;
}

export function ServiceTable({ session, system, live, onSystem, protectedOnly = false }) {
  const [sort, setSort] = useState({ key: "id", direction: 1 });
  const [selected, setSelected] = useState(null);
  const rows = serviceRows(session, system, live).filter((row) => !protectedOnly || !row.mutable);
  rows.sort((a, b) => sort.direction * a[sort.key].localeCompare(b[sort.key]));
  const item = rows.find(({ id }) => id === selected);
  const chapter = session.story.chapter;
  function heading(label, key) {
    return <th scope="col" aria-sort={sort.key === key ? (sort.direction === 1 ? "ascending" : "descending") : "none"}>
      <button className="desktop-button" onClick={() => setSort({ key, direction: sort.key === key ? -sort.direction : 1 })}>{label}</button>
    </th>;
  }
  return <div className="service-table">
    <table><thead><tr>{heading("Process", "id")}{heading("State", "status")}{heading("Service relationship", "description")}</tr></thead>
      <tbody>{rows.map(({ id, status, description }) => <tr key={id}>
        <th scope="row"><button className="file-item" aria-pressed={id === selected} onClick={() => setSelected(id)}>{id}</button></th>
        <td>{status}</td><td>{description}</td>
      </tr>)}</tbody>
    </table>
    {item && <section aria-label="Process properties">
      <h3>{item.id} properties</h3>
      {!item.mutable && <p>Termination authority: UNAVAILABLE</p>}
      {item.id === "mummyjaan.exe" && <>
        <p>CPU: N/A</p>
        {chapter >= 3 && <><p>Memory: UNQUANTIFIABLE</p><p>Parent process: NONE</p></>}
        {chapter >= 5 && <><p>Uptime: BEFORE INITIALIZATION</p><p>Owner: INDRĀṆĪ</p><p>Execution environment: NONLOCAL</p></>}
      </>}
      {item.mutable && <div>
        <button className="desktop-button" onClick={() => onSystem("service", "stop", item.id)}>Stop service</button>
        <button className="desktop-button" onClick={() => onSystem("service", "restart", item.id)}>Restart service</button>
      </div>}
    </section>}
    {system.feedback && <p role="status">{system.feedback}</p>}
  </div>;
}

export function SecurityCenter({ session, system, live, logs, onSystem }) {
  return <div className="cosmic-utility">
    <h2>Security overview</h2>
    {session.story.chapter >= 3 && <p>Root security authority: Instance 0</p>}
    <dl>{Object.entries({
      "Operator protection": "Active", "Network integrity": "Associated",
      "Harmonic authentication": "Registry available", "Temporal integrity": "CST synchronized",
      "Communication integrity": "Local endpoint verified", "Maternal oversight": session.story.chapter >= 3 ? "Present" : "Restricted",
    }).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <h2>Application permissions</h2>
    {Object.entries({ indexer: "Document indexing", cache: "Desktop layout cache" }).map(([id, label]) =>
      <label key={id}><input type="checkbox" checked={system.permissions[id]} onChange={(e) => onSystem("permission", e.target.checked, id)} /> {label}</label>
    )}
    <div><button className="desktop-button" onClick={() => onSystem("check")}>Check connection integrity</button>
      <button className="desktop-button" onClick={() => onSystem("blacklist")}>Blacklist mummyjaan.exe</button></div>
    <h2>Protected services</h2>
    <ServiceTable session={session} system={system} live={live} onSystem={onSystem} protectedOnly />
    <h2>Security event history</h2>
    <ul>{logs.filter(({ category }) => category === "SECURITY").slice(-8).reverse().map(({ id, time, text }) =>
      <li key={id}>{time} · {text}</li>
    )}</ul>
  </div>;
}
