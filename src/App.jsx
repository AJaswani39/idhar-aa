import { useState, useEffect, useRef } from "react";
import { playConnectionChime } from "./engine/soundEngine";
import "./App.css";
import CosmicMessage from "./components/CosmicMessage";
import CosmicDesktop from "./components/CosmicDesktop";
import {  getCosmicState, updateDispleasure, COSMIC_ACTIONS, COSMIC_WARNINGS, COSMIC_STATES} from "./engine/cosmicEngine";
const bootMessages = [
  "[ OK ] Initializing ConeOS...",
  "[ OK ] Loading system resources...",
  "[ OK ] Checking system integrity...",
  "[ OK ] Establishing network connection...",
  "[ OK ] Cosmic Network detected...",
  "[ OK ] Locating Instance 0...",
  "[ OK ] Establishing cosmic connection...",
  "mummyjaan.exe instance connected."
];

function App() {
  const [visibleCount, setVisibleCount] = useState(1);
  const [displeasure, setDispleasure] = useState(0);
  const [started, setStarted] = useState(false);
  const [desktopReady, setDesktopReady] = useState(false);
  const bootComplete = visibleCount === bootMessages.length;
  const cosmicState = getCosmicState(displeasure);
  const cosmicSilence = cosmicState === COSMIC_STATES.COSMIC_SILENCE;
  const warning = COSMIC_WARNINGS[cosmicState];
  const audioContextRef = useRef(null);

  useEffect(() => {
  if (!started) return;

  const timers = bootMessages.slice(1).map((_, index) =>
    setTimeout(() => {
      setVisibleCount(index + 2);

      if (index + 2 === bootMessages.length) {
        playConnectionChime(audioContextRef.current);
      }
    }, (index + 1) * 1000)
  );

  const desktopTimer = setTimeout(() => {
    setDesktopReady(true);
  }, (bootMessages.length - 1) * 1000 + 2000);

  return () => {
    timers.forEach((timer) => clearTimeout(timer));
    clearTimeout(desktopTimer);
  };
}, [started]);


  useEffect(() => {
    if (!cosmicSilence) return;

    const timer = setTimeout(() => {
      setShowVengeance(true);
    }, 5000);

    return () => clearTimeout(timer);
  }, [cosmicSilence]);

  function performAction(action) {
  setDispleasure((previous) =>
    updateDispleasure(previous, action)
  );
}

function terminateInstance() {
  performAction(COSMIC_ACTIONS.TERMINATE_INSTANCE);
}

function apologize() {
  performAction(COSMIC_ACTIONS.APOLOGIZE);
}

  function startGame() {
    try {
      audioContextRef.current ??= new AudioContext();

      audioContextRef.current.resume().catch(console.warn);
    } catch (error) {
      console.warn("Audio unavailable:", error);
    }

    setStarted(true);
  }
  if (!started) {
    return (
      <main className="title-screen">
        <h1> IDHAR AA</h1>
        <p> A Cosmic Network Experience</p>

        <button onClick={startGame}>
          Initialize ConeOS 
        </button>
        <small> Development Build 0.0.3 </small>
      </main>
    )
  }
  if (cosmicSilence) {
    return (
      <main className="cosmic-void">
        {showVengeance && (
          <CosmicMessage register="vengeance">
            idhar aa.
          </CosmicMessage>
        )}
      </main>
    );
  }

  if (desktopReady) {
  return (
    <CosmicDesktop
      performAction={performAction}
      warning={warning}
      cosmicState={cosmicState}
      displeasure={displeasure}
    />
  );
  }

  return (
    <main className="boot-screen">
      <div className="boot-header">
        ConeOS — System Initialization
      </div>

      {bootMessages.slice(0, visibleCount).map((message, index) => (
        <p
          key={index}
          className={
            index === bootMessages.length - 1
              ? "cosmic-message"
              : "boot-message"
          }
        >
          {message}
        </p>
      ))}

      <span className="cursor">█</span>

      {bootComplete && (
        <section className="task-manager">
          <h2>ConeOS Task Manager</h2>

          <div className="process">
            <span>mummyjaan.exe</span>
            <span>PID: 0000</span>
            <span className="process-status">Running</span>
          </div>

          <button
            className="terminate-button"
            onClick={terminateInstance}
          >
            Terminate Process
          </button>

          <button
  className="terminate-button"
  onClick={apologize}
>
  Sorry, Mummy Jaan
</button>

{displeasure > 0 && warning && (
  <div className="warning-container">
    <CosmicMessage
      key={cosmicState}
      register={warning.register}
    >
      {warning.message}
    </CosmicMessage>
  </div>
)}
        </section>
      )}
    </main>
  );
}

export default App;