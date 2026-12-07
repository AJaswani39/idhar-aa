import { ChapterVConclusion } from "./components/ChapterV";
import { CHAPTER_V_CONCLUSION, CHAPTER_V_QUESTIONS, INSTANCE_ZERO_GREETING } from "./engine/chapterVEngine";
import OperatorOrientation from "./components/OperatorOrientation";
import ContextHint from "./components/ContextHint";
import { readOrientation, saveOrientation } from "./engine/tutorialEngine";
import NullZone from "./components/NullZone";
import { getNullZoneDelay, NULL_ZONE_CALL, NZ_STAGE } from "./engine/nullZoneEngine";
import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState, useSyncExternalStore } from "react";
import { DREAD_SCENES } from "./engine/dreadEngine";
import { AUDIO_CONTEXT } from "./engine/cosmicHarmonicRegistry";
import { selectGameplayCue } from "./engine/harmonicNarrative";
import { createAudioMixer, DEFAULT_MIX } from "./engine/audioMixer";
import { dangerTempo } from "./engine/dangerSoundtrack";
import { createMusicPlayer, harmonicInterruption } from "./engine/musicPlayer";
import { createCommunication } from "./engine/communicationEngine";
import AudioControls from "./components/AudioControls";
import { createCosmicAudioPlayer, playCosmicCue } from "./engine/soundEngine";
import { createRunState, GAME_PHASES, getFailsafeFrame, getRunAudioContext, getSceneDuration, reduceGamePhase } from "./engine/gamePhaseEngine";
import { discoverEnding, readEndings, saveEndings } from "./engine/endingCollection";
import FailsafeScene from "./components/FailsafeScene";
import CosmicConsequence from "./components/CosmicConsequence";
import { EndingCollection, EndingScreen } from "./components/EndingScreens";
import useCosmicNarrative from "./useCosmicNarrative";
import "./App.css";
import CosmicMessage from "./components/CosmicMessage";
import CosmicDesktop from "./components/CosmicDesktop";
import {  getCosmicState, COSMIC_ACTIONS, COSMIC_WARNINGS} from "./engine/cosmicEngine";
const musicGreeting = createCommunication("conetunes-greeting", "kya sun rahe ho, betu?", "recognition", "betu");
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

