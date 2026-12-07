import { useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";
import { createAudioMixer } from "../engine/audioMixer";
import { createCosmicAudioPlayer } from "../engine/soundEngine";
import { createMusicPlayer } from "../engine/musicPlayer";
import { SOUNDTRACK } from "../engine/soundtrackRegistry";
import { canFinishTutorial, createTutorialState, getTutorialObjectives, reduceTutorial } from "../engine/tutorialEngine";
import ConeTunes, { ConeTunesTaskbar } from "./ConeTunes";
import CosmicCommunication from "./CosmicCommunication";
import "./OperatorOrientation.css";

const tracks = SOUNDTRACK.slice(0, 2);
const apps = [
  ["mission", "Mission Control", "◇"], ["files", "File Explorer", "📁"],
  ["mail", "ConeMail", "✉"], ["tasks", "Task Manager", "▤"],
  ["messages", "Communications", "⌁"], ["music", "ConeTunes", "♫"],
];
const samples = [
  ["NORMAL_CONNECTION", "Tiny green lowercase · normal maternal communication", "hello, betu.", "betu", "C major connection chime"],
  ["MAJOR_NINTH", "Yellow lowercase · elevated attention", "idhar dekho.", "cosmic", "Cmaj9 · maternal affection"],
  ["SIX_NINE", "Orange · behavioral warning", "rehne do.", "exasperation", "C6/9 · comfort"],
  ["TRITONE_QUIET", "Large red uppercase · immediate cooperation recommended", "betu. bas.", "cosmic-caps", "Single Cosmic Tritone · serious warning"],
];
const nextApps = {
  mission: "mission", navigation: "mission", document: "files", mail: "mail",
  process: "tasks", communication: "messages", reconcile: "tasks", music: "music", finish: "mission",
};

function trainingMessage(kind, content, renderedRegister = "betu") {
  return { eventId: `orientation-${kind}`, kind, content, renderedRegister, training: true };
}

export default function OperatorOrientation({ mix, audioControls, onMusicVolume, enableAudio, onRecordCompletion, onComplete, onSkip, onTitle }) {
  const [state, dispatch] = useReducer(reduceTutorial, undefined, createTutorialState);
  const [message, setMessage] = useState(null);
  const [greetingOpen, setGreetingOpen] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [mixer] = useState(createAudioMixer);
  const [cues] = useState(() => createCosmicAudioPlayer({ preview: true, mixer }));
  const [music] = useState(() => createMusicPlayer({ mixer, enableAudio, tracks, cancelAudio: cues.cancel }));
  const ready = canFinishTutorial(state);
  const objectives = getTutorialObjectives(state);
  const stage = objectives.find(({ done }) => !done)?.id;
  const events = state.events;
  const attempted = events.includes("protected-attempt");
  const greetingTimer = useRef(null);
  const greetingShown = useRef(false);
  const audioRequest = useRef(0);
  const drag = useRef(null);
  const workspace = useRef(null);

  useLayoutEffect(() => {
    mixer.setMix(mix);
  }, [mix, mixer]);

  useLayoutEffect(() => () => {
    clearTimeout(greetingTimer.current);
    greetingTimer.current = null;
    audioRequest.current += 1;
    music.dispose();
    cues.dispose();
    mixer.dispose();
  }, [cues, mixer, music]);

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const render = () => JSON.stringify({
      mode: "orientation", stage: stage ?? "complete", app: state.app,
      completed: getTutorialObjectives(state).filter(({ done }) => done).map(({ id }) => id),
      communication: message?.content ?? (greetingOpen ? "kya sun rahe ho, betu?" : null),
      playing: music.getSnapshot().playing,
    });
    Object.defineProperty(window, "render_game_to_text", { configurable: true, writable: true, value: render });
    return () => { Reflect.deleteProperty(window, "render_game_to_text"); };
  }, [greetingOpen, message, music, stage, state]);

  const mark = (event) => dispatch({ type: "event", event });

  async function sound(signature, duck = false) {
    const request = ++audioRequest.current;
    const context = await enableAudio();
    if (audioRequest.current !== request) return;
    cues.play(context, signature, duck ? {
      onAccepted() {
        music.interrupt("orientation-chime", "DUCK");
        return () => music.release("orientation-chime");
      },
    } : {});
  }

  function acknowledge() {
    if (message?.kind === "sample") mark("communication");
    if (message?.kind === "warning") dispatch({ type: "acknowledge-warning" });
    setMessage(null);
  }

  function musicAction(action) {
    mark(action);
    if (action === "pause" || action === "stop") {
      clearTimeout(greetingTimer.current);
      greetingTimer.current = null;
    }
    if (action !== "play" || greetingShown.current || greetingTimer.current !== null) return;
    greetingTimer.current = setTimeout(() => {
      greetingTimer.current = null;
      greetingShown.current = true;
      music.interrupt("orientation-greeting", "DUCK");
      setGreetingOpen(true);
      void sound("NORMAL_CONNECTION", true);
    }, 850);
  }

  function open(app) {
    setPosition({ x: 0, y: 0 });
    dispatch({ type: "open", app });
  }

  function move(x, y) {
    const space = workspace.current;
    const window = space?.querySelector(".desktop-window");
    if (!window) return;
    const maxX = Math.max(0, (space.clientWidth - window.offsetWidth) / 2 - 3);
    const maxY = Math.max(0, space.clientHeight - window.offsetTop - window.offsetHeight - 4);
    setPosition({ x: Math.max(-maxX, Math.min(maxX, x)), y: Math.max(-24, Math.min(maxY, y)) });
    mark("move");
  }

  function endTraining() {
    clearTimeout(greetingTimer.current);
    greetingTimer.current = null;
    music.stop();
    cues.cancel();
    setMessage(null);
    dispatch({ type: "complete" });
    onRecordCompletion();
    void sound("MAJOR_NINTH");
  }

  if (state.outcome === "completed") {
    return (
      <main className="title-screen" aria-label="Orientation complete">
        <h1>CONEOS OPERATOR ORIENTATION</h1>
        <p>STATUS: COMPLETE</p>
        <p>Operator readiness: VERIFIED<br />Workstation access: AUTHORIZED</p>
        <p>Congratulations, re!</p>
        <p>Remember: if Mummy Jaan tells you to stop, stopping is generally a very effective strategy.</p>
        <CosmicCommunication message={trainingMessage("complete", "good betu.")} />
        <button onClick={() => onComplete(true)}>Begin Chapter I</button>
        <button onClick={() => onComplete(false)}>Return to Title</button>
      </main>
    );
  }

  function renderApp() {
    switch (state.app) {
      case "mission":
        return (
          <>
            <h2>OPERATOR ORIENTATION</h2>
            <p className="system-label">TRAINING ASSIGNMENT: OR-001</p>
            <ol className="orientation-checklist">{objectives.map(({ id, label, done }) => <li className="mission-objective" key={id} aria-current={stage === id ? "step" : undefined}>
              <span>{done ? "✓" : "○"}</span> {label}
            </li>)}</ol>
            {stage === "navigation" && <p>Move this window, close it, then reopen Mission Control using its desktop icon.</p>}
            <button className="desktop-button" disabled={!ready} onClick={endTraining}>Complete Orientation</button>
          </>
        );
      case "files":
        return (
          <>
            <p>Open the sample file to recover it. Reading it again does not duplicate your progress.</p>
            <button className="file-item" onClick={() => mark("document")}>TRAINING_DOCUMENT_001.txt</button>
            {events.includes("document") && <article aria-label="Sample research document">
              <p>Welcome, recovery operator.</p>
              <p>Research documents contain information relevant to your assigned investigation.</p>
              <p>Mission Control automatically records recovered documents.</p>
              <p>Read carefully.</p>
              <p>Some documents contain warnings for a reason.</p>
            </article>}
          </>
        );
      case "mail":
        return (
          <>
            <p>An unread count appears on the ConeMail icon until you open the message.</p>
            <button className="file-item" onClick={() => mark("mail")}>Welcome, re!{events.includes("mail") ? "" : " · Unread"}</button>
            {events.includes("mail") && <article>
              <p>From Inspector Daapu Pakkish</p>
              <p>Welcome to ConeOS.</p>
              <p>Please review your training objectives.</p>
              <p>If you encounter any technical difficulties, contact Research Administration.</p>
              <p>If you encounter maternal difficulties, I recommend cooperating immediately.</p>
              <p>Regards,<br />Inspector Daapu</p>
            </article>}
          </>
        );
      case "tasks":
        return (
          <>
            <p>training_process.exe · {events.includes("process") ? "Terminated" : "Running"}</p>
            <button className="desktop-button" disabled={events.includes("process")} onClick={() => mark("process")}>Terminate training_process.exe</button>
            {events.includes("process") && <p role="status">[ OK ] Training process terminated successfully.</p>}
            <p>mummyjaan.exe · Connected</p>
            <button className="desktop-button" disabled={attempted} onClick={() => {
              mark("protected-attempt");
              setMessage(trainingMessage("protected", "arre betu, training kar rahe ho na?"));
              void sound("NORMAL_CONNECTION");
            }}>Terminate mummyjaan.exe</button>
            {attempted && <div role="status">
              <p>[ NOTICE ] Instance 0 is not part of this training exercise.</p>
              <p>Please select the designated training process.</p>
              <p>Inspector Daapu · Re. That is precisely the one I told you not to terminate.</p>
              <p>Superintendent Ranawaka · Inspector, please ensure your trainee understands the instructions.</p>
            </div>}
            <h3>Supervised reconciliation</h3>
            <p>Acknowledge the warning, stop the practice behavior, then apologize. Meaningful cooperation matters more than repeated apologies.</p>
            <button className="desktop-button" disabled={!events.includes("communication") || events.includes("warning")} onClick={() => {
              dispatch({ type: "warning" });
              setMessage(trainingMessage("warning", "bas karo, betu.", "exasperation"));
            }}>Start practice exercise</button>
            {!events.includes("communication") && <p>First acknowledge a sample in Communications.</p>}
            {events.includes("warning") && <p role="status">
              Practice connection probe · {events.includes("stop-behavior") ? "Stopped" : "Running"}
            </p>}
            {events.includes("warning") && !events.includes("acknowledge-warning") && <button className="desktop-button" onClick={() =>
              setMessage(trainingMessage("warning", "bas karo, betu.", "exasperation"))}>Review practice warning</button>}
            <button className="desktop-button" disabled={!events.includes("acknowledge-warning") || events.includes("stop-behavior")}
              onClick={() => dispatch({ type: "stop-behavior" })}>Stop practice behavior</button>
            <button className="desktop-button" disabled={!events.includes("stop-behavior") || events.includes("reconcile")} onClick={() => {
              dispatch({ type: "apologize" });
              setMessage(trainingMessage("reconciled", "theek hai, betu."));
              void sound("MAJOR_NINTH");
            }}>Apologize</button>
          </>
        );
      case "messages":
        return (
          <>
            <h2>Cosmic Font Registry</h2>
            <p>Training samples. Read the register and listen to the paired harmonic. The text describes each channel independently.</p>
            {samples.map(([id, register, content, renderedRegister, description]) => (
              <div className="orientation-sample" key={id}>
                <p>{register}</p>
                <button className="desktop-button" onClick={() => {
                  setMessage(trainingMessage("sample", content, renderedRegister));
                  void sound(id);
                }}>{description}</button>
              </div>
            ))}
            <p>ADVANCED COMMUNICATION CLASSIFICATION<br />TRAINING ACCESS: RESTRICTED</p>
          </>
        );
      case "music":
        return (
          <>
            <p>Select a track, play and pause it, then try Music volume, Repeat, and Master mute. Instance 0 communications take priority over music.</p>
            <ConeTunes player={music} tracks={tracks} mix={mix} onVolume={onMusicVolume} onTrainingAction={musicAction} />
          </>
        );
      default:
        return null;
    }
  }

  return (
    <main className="cosmic-desktop orientation">
      <header className="orientation-instructor">
        <strong>INSPECTOR DAAPU PAKKISH</strong>
        <div>HRNK · Certified ConeOS Training Instructor</div>
        <p>Hello, re! I am Inspector Daapu Pakkish. Welcome to ConeOS Operator Orientation.</p>
        <p>Operating this workstation is very straightforward.</p>
        <p>There is only one process I would strongly advise you not to terminate.</p>
        <p>I have personally verified this recommendation.</p>
        <button className="desktop-button" onClick={onSkip}>Skip Orientation</button>
        <button className="desktop-button" onClick={onTitle}>Return to Title</button>
      </header>
      <div className="orientation-guidance" role="status">
        {stage === "music" ? <span>Next · {objectives.find(({ id }) => id === stage)?.label} Complete the greeting and try the controls.</span>
          : <span>Next · {objectives.find(({ id }) => id === stage)?.label}</span>}
      </div>
      <div className="desktop-workspace orientation-workspace" ref={workspace}>
        <div className="desktop-icons">
          {apps.map(([id, label, icon]) => <button key={id} className="desktop-icon" data-guided={nextApps[stage] === id}
            onClick={() => open(id)} aria-label={label}>
            <span className="desktop-icon-symbol" aria-hidden="true">{icon}
              {id === "mail" && !events.includes("mail") && <small className="desktop-notification">1</small>}
            </span>{label}
          </button>)}
        </div>
        {state.app && <section className="desktop-window" aria-label={apps.find(([id]) => id === state.app)?.[1]}
          style={{ transform: `translate(calc(-50% + ${position.x}px), ${position.y}px)` }}>
          <header className="window-header">
            <div className="window-drag-handle" onPointerDown={(event) => {
              if (event.button !== 0) return;
              drag.current = { x: event.clientX, y: event.clientY, position };
              event.currentTarget.setPointerCapture(event.pointerId);
            }} onPointerMove={(event) => {
              const start = drag.current;
              if (!start) return;
              const x = event.clientX - start.x;
              const y = event.clientY - start.y;
              if (Math.abs(x) + Math.abs(y) >= 4) move(start.position.x + x, start.position.y + y);
            }} onLostPointerCapture={() => { drag.current = null; }}>
              {apps.find(([id]) => id === state.app)?.[1]}
            </div>
            <button className="orientation-window-button" onClick={() => move(position.x, position.y ? 0 : -18)}>Move Window</button>
            <button className="window-close" aria-label="Close application" onClick={() => dispatch({ type: "close" })}>×</button>
          </header>
          <div className="window-content" key={state.app}>{renderApp()}</div>
        </section>}
      </div>
      {!message && greetingOpen && <div className="orientation-message">
        <p>TRAINING COMMUNICATION</p>
        <CosmicCommunication message={trainingMessage("music", "kya sun rahe ho, betu?")} onAcknowledge={() => {
          music.release("orientation-greeting");
          setGreetingOpen(false);
          mark("greeting");
        }} />
      </div>}
      {message && <div className="orientation-message">
        <p>TRAINING COMMUNICATION</p>
        <CosmicCommunication message={message} onAcknowledge={acknowledge} />
      </div>}
      <footer className="desktop-taskbar"><strong>ConeOS Training</strong>
        <ConeTunesTaskbar player={music} onOpen={() => open("music")} />{audioControls}
      </footer>
    </main>
  );
}
