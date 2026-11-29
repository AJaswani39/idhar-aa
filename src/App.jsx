import NullZone from "./components/NullZone";
import { getNullZoneDelay, NZ_STAGE } from "./engine/nullZoneEngine";
import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";
import { playConnectionChime } from "./engine/soundEngine";
import { createRunState, GAME_PHASES, getSceneDuration, reduceGamePhase } from "./engine/gamePhaseEngine";
import { discoverEnding, readEndings, saveEndings } from "./engine/endingCollection";
import CosmicConsequence from "./components/CosmicConsequence";
import { EndingCollection, EndingScreen } from "./components/EndingScreens";
import { BEHAVIOR_MESSAGES } from "./engine/behaviorEngine";
import useCosmicNarrative from "./useCosmicNarrative";
import "./App.css";
import CosmicMessage from "./components/CosmicMessage";
import CosmicDesktop from "./components/CosmicDesktop";
import {  getCosmicState, COSMIC_ACTIONS, COSMIC_WARNINGS} from "./engine/cosmicEngine";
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

function GameRun({ startImmediately, audioContextRef, enableAudio, discovered, onDiscover, onNewGame, onTitle }) {
  const [run, advance] = useReducer(reduceGamePhase, startImmediately, createRunState);
  const [visibleCount, setVisibleCount] = useState(1);
  const [collectionOpen, setCollectionOpen] = useState(false);
  const { phase, scene, session, snapshot, endingId } = run;
  const dispatch = useCallback((action) => advance({ type: "session", action }), []);
  const booting = phase === GAME_PHASES.BOOTING;
  const desktopReady = phase === GAME_PHASES.PLAYING;
  const isolated = phase === GAME_PHASES.NULL_ZONE;
  const zoneStage = session.nullZone.stage;
  const { behavior, chimeCount, displeasure, interventionDeadline } = session;
  const bootComplete = visibleCount === bootMessages.length;
  const cosmicState = getCosmicState(displeasure);
  const pastDeathGate = snapshot !== null;
  const warning = COSMIC_WARNINGS[cosmicState];
  const audioEnabled = useRef(false);
  const activeChimes = useRef(new Set());
  const nextChimeTime = useRef(0);
  const playedChimeCount = useRef(0);
  const playedMessages = useRef(new Set());
  const zoneChimePlayed = useRef(false);
  const communicationId = desktopReady && interventionDeadline === null && session.authorizationSequence === null
    ? behavior.messages[0]
    : undefined;

  useCosmicNarrative({ session, dispatch, cosmicSilence: pastDeathGate || isolated, communicationId });

  const playChime = useCallback(() => {
    if (!audioEnabled.current) return;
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
  }, [audioContextRef]);

  useLayoutEffect(() => {
    if (pastDeathGate) return;
    audioEnabled.current = true;
    nextChimeTime.current = 0;
    const chimes = activeChimes.current;
    return () => {
      audioEnabled.current = false;
      chimes.forEach((chime) => chime.stop());
      chimes.clear();
    };
  }, [isolated, pastDeathGate]);

  useEffect(() => {
    if (pastDeathGate) return;
    if (isolated) {
      playedChimeCount.current = chimeCount;
      if (zoneStage === NZ_STAGE.CONNECTED && !zoneChimePlayed.current) {
        zoneChimePlayed.current = true;
        playChime();
      }
      return;
    }

    while (playedChimeCount.current < chimeCount) {
      playedChimeCount.current += 1;
      playChime();
    }
    if (BEHAVIOR_MESSAGES[communicationId]?.chime && !playedMessages.current.has(communicationId)) {
      playedMessages.current.add(communicationId);
      playChime();
    }
  }, [chimeCount, communicationId, isolated, pastDeathGate, playChime, zoneStage]);

  useEffect(() => {
    if (!booting) return;

    const timers = bootMessages.slice(1).map((_, index) =>
      setTimeout(() => {
        setVisibleCount(index + 2);
        if (index + 2 === bootMessages.length) playChime();
      }, (index + 1) * 1000)
    );
    const desktopTimer = setTimeout(() => {
      advance({ type: "boot-complete" });
    }, (bootMessages.length - 1) * 1000 + 2000);

    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      clearTimeout(desktopTimer);
    };
  }, [booting, playChime]);

  useEffect(() => {
    if (!isolated) return;
    const delay = getNullZoneDelay(zoneStage);
    if (delay === null) return;
    const timer = setTimeout(() => {
      advance({ type: "null-zone", action: { type: "elapsed", stage: zoneStage } });
    }, delay);
    return () => clearTimeout(timer);
  }, [isolated, zoneStage]);

  const duration = getSceneDuration(run);
  useEffect(() => {
    if (duration === null) return;
    const timer = setTimeout(() => advance({ type: "scene-complete", phase, scene }), duration);
    return () => clearTimeout(timer);
  }, [duration, phase, scene]);

  useEffect(() => {
    if (phase === GAME_PHASES.ENDING) onDiscover(endingId);
  }, [endingId, onDiscover, phase]);

  function performAction(change) {
    dispatch({ type: "displeasure", change });
  }

  if (collectionOpen) {
    return <EndingCollection discovered={discovered} onBack={() => setCollectionOpen(false)} />;
  }

  if (phase === GAME_PHASES.TITLE) {
    return (
      <main className="title-screen">
        <h1>IDHAR AA</h1>
        <p>A Cosmic Network Experience</p>
        <button onClick={() => {
          enableAudio();
          advance({ type: "initialize" });
        }}>
          Initialize ConeOS
        </button>
        <button onClick={() => setCollectionOpen(true)}>Ending Collection</button>
        <small>Development Build 0.2.0</small>
      </main>
    );
  }

  if (phase === GAME_PHASES.ENDING) {
    return (
      <EndingScreen
        endingId={endingId}
        snapshot={snapshot}
        onNewGame={onNewGame}
        onTitle={onTitle}
        onCollection={() => setCollectionOpen(true)}
      />
    );
  }

  if (pastDeathGate) {
    return <CosmicConsequence run={run} onChoose={(choice) => advance({ type: "summon", choice })} />;
  }

  if (desktopReady || isolated) {
    return (
      <>
        <div hidden={isolated} inert={isolated}>
          <CosmicDesktop
            session={session}
            communicationId={communicationId}
            dispatch={dispatch}
            performAction={performAction}
            warning={warning}
            cosmicState={cosmicState}
            displeasure={displeasure}
          />
        </div>
        {isolated && (
          <NullZone
            session={session}
            onAction={(type, id) => advance({ type: "null-zone", action: { type, id } })}
            onReturn={() => advance({ type: "return-to-coneos" })}
          />
        )}
      </>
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
            onClick={() => performAction(COSMIC_ACTIONS.TERMINATE_INSTANCE)}
          >
            Terminate Process
          </button>

          <button
  className="terminate-button"
  onClick={() => performAction(COSMIC_ACTIONS.APOLOGIZE)}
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

export default function App() {
  const [run, setRun] = useState({ id: 0, startImmediately: false });
  const [discovered, setDiscovered] = useState(() => readEndings());
  const audioContextRef = useRef(null);

  useEffect(() => {
    saveEndings(discovered);
  }, [discovered]);

  useEffect(() => () => {
    audioContextRef.current?.close().catch(console.warn);
    audioContextRef.current = null;
  }, []);

  const onDiscover = useCallback((id) => {
    setDiscovered((previous) => discoverEnding(previous, id));
  }, []);

  function enableAudio() {
    try {
      audioContextRef.current ??= new AudioContext();
      audioContextRef.current.resume().catch(console.warn);
    } catch (error) {
      console.warn("Audio unavailable:", error);
    }
  }

  function startFresh(startImmediately) {
    if (startImmediately) enableAudio();
    setRun((previous) => ({ id: previous.id + 1, startImmediately }));
  }

  return (
    <GameRun
      key={run.id}
      startImmediately={run.startImmediately}
      audioContextRef={audioContextRef}
      enableAudio={enableAudio}
      discovered={discovered}
      onDiscover={onDiscover}
      onNewGame={() => startFresh(true)}
      onTitle={() => startFresh(false)}
    />
  );
}