function GameRun({ startImmediately, audioContextRef, enableAudio, mix, onMusicVolume, audioControls, discovered, onDiscover, onNewGame, onTitle, onOrientation, preferences, onHintDismiss, onHintsChange }) {
  const [run, advance] = useReducer(reduceGamePhase, startImmediately, createRunState);
  const [visibleCount, setVisibleCount] = useState(1);
  const [collectionOpen, setCollectionOpen] = useState(false);
  const [newGameOptions, setNewGameOptions] = useState(false);
  const { phase, scene, session, snapshot, endingId, dreadScene, failsafeScene } = run;
  const dispatch = useCallback((action) => advance({ type: "session", action }), []);
  const booting = phase === GAME_PHASES.BOOTING;
  const desktopReady = phase === GAME_PHASES.PLAYING;
  const conclusion = phase === GAME_PHASES.CHAPTER_V_CONCLUSION;
  const conclusionCommunication = conclusion ? CHAPTER_V_CONCLUSION[scene].communication : undefined;
  const failsafeActive = phase === GAME_PHASES.FAILSAFE;
  const failsafeFrame = failsafeActive ? getFailsafeFrame(run) : null;
  const dreadActive = phase === GAME_PHASES.DREAD;
  const isolated = phase === GAME_PHASES.NULL_ZONE;
  const zoneStage = session.nullZone.stage;
  const { behavior, chimeCount, displeasure, interventionDeadline } = session;
  const bootComplete = visibleCount === bootMessages.length;
  const cosmicState = getCosmicState(displeasure);
  const pastDeathGate = snapshot !== null;
  const warning = COSMIC_WARNINGS[cosmicState];
  const audioMode = getRunAudioContext(run);
  const [mixer] = useState(createAudioMixer);
  const [audioPlayer] = useState(() => createCosmicAudioPlayer({ mixer }));
  const [music] = useState(() => createMusicPlayer({ mixer, enableAudio, cancelAudio: audioPlayer.cancel }));
  const heardMusic = useSyncExternalStore(music.subscribe, () => music.getSnapshot().playing);
  const greetingSeen = useRef(false);
  const [greetingOpen, setGreetingOpen] = useState(false);
  const playedChimeCount = useRef(0);
  const focusBeforeDread = useRef(null);
  const dreadOverlay = useRef(null);
  const majorEvent = session.authorizationSequence !== null || session.interventionDeadline !== null;
  const uiSuspended = isolated || dreadActive || failsafeActive || conclusion;
  const communicationId = desktopReady && !session.renderer.active && interventionDeadline === null && session.authorizationSequence === null
    ? behavior.messages[0]
    : undefined;

  useCosmicNarrative({ session, dispatch, cosmicSilence: pastDeathGate || uiSuspended, communicationId });

  const playCue = useCallback((signature, event, dialogue = false) => {
    const key = event ?? signature;
    const onAccepted = audioMode === AUDIO_CONTEXT.GAMEPLAY && desktopReady ? (entry) => {
      const interruption = harmonicInterruption(entry);
      music.interrupt(key, interruption);
      if (interruption !== "HOLD") return () => music.release(key);
      const sounding = Symbol(key);
      music.interrupt(sounding, "PAUSE");
      return () => music.release(sounding);
    } : undefined;
    return playCosmicCue(audioPlayer, audioContextRef.current, signature, event, onAccepted, dialogue);
  }, [audioContextRef, audioPlayer, audioMode, desktopReady, music]);

  useLayoutEffect(() => () => {
    music.dispose();
    audioPlayer.dispose();
    mixer.dispose();
  }, [audioPlayer, mixer, music]);

  useLayoutEffect(() => {
    mixer.setMix(mix);
    audioPlayer.setMix(1, mix.muted);
  }, [audioPlayer, mixer, mix]);

  useLayoutEffect(() => {
    if (audioMode === AUDIO_CONTEXT.SILENT) music.interrupt("phase", "SILENCE");
    else if (!desktopReady || audioMode !== AUDIO_CONTEXT.GAMEPLAY) {
      music.requiresPlay();
      music.interrupt("phase", "PAUSE");
    } else music.release("phase");
    audioPlayer.setMode(audioMode);
  }, [audioMode, audioPlayer, desktopReady, music]);

  useLayoutEffect(() => {
    if (desktopReady && audioMode === AUDIO_CONTEXT.GAMEPLAY && !pastDeathGate) {
      music.setDangerTempo(dangerTempo(displeasure));
    }
  }, [audioMode, desktopReady, displeasure, music, pastDeathGate]);

  useEffect(() => { music.setLibrary(session); }, [music, session]);

  useLayoutEffect(() => {
    if (!behavior.messages.includes("sealed-directive")) music.release("sealed-directive");
  }, [behavior.messages, music]);

  useLayoutEffect(() => {
    if (dreadActive || failsafeActive) {
      dreadOverlay.current?.focus();
    } else if (focusBeforeDread.current) {
      if (desktopReady) {
        const target = focusBeforeDread.current;
        if (target.isConnected && !target.disabled) target.focus();
        else document.querySelector(".window-close")?.focus();
      }
      focusBeforeDread.current = null;
    }
  }, [desktopReady, dreadActive, failsafeActive]);

  const investigateAfterIsolation = useCallback((target) => {
    focusBeforeDread.current = target;
    dispatch({ type: "post-isolation-investigate" });
  }, [dispatch]);

  const onRendererAction = useCallback((type, target) => {
    if (target) focusBeforeDread.current = target;
    advance({ type });
  }, []);

  const answerDiagnostic = useCallback((action, target) => {
    focusBeforeDread.current = target;
    dispatch(action);
  }, [dispatch]);

  const playDiagnostic = useCallback((id) => {
    audioPlayer.play(audioContextRef.current, id, { diagnostic: true });
  }, [audioContextRef, audioPlayer]);

  const failsafeCue = failsafeFrame?.playHarmonic ? failsafeFrame.communication : null;
  const failsafeHarmonic = failsafeCue?.harmonic;
  const failsafeEvent = failsafeCue?.eventId;
  const gameplayCue = desktopReady ? selectGameplayCue(session, communicationId) : null;
  const { conversationStarted, pendingQuestion, answered, relationship } = session.chapterV;
  const chapterCall = desktopReady && conversationStarted && !relationship.decision
    ? pendingQuestion ? CHAPTER_V_QUESTIONS.find(({ id }) => id === pendingQuestion)?.response
      : answered.length === 0 ? INSTANCE_ZERO_GREETING : null
    : null;
  const dialogue = chapterCall && !communicationId && (!gameplayCue || gameplayCue.event === "post-isolation-assessment");
  const cueId = dialogue ? chapterCall.harmonic : gameplayCue?.id;
  const cueEvent = dialogue ? chapterCall.eventId : gameplayCue?.event;
  const conclusionCue = conclusionCommunication?.harmonic;
  const conclusionEvent = conclusionCommunication?.eventId;

  useEffect(() => {
    if (audioMode === AUDIO_CONTEXT.CINEMATIC && conclusionCue) {
      playCue(conclusionCue, conclusionEvent);
    } else if (audioMode === AUDIO_CONTEXT.FAILSAFE && failsafeHarmonic) {
      playCue(failsafeHarmonic, failsafeEvent);
    } else if (audioMode === AUDIO_CONTEXT.PRELUDE) {
      playCue("VOID_PRELUDE");
    } else if (audioMode === AUDIO_CONTEXT.RENDERER) {
      playCue("ANOMALOUS_CONNECTION");
    } else if (audioMode === AUDIO_CONTEXT.MANIFESTATION && zoneStage === NZ_STAGE.CONNECTED) {
      playCue(NULL_ZONE_CALL.harmonic, NULL_ZONE_CALL.eventId);
    }

    if (audioMode !== AUDIO_CONTEXT.GAMEPLAY) {
      playedChimeCount.current = chimeCount;
      return;
    }

    while (playedChimeCount.current < chimeCount) {
      playedChimeCount.current += 1;
      playCue("NORMAL_CONNECTION", `connection-${playedChimeCount.current}`);
    }
    if (cueId) playCue(cueId, cueEvent, Boolean(dialogue));
  }, [audioMode, chimeCount, conclusionCue, conclusionEvent, cueEvent, cueId, dialogue, failsafeEvent, failsafeHarmonic, playCue, zoneStage]);

  useEffect(() => {
    if (!booting) return;

    const timers = bootMessages.slice(1).map((_, index) =>
      setTimeout(() => {
        setVisibleCount(index + 2);
        if (index + 2 === bootMessages.length) playCue("NORMAL_CONNECTION", "boot-connection");
      }, (index + 1) * 1000)
    );
    const desktopTimer = setTimeout(() => {
      advance({ type: "boot-complete" });
    }, (bootMessages.length - 1) * 1000 + 2000);

    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      clearTimeout(desktopTimer);
    };
  }, [booting, playCue]);

  useEffect(() => {
    if (!isolated) return;
    const delay = getNullZoneDelay(zoneStage);
    if (delay === null) return;
    const timer = setTimeout(() => {
      advance({ type: "null-zone", action: { type: "elapsed", stage: zoneStage } });
    }, delay);
    return () => clearTimeout(timer);
  }, [isolated, zoneStage]);

  const greetingEligible = desktopReady && audioMode === AUDIO_CONTEXT.GAMEPLAY && !collectionOpen &&
    !communicationId && !cueId && !(displeasure > 0 && warning);
  const showGreeting = greetingEligible && greetingOpen;
  const dismissGreeting = useCallback(() => setGreetingOpen(false), []);

  useEffect(() => {
    if (!greetingEligible || !heardMusic || greetingSeen.current) return;
    const timer = setTimeout(() => {
      const playback = music.getSnapshot();
      if (!playback.playing || !playback.manualStart || playback.mode || greetingSeen.current) return;
      if (!playCue(musicGreeting.harmonic, musicGreeting.eventId)) return;
      greetingSeen.current = true;
      setGreetingOpen(true);
    }, 3000);
    return () => clearTimeout(timer);
  }, [greetingEligible, heardMusic, music, playCue]);

  useEffect(() => {
    if (!greetingOpen) return;
    if (!greetingEligible) {
      const timer = setTimeout(dismissGreeting, 0);
      return () => clearTimeout(timer);
    }
    music.interrupt("greeting-display", "DUCK");
    const timer = setTimeout(dismissGreeting, 4000);
    return () => {
      clearTimeout(timer);
      music.release("greeting-display");
    };
  }, [dismissGreeting, greetingEligible, greetingOpen, music]);

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    window.render_game_to_text = () => {
      const playback = music.getSnapshot();
      return JSON.stringify({
        phase, chapter: session.story.chapter, zoneStage, communication: showGreeting ? musicGreeting.content : communicationId,
        audioMode, track: playback.track?.title, playing: playback.playing, position: playback.position,
        interruption: playback.mode, initiator: playback.initiator,
      });
    };
    return () => { delete window.render_game_to_text; };
  }, [audioMode, communicationId, music, phase, session.story.chapter, showGreeting, zoneStage]);

  const duration = getSceneDuration(run);
  useEffect(() => {
    if (duration === null) return;
    const timer = setTimeout(() => advance({ type: "scene-complete", phase, scene, dreadScene, failsafeScene }), duration);
    return () => clearTimeout(timer);
  }, [dreadScene, duration, failsafeScene, phase, scene]);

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
        {newGameOptions ? (
          <section className="orientation-title-options" aria-label="First-time orientation">
            <button onClick={onOrientation}>Complete Operator Orientation (Recommended)</button>
            <button onClick={onNewGame}>Skip Orientation</button>
            <button onClick={() => setNewGameOptions(false)}>Back</button>
          </section>
        ) : (
          <>
            <button onClick={() => preferences.outcome ? onNewGame() : setNewGameOptions(true)}>New Game</button>
            <button onClick={onOrientation}>Operator Orientation</button>
            <button onClick={() => setCollectionOpen(true)}>Ending Collection</button>
          </>
        )}
        <label><input type="checkbox" checked={preferences.hints} onChange={(event) => onHintsChange(event.target.checked)} /> Contextual hints</label>
        {audioControls}
        <small>Development Build 0.3.0</small>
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

  if (desktopReady || isolated || dreadActive || failsafeActive || conclusion) {
    const frame = dreadActive ? DREAD_SCENES[dreadScene][scene] : null;
    return (
      <>
        <div hidden={uiSuspended} inert={uiSuspended}>
          <CosmicDesktop
            session={session}
            audioControls={audioControls}
            preferences={preferences}
            onHintDismiss={onHintDismiss}
            music={music}
            mix={mix}
            onMusicVolume={onMusicVolume}
            musicCommunication={showGreeting ? musicGreeting : null}
            onDismissMusicCommunication={dismissGreeting}
            anticipationEnabled={desktopReady && !majorEvent}
            onPostIsolationInvestigate={investigateAfterIsolation}
            onRendererAction={onRendererAction}
            onChapterV={(action) => advance({ type: "chapter-v", action })}
            chapterBlocked={majorEvent || session.renderer.active}
            onDiagnosticPlay={playDiagnostic}
            onDiagnosticAnswer={answerDiagnostic}
            onDiagnosticStop={audioPlayer.cancel}
            communicationId={communicationId}
            dispatch={dispatch}
            performAction={performAction}
            warning={warning}
            cosmicState={cosmicState}
            displeasure={displeasure}
          />
        </div>
        {conclusion && <ChapterVConclusion scene={scene} audioControls={audioControls}
          onReturn={() => advance({ type: "return-from-chapter-v" })} />}
        {failsafeFrame && (
          <FailsafeScene frame={failsafeFrame} sceneType={failsafeScene}
            focusRef={dreadOverlay} onAcknowledge={() => onRendererAction("acknowledge-live-warning")} />
        )}
        {frame && (
          <section className={`dread-screen dread-screen--${dreadScene}`} ref={dreadOverlay} tabIndex={-1} aria-label="ConeOS display">
            <div aria-live="polite" aria-atomic="true">
              {frame.errors && frame.errors.map((line) => <p key={line}>{line}</p>)}
              {frame.communication && <CosmicMessage communication={frame.communication} />}
            </div>
          </section>
        )}
        {isolated && (
          <NullZone
            session={session}
            audioControls={audioControls}
            contextHint={<ContextHint id="isolation" preferences={preferences} onDismiss={onHintDismiss} />}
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
      {audioControls}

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
    <CosmicMessage key={cosmicState} communication={warning} />
  </div>
)}
        </section>
      )}
    </main>
  );
}

