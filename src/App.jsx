import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";
import { playConnectionChime } from "./engine/soundEngine";
import {
  createCosmicSession,
  reduceCosmicSession,
} from "./engine/cosmicEventEngine";
import { BEHAVIOR_MESSAGES } from "./engine/behaviorEngine";
import useCosmicNarrative from "./useCosmicNarrative";
import "./App.css";
import CosmicMessage from "./components/CosmicMessage";
import CosmicDesktop from "./components/CosmicDesktop";
import {  getCosmicState, COSMIC_ACTIONS, COSMIC_WARNINGS, COSMIC_STATES} from "./engine/cosmicEngine";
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
  const [session, dispatch] = useReducer(reduceCosmicSession, undefined, createCosmicSession);
  const { behavior, chimeCount, displeasure, interventionDeadline } = session;
  const [started, setStarted] = useState(false);
  const [desktopReady, setDesktopReady] = useState(false);
  const [showVengeance, setShowVengeance] = useState(false);
  const bootComplete = visibleCount === bootMessages.length;
  const cosmicState = getCosmicState(displeasure);
  const cosmicSilence = cosmicState === COSMIC_STATES.COSMIC_SILENCE;
  const warning = COSMIC_WARNINGS[cosmicState];
  const audioContextRef = useRef(null);
  const activeChimes = useRef(new Set());
  const nextChimeTime = useRef(0);
  const playedChimeCount = useRef(0);
  const playedMessages = useRef(new Set());
  const communicationId = desktopReady && interventionDeadline === null && session.authorizationSequence === null
    ? behavior.messages[0]
    : undefined;

  useCosmicNarrative({ session, dispatch, cosmicSilence, communicationId });

  const playChime = useCallback(() => {
    const chimes = activeChimes.current;
    const chime = playConnectionChime(
      audioContextRef.current,
      nextChimeTime.current,
      () => chimes.delete(chime)
    );
    if (chime) {
      chimes.add(chime);
      nextChimeTime.current = chime.endTime;
    }
  }, []);

  useLayoutEffect(() => {
    if (cosmicSilence) return;
    const chimes = activeChimes.current;
    return () => {
      chimes.forEach((chime) => chime.stop());
      chimes.clear();
    };
  }, [cosmicSilence]);

  useEffect(() => {
    if (cosmicSilence) return;

    while (playedChimeCount.current < chimeCount) {
      playedChimeCount.current += 1;
      playChime();
    }
    if (BEHAVIOR_MESSAGES[communicationId]?.chime && !playedMessages.current.has(communicationId)) {
      playedMessages.current.add(communicationId);
      playChime();
    }
  }, [chimeCount, communicationId, cosmicSilence, playChime]);

  useEffect(() => {
  if (!started || cosmicSilence) return;

  const timers = bootMessages.slice(1).map((_, index) =>
    setTimeout(() => {
      setVisibleCount(index + 2);

      if (index + 2 === bootMessages.length) {
        playChime();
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
}, [cosmicSilence, playChime, started]);


  useEffect(() => {
    if (!cosmicSilence) return;

    const timer = setTimeout(() => {
      setShowVengeance(true);
    }, 5000);

    return () => clearTimeout(timer);
  }, [cosmicSilence]);

  function performAction(action) {
  dispatch({ type: "displeasure", change: action });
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
        <small> Development Build 0.1.2 </small>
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
      session={session}
      communicationId={communicationId}
      dispatch={dispatch}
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