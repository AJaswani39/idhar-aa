import { useEffect, useReducer, useState } from "react";
import { createRunState, reduceGamePhase } from "../engine/gamePhaseEngine";
import { createCosmicTime, setCosmicTime } from "../engine/cosmicTime";
import { selectSystemView } from "../engine/systemServices";
import { accessFor, browserReducer, createBrowser, INTRANET_ENCOUNTERS } from "../engine/intranet";
import { presenceFrames } from "../engine/presenceEngine";
import ConeBrowser from "./ConeBrowser";

const routes = {
  impossible: "keenchhit.cone", offline: "research.cone", unopened: "research.cone",
  thread: "keenchhit.cone/t/minute", root: "keenchhit.cone/t/terminate",
  missing: "research.cone/clock-study", suggestion: "search.cone", recognized: "instance0.cone",
};

export default function IntranetPreview() {
  const [browser, send] = useReducer(browserReducer, undefined, () => createBrowser());
  const [chapter, setChapter] = useState(1);
  const [encounter, setEncounter] = useState(null);
  const [serial, setSerial] = useState(0);
  const [telemetry, setTelemetry] = useState(null);
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!encounter) return;
    const timer = setTimeout(() => setEncounter(null), encounter.frames[0].duration);
    return () => clearTimeout(timer);
  }, [encounter]);

  function preview(id) {
    const activeId = "intranet-" + id;
    setChapter(5);
    setTelemetry(null);
    setSerial(serial + 1);
    setEncounter({ id: activeId, serial: serial + 1, frame: 0,
      frames: presenceFrames(activeId, { trigger: "app:network" }) });
    send({ type: "navigate", url: routes[id], query: id === "suggestion" ? "how to disconnect" : "" });
  }

  function showTelemetry(mode) {
    setEncounter(null);
    setNow(performance.now());
    setTelemetry(mode);
    send({ type: "navigate", url: mode === "clock" ? "temporal.cone" : "status.cone" });
  }

  let run = createRunState(true);
  run = { ...run, phase: "PLAYING", session: { ...run.session, story: { ...run.session.story, chapter },
    renderer: { ...run.session.renderer, reportRead: chapter >= 3 }, sealedOpened: chapter >= 5 } };
  if (telemetry === "clock") {
    run = { ...run, contamination: { ...run.contamination,
      clock: setCosmicTime(createCosmicTime(), now, { mode: "reversed" }),
    } };
  }
  if (telemetry === "pursuit") run = reduceGamePhase(run, { type: "system-audio", stage: 100, playing: true, now });
  if (telemetry === "security") run = reduceGamePhase(run, { type: "system", command: "blacklist", now });

  return <fieldset>
    <legend>Internetfinity preview</legend>
    <label>Intranet chapter <select value={chapter} onChange={(event) => {
      setChapter(Number(event.target.value));
      setEncounter(null);
    }}>{[1, 2, 3, 4, 5].map((value) => <option key={value}>{value}</option>)}</select></label>
    <div className="soundboard-play">
      {Object.entries(INTRANET_ENCOUNTERS).map(([id, label]) => <button key={id} onClick={() => preview(id)}>{label}</button>)}
      <button onClick={() => showTelemetry("clock")}>Temporal synchronization</button>
      <button onClick={() => showTelemetry("pursuit")}>Pursuit synchronization</button>
      <button onClick={() => showTelemetry("security")}>Security synchronization</button>
      <button onClick={() => { setEncounter(null); setTelemetry(null); }}>Restore ordinary browsing</button>
    </div>
    <ConeBrowser state={browser} send={send} access={accessFor(run.session)} view={selectSystemView(run)}
      encounter={encounter} />
  </fieldset>;
}
