import IntranetPreview from "./IntranetPreview";
import { SecurityCenter, ServiceTable, SystemPanel } from "./SystemServices";
import { createRunState, reduceGamePhase } from "../engine/gamePhaseEngine";
import { selectSystemView } from "../engine/systemServices";
import { CosmicClock, CosmicUtility, CosmicStarfield, EventViewer } from "./CosmicUtilities";
import { createContamination, createCosmicTime, reduceContamination, setCosmicTime } from "../engine/cosmicTime";
import { createPresenceAudio } from "../engine/presenceAudio";
import { presenceFrames, presenceCommunication, PRESENCE_LABELS } from "../engine/presenceEngine";
import { PresenceReadout, PresenceShadow } from "./PresencePresentation";
import { corruptionProfile } from "../engine/tritoneCorruption";
import { useEffect, useRef, useState } from "react";
import { createAudioMixer, DEFAULT_MIX } from "../engine/audioMixer";
import { createCosmicAudioPlayer } from "../engine/soundEngine";
import { createMusicPlayer } from "../engine/musicPlayer";
import { SOUNDTRACK, TRITONE_TEMPOS } from "../engine/soundtrackRegistry";
import { DEFAULT_HORROR, HORROR_EVENTS } from "../engine/horrorDirector";
import AudioControls from "./AudioControls";
import { HorrorPresentation, HorrorSettings } from "./HorrorIntrusion";
import "./HarmonicSoundboard.css";