export default function App() {
  const [run, setRun] = useState({ id: 0, startImmediately: false });
  const [mix, setMix] = useState(DEFAULT_MIX);
  const [orientation, setOrientation] = useState(false);
  const [preferences, setPreferences] = useState(readOrientation);
  const [discovered, setDiscovered] = useState(() => readEndings());
  const audioContextRef = useRef(null);

  useEffect(() => {
    saveOrientation(preferences);
  }, [preferences]);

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

  const enableAudio = useCallback(async () => {
    try {
      audioContextRef.current ??= new AudioContext();
      await audioContextRef.current.resume();
      return audioContextRef.current;
    } catch (error) {
      console.warn("Audio unavailable:", error);
    }
  }, []);

  function startFresh(startImmediately) {
    setOrientation(false);
    if (startImmediately) enableAudio();
    setRun((previous) => ({ id: previous.id + 1, startImmediately }));
  }

  const audioControls = <AudioControls mix={mix} onChange={setMix} />;
  const onMusicVolume = (music, muted) => setMix((current) => ({
    ...current, music: music ?? current.music, muted: muted ?? current.muted,
  }));

  function skipOrientation() {
    setPreferences((current) => current.outcome ? current : { ...current, outcome: "skipped" });
    startFresh(true);
  }

  if (orientation) {
    return <OperatorOrientation mix={mix} audioControls={audioControls} onMusicVolume={onMusicVolume}
      enableAudio={enableAudio} onSkip={skipOrientation} onComplete={startFresh}
      onRecordCompletion={() => setPreferences((current) => ({ ...current, outcome: "completed" }))}
      onTitle={() => startFresh(false)} />;
  }

  return (
    <GameRun
      key={run.id}
      startImmediately={run.startImmediately}
      audioContextRef={audioContextRef}
      enableAudio={enableAudio}
      mix={mix}
      onMusicVolume={onMusicVolume}
      audioControls={audioControls}
      discovered={discovered}
      onDiscover={onDiscover}
      preferences={preferences}
      onHintsChange={(hints) => setPreferences((current) => ({ ...current, hints }))}
      onHintDismiss={(id) => setPreferences((current) => current.viewed.includes(id) ? current :
        { ...current, viewed: [...current.viewed, id] })}
      onOrientation={() => {
        void enableAudio();
        setOrientation(true);
      }}
      onNewGame={skipOrientation}
      onTitle={() => startFresh(false)}
    />
  );
}