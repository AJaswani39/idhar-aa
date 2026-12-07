import { useEffect, useEffectEvent, useRef, useState } from "react";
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

const shutdownChecks = [
  "Stopping harmonicd.exe.......... OK",
  "Stopping presence.sys........... OK",
  "Stopping cosmictime.sys......... OK",
  "Stopping ConeOS services........ OK",
];

export function SystemPanel({ view, onSystem, anomaly = false, inline = false }) {
  const { system, chapter, temporalIntegrity } = view;
  const { panel, powerStep, manifestation } = system;
  const stepPower = useEffectEvent(() => onSystem("power-step", powerStep));
  useEffect(() => {
    if (panel !== "shutdown" || powerStep >= (manifestation ? 2 : 1)) return;
    const timer = setTimeout(stepPower, powerStep === 0 ? 1200 : 2600);
    return () => clearTimeout(timer);
  }, [manifestation, panel, powerStep]);
  const [tab, setTab] = useState(tabs[0]);
  const screen = useRef(null);
  useEffect(() => {
    if (!inline) screen.current?.focus({ preventScroll: true });
  }, [inline, system.panel]);
  const button = (label, command) => <button key={command} className="desktop-button" onClick={() => onSystem(command)}>{label}</button>;
  const setting = (id, value) => onSystem("firmware-setting", value, id);
  const { firmware, feedback } = system;
  return <section ref={screen} tabIndex={-1} data-mode={panel} className={inline ? "system-panel system-panel--inline" : "system-panel"} aria-label={panel === "bios" ? "Cosmic BIOS" : "ConeOS power and recovery"}
    onKeyDown={(event) => { if (event.key === "Escape") onSystem("resume"); }}>
    {panel === "bios" && <>
      <h1>COSMIC BIOS v6.9.420</h1>
      {firmware.bootDetail === "verbose" && <pre>{post.join("\n")}</pre>}
      <p>COSMIC ROOT AUTHORITY: INSTANCE 0</p>
      <nav aria-label="Firmware sections">{tabs.map((name) =>
        <button className="desktop-button" key={name} aria-pressed={name === tab} onClick={() => setTab(name)}>{name}</button>
      )}</nav>
      <h2>{tab}</h2>
      {tab === tabs[0] && <p>Workstation identity verified.{chapter >= 5 && " Operator association predates the local workstation record."}</p>}
      {tab === tabs[1] && <label>Startup detail <select value={firmware.bootDetail} onChange={(e) => setting("bootDetail", e.target.value)}>
        <option value="verbose">Verbose</option><option value="compact">Compact</option>
      </select></label>}
      {tab === tabs[2] && <><p>Temporal integrity · {temporalIntegrity}</p>
        {view.clockEvidence && <p>Last recorded anomaly · {view.clockEvidence.time} · {view.clockEvidence.text}</p>}
        <label>Clock format <select value={firmware.clockFormat} onChange={(e) => setting("clockFormat", e.target.value)}>
        <option value="24">24 hour</option><option value="12">12 hour</option>
      </select></label></>}
      {tab === tabs[3] && <label><input type="checkbox" checked={firmware.auditChecks} onChange={(e) => setting("auditChecks", e.target.checked)} /> Log integrity checks</label>}
      {tab === tabs[4] && <><p>Connection present{anomaly ? " · established BEFORE INITIALIZATION" : ""}.</p>{button("Disable Cosmic Network", "disable-network")}</>}
      {tab === tabs[5] && button("Exit BIOS", "resume")}
    </>}
    {panel === "restart" && <><h1>Restart ConeOS</h1><p>Operator session retained.</p>
      {firmware.bootDetail === "verbose" && <pre>{post.join("\n")}</pre>}
      {system.restartEcho && <p>Cosmic connection already established.</p>}<nav>
      {button("Open Cosmic BIOS (F2 / F12)", "bios")}{button("Recovery Environment", "recovery")}{button("Continue startup", "resume")}
    </nav></>}
    {panel === "recovery" && <><h1>Cosmic Recovery Environment</h1><nav>{recovery.map(([label, command]) => button(label, command))}
      {button("Return to ConeOS", "resume")}</nav>
      {chapter >= 3 && system.recoveryEcho && <CosmicMessage communication={{ renderedRegister: "betu", content: "betu." }} />}
    </>}
    {panel === "shutdown" && <>
      {powerStep === 0 ? <><h1>ConeOS shutdown</h1><pre>{shutdownChecks.join("\n")}</pre></>
        : <h1>WORKSTATION OFFLINE</h1>}
      {manifestation && powerStep > 0 && <div className="shutdown-echo" aria-live="polite">
        <CosmicMessage communication={{ renderedRegister: "betu", content: "computer band kiya hai, betu." }} />
        {powerStep >= 2 && <CosmicMessage communication={{ renderedRegister: "betu", content: "mujhe nahi." }} />}
      </div>}
      {button("Power on", "resume")}</>}
    {feedback && panel !== "shutdown" && <p role="status">{feedback}</p>}
  </section>;
}