export default function HorrorSoundboard() {
  const [servicePreview, setServicePreview] = useState(null);

  function openServicePreview(scenario) {
    const initial = createRunState(true);
    const base = { ...initial, phase: "PLAYING",
      session: { ...initial.session, story: { ...initial.session.story, chapter: 5 } },
      presence: { ...initial.presence, explored: 30000, nextAt: 0 } };
    const command = (run, name, options = {}) => reduceGamePhase(run, {
      type: "system", command: name, now: 1000, roll: 0, settings: { intensity: "VENGEANCE" }, ...options,
    });
    let preview = base;
    if (scenario === "authorized" || scenario === "evidence" || scenario === "temporal") {
      const id = scenario === "temporal" ? "reversal" : "authorized";
      const encounter = { id, serial: 1, frame: 0, frames: presenceFrames(id, { roll: 0.8 }) };
      preview = { ...base, presence: { ...base.presence, active: encounter, serial: 1 } };
      preview = { ...preview, contamination: reduceContamination(base, preview, { now: 1000 }) };
      if (scenario === "evidence") preview = reduceGamePhase(preview, { type: "presence-cancel", now: 1000, reason: "Preview completed" });
    }
    if (scenario === "protected") preview = command(base, "blacklist");
    if (scenario === "restart") preview = command(command(base, "restart"), "bios");
    if (scenario === "shutdown" || scenario === "recovery") preview = command(base, scenario);
    if (scenario === "harmonic") preview = reduceGamePhase(base, { type: "system-audio", stage: 83, playing: true, now: 1000 });
    if (scenario === "services") preview = command(base, "service", { id: "indexer.sys", value: "stop" });
    setServicePreview(preview);
  }

  function previewSystemAction(command, value, id) {
    setServicePreview((run) => reduceGamePhase(run, { type: "system", command, value, id, now: 0, roll: 0, settings: { intensity: "VENGEANCE" } }));
  }
  const previewView = servicePreview && selectSystemView(servicePreview);
  const [settings, setSettings] = useState(DEFAULT_HORROR);
  const [mix, setMix] = useState(DEFAULT_MIX);
  const [active, setActive] = useState(null);
  const [presence, setPresence] = useState(null);
  const [previewClock, setPreviewClock] = useState(createCosmicTime);
  const [contaminationLevel, setContaminationLevel] = useState(0);
  const [eventLog, setEventLog] = useState([]);
  const [status, setStatus] = useState("Ready");
  const [app, setApp] = useState("files");
  const [tempo, setTempo] = useState(83);
  const [entrance, setEntrance] = useState("A");
  const context = useRef(null);
  const timer = useRef(null);
  const run = useRef(0);
  const [mixer] = useState(createAudioMixer);
  const [presenceAudio] = useState(() => createPresenceAudio(mixer));
  const [audio] = useState(() => createCosmicAudioPlayer({ preview: true, mixer }));
  const [music] = useState(() => createMusicPlayer({ mixer, enableAudio, cancelAudio: audio.cancel }));

  async function enableAudio() {
    try {
      context.current ??= new AudioContext();
      await context.current.resume();
      return context.current;
    } catch {
      return null;
    }
  }

  useEffect(() => { mixer.setMix(mix); }, [mix, mixer]);
  useEffect(() => () => {
    run.current += 1;
    clearTimeout(timer.current);
    presenceAudio.stop();
    audio.dispose();
    music.dispose();
    mixer.dispose();
    context.current?.close().catch(() => {});
    context.current = null;
  }, [audio, mixer, music, presenceAudio]);

  function stop() {
    run.current += 1;
    clearTimeout(timer.current);
    music.interrupt("preview", "SILENCE");
    music.release("preview-gap");
    music.release("preview");
    music.stop();
    presenceAudio.stop();
    setPresence(null);
    setPreviewClock(createCosmicTime());
    setActive(null);
    setStatus("Preview stopped");
    setEventLog((entries) => [...entries.slice(-12), "Preview cancelled; all pending frames cleared."]);

  }

  function preview(id) {
    stop();
    const ticket = run.current;
    const event = HORROR_EVENTS[id];
    const ready = enableAudio();
    function frame(index) {
      if (run.current !== ticket) return;
      const step = event.frames[index];
      if (!step) {
        setActive(null);
        setStatus(id === "keenchh" ? "samajh aaya, betu?" : "Preview complete");
        return;
      }
      music.stop();
      setActive({ id, frame: index, app });
      if (step.harmonic) void ready.then((ctx) => {
        if (run.current === ticket) audio.play(ctx, step.harmonic);
      });
      timer.current = setTimeout(() => frame(index + 1), step.duration);
    }
    setStatus(event.label);
    if (id === "reprise") {
      void music.playReprise();
      frame(0);
    } else if (id === "pursuitGap") {
      music.setDangerTempo(tempo, { profile: corruptionProfile(settings), entrance });
      timer.current = setTimeout(() => {
        if (run.current !== ticket) return;
        music.setDangerResume("fade");
        music.interrupt("preview-gap", "PAUSE");
        setStatus("Interrupted pursuit · silence");
        timer.current = setTimeout(() => {
          if (run.current !== ticket) return;
          music.release("preview-gap");
          setStatus("Pursuit resumed");
        }, event.frames[0].duration);
      }, 2200);
    } else if (id === "brink") {
      music.play(SOUNDTRACK.find(({ id: trackId }) => trackId === "tritonefinity"));
      timer.current = setTimeout(() => frame(0), 1400);
    } else frame(0);
  }

  function previewPresence(id) {
    stop();
    const ticket = run.current;
    const ready = enableAudio();
    const roll = settings.intensity === "ATMOSPHERIC" ? 0.12 : settings.intensity === "STANDARD" ? 0.55 : 0.82;
    const frames = id === "ambient" ? [
      { duration: 4100, texture: "drone", ambient: 0.65 },
      { duration: 4100, texture: "resonance", ambient: 0.62 },
      { duration: 4500, texture: "descent", ambient: 0.57 },
    ] : id === "chime" ? [{ duration: 2700, harmonic: "NORMAL_CONNECTION" }] :
      presenceFrames(id, { roll, app, trigger: "hover" });
    setStatus(PRESENCE_LABELS[id] ?? (id === "chime" ? "Unanswered chime only" : "Ambient layers"));
    setEventLog((entries) => [...entries.slice(-12),
      `Preview eligible by selection · ${settings.intensity} · uses an isolated clock`]);

    function show(index) {
      if (run.current !== ticket) return;
      const frame = frames[index];
      if (!frame) {
        presenceAudio.stop();
        audio.cancel();
        setPresence(null);
        setPreviewClock(createCosmicTime());
        setStatus("Presence preview complete");
        setEventLog((entries) => [...entries.slice(-12), "Encounter resolved; gameplay cooldown not applied to previews."]);
        return;
      }
      const current = { id, serial: ticket, frame: index, frames, app };
      const reply = presenceCommunication(current);
      setPresence(current);
      const now = performance.now();
      setPreviewClock((clock) => setCosmicTime(clock, now, frame.clock));
      setEventLog((entries) => [...entries.slice(-12), `Stage ${index + 1} · ${frame.duration} ms`]);
      void ready.then((ctx) => {
        if (run.current !== ticket) return;
        const cue = reply?.harmonic ?? (settings.atmosphericAudio ? frame.harmonic : null);
        presenceAudio.update(ctx, settings.atmosphericAudio && !mix.muted && !cue ? frame.texture : undefined, frame.ambient);
        if (cue) audio.play(ctx, cue);
      });
      timer.current = setTimeout(() => show(index + 1), frame.duration);
    }
    show(0);
  }

  return (
    <main className="harmonic-soundboard horror-preview">
      <header><a href="/harmonic-soundboard">← Harmonic soundboard</a><h1>Cosmic Intrusion Preview</h1></header>
      <HorrorSettings settings={settings} onChange={setSettings} />
      <AudioControls mix={mix} onChange={setMix} />
      <label>Window target <select value={app} onChange={(event) => setApp(event.target.value)}>
        <option value="files">File Explorer</option>
        <option value="terminal">Terminal</option>
        <option value="music">ConeTunes</option>
      </select></label>
      <div className="soundboard-play">
        {Object.entries(HORROR_EVENTS).map(([id, event]) => <button key={id} onClick={() => preview(id)}>{event.label}</button>)}
      </div>
      <fieldset>
        <legend>Tritonefinity corruption</legend>
        <label>Tempo <select aria-label="Corruption tempo" value={tempo} onChange={(event) => setTempo(Number(event.target.value))}>
          {TRITONE_TEMPOS.map((bpm) => <option key={bpm} value={bpm}>{bpm} BPM</option>)}
        </select></label>
        <label>Entrance <select aria-label="Corruption entrance" value={entrance} onChange={(event) => setEntrance(event.target.value)}>
          <option value="A">A · Full arrangement</option>
          <option value="B">B · Organ first</option>
          <option value="C">C · Bass and distant organ</option>
          <option value="D">D · Interrupted motif</option>
        </select></label>
        <div className="soundboard-play">
          <button onClick={() => {
            stop();
            music.play(SOUNDTRACK.find(({ id }) => id === "tritonefinity"));
            setStatus("Original Tritonefinity");
          }}>Play original</button>
          <button onClick={() => {
            stop();
            music.setDangerTempo(tempo, { profile: corruptionProfile(settings), entrance });
            setStatus(`Corruption preview · ${tempo} BPM`);
          }}>Play selected stage</button>
          <button onClick={stop}>Emergency Stop Audio</button>
          <button onClick={() => {
            const ticket = run.current;
            if (!music.getSnapshot().initiator) music.setDangerTempo(160, { profile: corruptionProfile(settings), entrance: "A" });
            clearTimeout(timer.current);
            setActive(null);
            music.release("preview-gap");
            timer.current = setTimeout(() => {
              if (run.current !== ticket) return;
              music.setDangerTempo(null);
              setStatus("Reconciliation · tempo and layers receding");
            }, 1700);
          }}>Preview reconciliation</button>
        </div>
      </fieldset>
      <fieldset>
        <legend>Presence encounters</legend>
        <div className="soundboard-play">
          {Object.entries(PRESENCE_LABELS).filter(([id]) => !id.startsWith("intranet-")).map(([id, label]) =>
            <button key={id} onClick={() => previewPresence(id)}>{label}</button>)}
          <button onClick={() => previewPresence("chime")}>Unanswered chime only</button>
          <button onClick={() => previewPresence("ambient")}>Ambient layers</button>
          <button onClick={stop}>Cancel Presence Preview</button>
        </div>
        <details><summary>Preview event log</summary><ol>{eventLog.map((entry, index) => <li key={index}>{entry}</li>)}</ol></details>
      </fieldset>
      <fieldset>
        <legend>Contamination presentation</legend>
        <label>Contamination stage <select aria-label="Contamination stage" value={contaminationLevel}
          onChange={(event) => setContaminationLevel(Number(event.target.value))}>
          {["Stable", "Residual", "Entangled", "Synchronized"].map((label, index) =>
            <option key={label} value={index}>{label}</option>)}
        </select></label>
        <CosmicClock clock={previewClock} />
        <CosmicUtility app="system" state={createContamination()} level={contaminationLevel} settings={settings} />
      </fieldset>
      <fieldset><legend>Cosmic System Services</legend>
        {Object.entries({ authorized: "Authorized Presence across services", temporal: "Temporal Desynchronization",
          protected: "Protected Authority", restart: "Impossible Restart", recovery: "Recovery encounter",
          shutdown: "Shutdown Manifestation", harmonic: "Harmonic Disturbance",
          services: "Service-state synchronization", evidence: "Event Viewer persistence" }).map(([id, label]) =>
          <button key={id} onClick={() => openServicePreview(id)}>{label}</button>)}
        {servicePreview && <button onClick={() => setServicePreview(null)}>Close service preview</button>}
        {previewView && <>
          {previewView.system.panel
            ? <SystemPanel view={previewView} onSystem={previewSystemAction} anomaly={previewView.system.restartEcho} inline />
            : <>
              <CosmicClock clock={previewView.clock} />
              <ServiceTable view={previewView} onSystem={previewSystemAction} />
              <SecurityCenter view={previewView} onSystem={previewSystemAction} />
            </>}
          <EventViewer logs={previewView.events} />
        </>}
      </fieldset>
      <IntranetPreview />
      <div className="horror-preview-stage">
        {presence?.frames[presence.frame].screensaver && <CosmicStarfield
          pattern={presence.frames[presence.frame].screensaver} subdued={settings.disableJumpscares} />}
        {presence && <>
          <PresenceShadow active={presence} chapter={5} settings={settings} />
          <PresenceReadout active={presence} app={app} inside />
          <PresenceReadout active={presence} communication={presenceCommunication(presence)} />
        </>}
        {active && <HorrorPresentation active={active} settings={settings} chapter={5} inline />}
      </div>
      <p role="status">{status}</p>
      <div className="soundboard-play">
        <button onClick={stop}>Stop Preview</button>
        <button onClick={() => {
          stop();
          setSettings(DEFAULT_HORROR);
          setEventLog([]);
          setServicePreview(null);
          setMix(DEFAULT_MIX);
          setApp("files");
          setTempo(83);
          setEntrance("A");
          setContaminationLevel(0);
          setStatus("Ready");
        }}>Reset Preview</button>
      </div>
    </main>
  );
}