export function ServiceTable({ view, onSystem, protectedOnly = false }) {
  const { chapter, events, system } = view;
  const [sort, setSort] = useState({ key: "id", direction: 1 });
  const [selected, setSelected] = useState(null);
  const rows = view.rows.filter((row) => !protectedOnly || !row.mutable);
  rows.sort((a, b) => sort.direction * a[sort.key].localeCompare(b[sort.key]));
  const item = rows.find(({ id }) => id === selected);
  const recent = item ? events.filter(({ service }) => service === item.id).slice(-5).reverse() : [];
  const restarted = recent.find(({ kind }) => kind === "SERVICE_RESTARTED");
  function heading(label, key) {
    return <th scope="col" aria-sort={sort.key === key ? (sort.direction === 1 ? "ascending" : "descending") : "none"}>
      <button className="desktop-button" onClick={() => setSort({ key, direction: sort.key === key ? -sort.direction : 1 })}>{label}</button>
    </th>;
  }
  return <div className="service-table">
    <div className="service-table-scroll"><table><thead><tr>{heading("Process", "id")}{heading("State", "status")}{heading("Service relationship", "description")}</tr></thead>
      <tbody>{rows.map(({ id, status, description }) => <tr key={id}>
        <th scope="row"><button className="file-item" aria-pressed={id === selected} onClick={() => setSelected(id)}>{id}</button></th>
        <td>{status}</td><td>{description}</td>
      </tr>)}</tbody>
    </table></div>
    {item && <section aria-label="Process properties">
      <h3>{item.id} properties</h3>
      <p>{item.description}</p>
      {!item.classified && <>
        <dl>
          <dt>Startup</dt><dd>{item.startup}</dd>
          <dt>Dependencies</dt><dd>{item.dependencies.join(", ") || "None"}</dd>
          <dt>Protection</dt><dd>{item.mutable ? "Operator managed" : "Protected"}</dd>
          {item.id !== "mummyjaan.exe" && <>
            <dt>CPU</dt><dd>{item.cpu}</dd><dt>Memory</dt><dd>{item.memory}</dd>
            <dt>Owner</dt><dd>{item.owner}</dd><dt>Execution location</dt><dd>{item.location}</dd>
            <dt>Uptime</dt><dd>{item.status === "STOPPED" ? "Offline" : restarted ? `Since ${restarted.time} CST` : "Since workstation initialization"}</dd>
          </>}
        </dl>
        {!item.mutable && <p>Termination authority: UNAVAILABLE</p>}
      </>}
      {item.id === "mummyjaan.exe" && system.protectedRecord && <p>Protection audit · root restriction confirmed.</p>}
      {item.id === "mummyjaan.exe" && <>
        <p>CPU: N/A</p>
        {chapter >= 3 && <><p>Memory: UNQUANTIFIABLE</p><p>Parent process: NONE</p></>}
        {chapter >= 5 && <><p>Uptime: BEFORE INITIALIZATION</p><p>Owner: INDRĀṆĪ</p><p>Execution environment: NONLOCAL</p></>}
      </>}
      {item.location === "BEHIND OPERATOR" && <p>EXECUTION LOCATION: BEHIND OPERATOR</p>}
      {recent.length > 0 && <><h4>Recent service events</h4><ul>{recent.map(({ id, time, text }) => <li key={id}>{time} · {text}</li>)}</ul></>}
      {item.mutable && <div>
        <button className="desktop-button" onClick={() => onSystem("service", "stop", item.id)}>Stop service</button>
        <button className="desktop-button" onClick={() => onSystem("service", "restart", item.id)}>Restart service</button>
      </div>}
    </section>}
    {system.feedback && <p role="status">{system.feedback}</p>}
  </div>;
}

export function SecurityCenter({ view, onSystem }) {
  const { chapter, system, live, events, authorizedPresences, temporalIntegrity, networkIntegrity, pursuitAdvisory } = view;
  return <div className="cosmic-utility">
    <h2>Security overview</h2>
    {chapter >= 3 && <p>Root security authority: Instance 0</p>}
    <dl>{Object.entries({
      "Operator protection": "ACTIVE", "Threats detected": 0, "Authorized presences": authorizedPresences,
      "Network integrity": networkIntegrity, "Temporal integrity": temporalIntegrity,
      "Harmonic authentication": live.communication ? "Communication active" : "Registry available",
    }).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    {pursuitAdvisory && <p role="status">{pursuitAdvisory}</p>}
    <h2>Application permissions</h2>
    {Object.entries({ indexer: "Document indexing", cache: "Desktop layout cache" }).map(([id, label]) =>
      <label key={id}><input type="checkbox" checked={system.permissions[id]} onChange={(e) => onSystem("permission", e.target.checked, id)} /> {label}</label>
    )}
    <div><button className="desktop-button" onClick={() => onSystem("check")}>Check connection integrity</button>
      <button className="desktop-button" onClick={() => onSystem("blacklist")}>Blacklist mummyjaan.exe</button></div>
    <h2>Protected services</h2>
    <ServiceTable view={view} onSystem={onSystem} protectedOnly />
    <h2>Security event history</h2>
    <ul>{events.filter(({ category }) => category === "SECURITY").slice(-8).reverse().map(({ id, time, text }) =>
      <li key={id}>{time} · {text}</li>
    )}</ul>
  </div>;
}
