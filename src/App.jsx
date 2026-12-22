import { projectMemorySignals } from "./engine/memory/memoryExtractor";
import { useSocialSession } from "./components/useSocialSession";
import { contextFromRun } from "./coneverse/knowledge";
import IntelligenceSettings from "./components/IntelligenceSettings";
import { StandbyScreen } from "./components/CosmicUtilities";
import { contaminationLevel, cosmicTimeText } from "./engine/cosmicTime";
import { createPresenceAudio } from "./engine/presenceAudio";
import { presenceBlocked, presenceCommunication } from "./engine/presenceEngine";
import { corruptionProfile } from "./engine/tritoneCorruption";
import { HorrorNotice, HorrorPresentation, HorrorSettings } from "./components/HorrorIntrusion";
import { HORROR_EVENTS, readHorrorSettings, saveHorrorSettings } from "./engine/horrorDirector";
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
import { accessFor, referenceSampleAllowed } from "./engine/intranet";
import { selectSystemView } from "./engine/systemServices";
import { SystemPanel } from "./components/SystemServices";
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

function GameRun({ startImmediately, firmware, onFirmware, audioContextRef, enableAudio, mix, onMusicVolume, audioControls, discovered, onDiscover, onNewGame, onTitle, onOrientation, preferences, onHintDismiss, onHintsChange, horrorSettings, setHorrorSettings }) {
  const [run, advance] = useReducer(reduceGamePhase, { startImmediately, firmware }, (initial) => {
    const state = createRunState(initial.startImmediately);
    return initial.firmware ? { ...state, system: { ...state.system, firmware: initial.firmware } } : state;
  });
  const [visibleCount, setVisibleCount] = useState(1);
  const [collectionOpen, setCollectionOpen] = useState(false);
  const [newGameOptions, setNewGameOptions] = useState(false);
  const { phase, scene, session, snapshot, endingId, dreadScene, failsafeScene, horror, presence, contamination, system } = run;
  useEffect(() => { onFirmware(system.firmware); }, [onFirmware, system.firmware]);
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
  const [presenceAudio] = useState(() => createPresenceAudio(mixer));
  const [presenceVoice] = useState(() => createCosmicAudioPlayer({ mixer }));
  const [referenceVoice] = useState(() => createCosmicAudioPlayer({ preview: true, mixer }));
  const [audioPlayer] = useState(() => createCosmicAudioPlayer({ mixer }));
  const [music] = useState(() => createMusicPlayer({ mixer, enableAudio, cancelAudio: audioPlayer.cancel }));
  const appRef = useRef(null);
  const lastPointerActivity = useRef(-Infinity);
  const scopedHorrorPause = useRef(false);
  const horrorInput = useCallback(() => {
    const playback = music.getSnapshot();
    return { now: performance.now(), settings: horrorSettings, roll: Math.random(), presenceRoll: Math.random(), presenceVariation: Math.random(), app: appRef.current, hidden: document.hidden,
      adaptive: playback.initiator === "Instance 0" && playback.playing, pursuitStarted: playback.pursuitStarted,
      musicBusy: playback.playing || playback.wantsPlay || Boolean(playback.initiator), communication: playback.interruptionActive };
  }, [horrorSettings, music]);
  const dispatch = useCallback((action) => advance({ type: "session", action, horrorInput: horrorInput() }), [horrorInput]);
  const onPresenceAction = useCallback((signal) => {
    const input = horrorInput();
    advance({ type: "presence-action", signal, input: { ...input, roll: input.presenceRoll } });
  }, [horrorInput]);
  const onAppChange = useCallback((app) => {
    const previous = appRef.current;
    if (app !== "browser") referenceVoice.cancel();
    appRef.current = app;
    if (app || previous) advance({ type: "horror-window", app });
    if (!app && previous === "files") advance({ type: "horror-check", signal: "close-files", input: horrorInput() });
    onPresenceAction(`app:${app ?? "desktop"}`);
  }, [horrorInput, onPresenceAction, referenceVoice]);
  const activeHorror = desktopReady ? horror.active : null;
  const horrorEvent = activeHorror ? HORROR_EVENTS[activeHorror.id] : null;
  const horrorFrame = horrorEvent?.frames[activeHorror.frame];
  const fullHorror = Boolean(horrorEvent && !["window", "phantom", "stillness", "reprise"].includes(horrorEvent.presentation));
  const horrorPauses = Boolean(horrorEvent && !["phantom", "reprise"].includes(horrorEvent.presentation));
  const horrorCue = horrorFrame?.harmonic;
  const horrorEventKey = horrorCue ? `intrusion-${activeHorror.serial}-${activeHorror.frame}` : null;
  const corruption = useSyncExternalStore(music.subscribe, () => music.getSnapshot().corruption ?? 0);
  const profile = corruptionProfile(horrorSettings);
  const heardMusic = useSyncExternalStore(music.subscribe, () => music.getSnapshot().playing);
  useEffect(() => {
    let lastStage;
    let wasPlaying;
    function reportPursuit() {
      const playback = music.getSnapshot();
      const stage = playback.initiator === "Instance 0" && playback.pursuitStarted
        ? playback.pursuitTempo ?? undefined : null;
      const playing = stage != null && playback.playing;
      if (stage === lastStage && playing === wasPlaying) return;
      lastStage = stage;
      wasPlaying = playing;
      advance({ type: "system-audio", stage, playing, now: performance.now() });
    }
    const unsubscribe = music.subscribe(reportPursuit);
    reportPursuit();
    return unsubscribe;
  }, [music]);
  const soundtrackActive = useSyncExternalStore(music.subscribe, () => {
    const state = music.getSnapshot();
    return state.track?.id === "tritonefinity" && (state.playing || state.wantsPlay || state.position > 0);
  });
  const greetingSeen = useRef(false);
  const [greetingOpen, setGreetingOpen] = useState(false);
  const playedChimeCount = useRef(0);
  const focusBeforeDread = useRef(null);
  const dreadOverlay = useRef(null);
  const majorEvent = session.authorizationSequence !== null || session.interventionDeadline !== null;
  const uiSuspended = Boolean(system.panel) || isolated || dreadActive || failsafeActive || conclusion;
  const communicationId = desktopReady && !system.panel && !horrorPauses && !session.renderer.active && interventionDeadline === null && session.authorizationSequence === null
    ? behavior.messages[0]
    : undefined;

  const audioClaimed = useSyncExternalStore(music.subscribe, () => {
    const playback = music.getSnapshot();
    return playback.interruptionActive || playback.initiator === "Instance 0";
  });
  const blockedPresence = presenceBlocked(run) ?? (audioClaimed ? "audio priority" : null);
  const activePresence = blockedPresence ? null : presence.active;
  const presenceFrame = activePresence?.frames[activePresence.frame];
  const screensaver = presenceFrame?.screensaver;
  const presenceMessage = presenceCommunication(activePresence);
  const presenceCue = presenceMessage?.harmonic ?? (horrorSettings.atmosphericAudio ? presenceFrame?.harmonic : null);
  const presenceKey = presenceCue ? `presence-${activePresence.serial}-${activePresence.frame}` : null;

  useCosmicNarrative({ session, dispatch, cosmicSilence: pastDeathGate || isolated || dreadActive || failsafeActive || conclusion || fullHorror,
    workstationInactive: Boolean(system.panel), communicationId });

  const playCue = useCallback((signature, event, dialogue = false) => {
    const key = event ?? signature;
    const onAccepted = audioMode === AUDIO_CONTEXT.GAMEPLAY && desktopReady ? (entry) => {
      presenceAudio.stop();
      presenceVoice.cancel();
      referenceVoice.cancel();
      mixer.setPresenceMusic(1);
      const interruption = harmonicInterruption(entry);
      music.interrupt(key, interruption);
      if (interruption !== "HOLD") return () => music.release(key);
      const sounding = Symbol(key);
      music.interrupt(sounding, "PAUSE");
      return () => music.release(sounding);
    } : undefined;
    return playCosmicCue(audioPlayer, audioContextRef.current, signature, event, onAccepted, dialogue);
  }, [audioContextRef, audioPlayer, audioMode, desktopReady, mixer, music, presenceAudio, presenceVoice, referenceVoice]);

  useLayoutEffect(() => () => {
    music.dispose();
    audioPlayer.dispose();
    presenceAudio.stop();
    presenceVoice.dispose();
    referenceVoice.dispose();
    mixer.dispose();
  }, [audioPlayer, mixer, music, presenceAudio, presenceVoice, referenceVoice]);

  useLayoutEffect(() => {
    mixer.setMix(mix);
    audioPlayer.setMix(1, mix.muted);
    presenceVoice.setMix(1, mix.muted);
  }, [audioPlayer, mixer, mix, presenceVoice]);

  const presenceMusic = horrorSettings.atmosphericAudio ? presenceFrame?.music ?? 1 : 1;
  const presenceTexture = horrorSettings.atmosphericAudio && !mix.muted && !presenceCue ? presenceFrame?.texture : undefined;
  const presenceLevel = presenceFrame?.ambient ?? 0;
  useLayoutEffect(() => {
    mixer.setPresenceMusic(presenceMusic);
    presenceAudio.update(audioContextRef.current, presenceTexture, presenceLevel);
  }, [audioContextRef, mixer, presenceAudio, presenceLevel, presenceMusic, presenceTexture]);

  useLayoutEffect(() => {
    presenceVoice.setMode(activePresence ? AUDIO_CONTEXT.PRESENCE : AUDIO_CONTEXT.SILENT);
    if (presenceCue) playCosmicCue(presenceVoice, audioContextRef.current, presenceCue, presenceKey, undefined, true);
    return () => presenceVoice.cancel();
  }, [activePresence, audioContextRef, presenceCue, presenceKey, presenceVoice]);

  useLayoutEffect(() => {
    if (horrorPauses) {
      music.setDangerResume(activeHorror.resume);
      music.interrupt("horror", "PAUSE");
    }
    if (audioMode === AUDIO_CONTEXT.SILENT) music.interrupt("phase", "SILENCE");
    else if (!desktopReady || (audioMode !== AUDIO_CONTEXT.GAMEPLAY && !horrorPauses)) {
      music.requiresPlay();
      music.interrupt("phase", "PAUSE");
    } else music.release("phase");
    audioPlayer.setMode(audioMode);
    if (!horrorPauses) {
      if (scopedHorrorPause.current && dangerTempo(displeasure) === null) {
        music.setDangerTempo(null, { interrupted: true });
      }
      music.release("horror");
    }
    scopedHorrorPause.current = horrorPauses;
  }, [activeHorror, audioMode, audioPlayer, desktopReady, displeasure, horrorPauses, music]);

  useLayoutEffect(() => {
    if (desktopReady && (audioMode === AUDIO_CONTEXT.GAMEPLAY || horrorPauses) && !pastDeathGate) {
      music.setDangerTempo(dangerTempo(displeasure), {
        interrupted: horrorPauses, profile,
        recentOffenses: behavior.offensesAfterApology, roll: Math.random(),
      });
    }
  }, [audioMode, behavior.offensesAfterApology, desktopReady, displeasure, horrorPauses, music, pastDeathGate, profile]);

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
  const referenceAllowed = audioMode === AUDIO_CONTEXT.GAMEPLAY && desktopReady && !majorEvent &&
    !audioClaimed && !heardMusic && !activePresence && !activeHorror && !communicationId && !mix.muted;
  useLayoutEffect(() => {
    if (!referenceAllowed) referenceVoice.cancel();
  }, [referenceAllowed, referenceVoice]);

  function playReference(id) {
    if (referenceAllowed && appRef.current === "browser" && referenceSampleAllowed(id, accessFor(session))) {
      referenceVoice.play(audioContextRef.current, id, {});
    }
  }

  useEffect(() => {
    if (audioMode === AUDIO_CONTEXT.HORROR) {
      if (horrorCue) playCue(horrorCue, horrorEventKey);
      else if (dreadScene === "silence") playCue("MAJOR_NINTH", "false-summons-reveal");
    } else if (audioMode === AUDIO_CONTEXT.CINEMATIC && conclusionCue) {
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
    if (cueId && !(communicationId === "location" && horror.counts.proximity)) playCue(cueId, cueEvent, Boolean(dialogue));
  }, [audioMode, chimeCount, conclusionCue, conclusionEvent, communicationId, cueEvent, cueId, dialogue, dreadScene, failsafeEvent, failsafeHarmonic, horror.counts.proximity, horrorCue, horrorEventKey, playCue, zoneStage]);

  useEffect(() => {
    if (!booting || system.panel) return;

    const timers = bootMessages.slice(1).map((_, index) =>
      setTimeout(() => {
        setVisibleCount(index + 2);
        if (index + 2 === bootMessages.length) playCue("NORMAL_CONNECTION", "boot-connection");
      }, (index + 1) * 1000)
    );
    const desktopTimer = setTimeout(() => {
      advance({ type: "boot-complete", now: performance.now() });
    }, (bootMessages.length - 1) * 1000 + 2000);

    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      clearTimeout(desktopTimer);
    };
  }, [booting, playCue, system.panel]);

  useEffect(() => {
    if (system.panel === "bios" || (!booting && phase !== GAME_PHASES.TITLE && system.panel !== "restart")) return;
    function openFirmware(event) {
      if (event.key !== "F2" && event.key !== "F12") return;
      event.preventDefault();
      if (!event.repeat) advance({ type: "system", command: "bios", now: performance.now() });
    }
    window.addEventListener("keydown", openFirmware);
    return () => window.removeEventListener("keydown", openFirmware);
  }, [booting, phase, system.panel]);

  useEffect(() => {
    if (!isolated) return;
    const delay = getNullZoneDelay(zoneStage);
    if (delay === null) return;
    const timer = setTimeout(() => {
      advance({ type: "null-zone", action: { type: "elapsed", stage: zoneStage } });
    }, delay);
    return () => clearTimeout(timer);
  }, [isolated, zoneStage]);

  useEffect(() => {
    if (!desktopReady) return;
    const observe = () => advance({ type: "horror-check", signal: "observe", input: horrorInput() });
    const timer = setInterval(observe, 8000);
    return () => clearInterval(timer);
  }, [desktopReady, horrorInput]);

  useEffect(() => {
    if (!activeHorror || !horrorFrame) return;
    const { serial, frame } = activeHorror;
    const timer = setTimeout(() => advance({ type: "horror-frame", serial, frame }), horrorFrame.duration);
    return () => clearTimeout(timer);
  }, [activeHorror, horrorFrame]);

  const reprising = activeHorror?.id === "reprise";
  useEffect(() => {
    if (!reprising) return;
    void music.playReprise();
    return () => music.stopReprise();
  }, [music, reprising]);

  useEffect(() => {
    if (!presence.active || !blockedPresence) return;
    advance({ type: "presence-cancel", reason: blockedPresence, now: performance.now() });
  }, [blockedPresence, presence.active]);

  useEffect(() => {
    if (!activePresence) return;
    const { serial, frame } = activePresence;
    const timer = setTimeout(() => advance({ type: "presence-frame", serial, frame, now: performance.now(), input: horrorInput() }),
      activePresence.frames[frame].duration);
    const visibility = () => {
      if (document.hidden) advance({ type: "presence-cancel", reason: "workstation inactive", now: performance.now() });
    };
    document.addEventListener("visibilitychange", visibility);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [activePresence, horrorInput]);

  const greetingEligible = !activeHorror && !activePresence && desktopReady && audioMode === AUDIO_CONTEXT.GAMEPLAY && !collectionOpen &&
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

  const social = useSocialSession({
    status: pastDeathGate ? "terminal" : desktopReady && !uiSuspended && !fullHorror && !screensaver && !majorEvent ? "active" : "paused",
    access: accessFor(session), context: contextFromRun(run), communicationId, memorySignals: projectMemorySignals(run),
    rootLock: presenceFrame?.intranet === "root",
    timestamp: () => cosmicTimeText(contamination.clock, performance.now()),
    emit: (event) => advance({ type: "social-event", event, now: performance.now() }),
  });

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    window.render_game_to_text = () => {
      const playback = music.getSnapshot();
      return JSON.stringify({
        phase, chapter: session.story.chapter, zoneStage, communication: showGreeting ? musicGreeting.content : communicationId,
        audioMode, track: playback.track?.title, playing: playback.playing, position: playback.position,
        interruption: playback.mode, initiator: playback.initiator, horror: activeHorror?.id, presence: activePresence?.id,
        cosmicTime: cosmicTimeText(contamination.clock, performance.now()), temporalMode: contamination.clock.mode, systemPanel: system.panel,
        pursuitService: system.pursuit.stage === null ? "IDLE" : system.pursuit.playing ? "RUNNING" : "SUSPENDED",
        lastSystemEvent: contamination.logs.at(-1)?.kind,
        social: { posts: Object.keys(social.state.posts).length, pending: social.state.pending.length, unread: social.state.notifications.filter(({ read }) => !read).length },
        presenceDebug: { frame: activePresence?.frame, reason: presence.reason, nextAt: presence.nextAt, explored: presence.explored },
      });
    };
    return () => { delete window.render_game_to_text; };
  }, [activeHorror, activePresence, audioMode, communicationId, contamination.clock, contamination.logs, music, phase, presence.explored, presence.nextAt, presence.reason, session.story.chapter, showGreeting, social.state, system.panel, system.pursuit, zoneStage]);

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

  function onSystem(command, value, id) {
    const input = horrorInput();
    advance({ type: "system", command, value, id, ...input, dangerActive: dangerTempo(displeasure) !== null });
    if (command === "check" || command === "blacklist") onPresenceAction("security-check");
  }

  const systemView = selectSystemView(run, {
    communication: Boolean(communicationId || cueId), standby: Boolean(screensaver),
    musicActive: soundtrackActive, musicPlaying: heardMusic,
    restrained: majorEvent || dangerTempo(displeasure) !== null || audioClaimed,
  });
  const systemPanel = system.panel && <SystemPanel view={systemView} onSystem={onSystem}
    anomaly={system.restartEcho || systemView.events.some(({ text }) => text.includes("predates workstation"))} />;

  if (systemPanel && (booting || phase === GAME_PHASES.TITLE)) return systemPanel;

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
        <p>Psychological horror with sudden sounds and visual intrusions.</p>
        <HorrorSettings settings={horrorSettings} onChange={setHorrorSettings} />
        <IntelligenceSettings />
        {audioControls}
        <button onClick={() => onSystem("bios")}>Open Cosmic BIOS (F2 / F12)</button>
        <small>Development Build 0.3.7.4</small>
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
        <div hidden={uiSuspended || (fullHorror && horrorEvent.presentation !== "distortion")} inert={uiSuspended || fullHorror || Boolean(screensaver)}
          onPointerDownCapture={() => onPresenceAction("activity")} onKeyDownCapture={() => onPresenceAction("activity")}
          onWheelCapture={() => onPresenceAction("activity")}
          onPointerMoveCapture={() => {
            const now = performance.now();
            if (now - lastPointerActivity.current < 3000) return;
            lastPointerActivity.current = now;
            onPresenceAction("activity");
          }}
          className={horrorEvent?.presentation === "distortion" && !horrorSettings.disableJumpscares &&
            horrorSettings.intensity !== "ATMOSPHERIC" ? "horror-distortion" : undefined}>
          <CosmicDesktop
            session={session}
            socialState={social.state}
            social={social.social}
            system={system}
            onSystem={onSystem}
            systemView={systemView}
            audioControls={audioControls}
            onAppChange={onAppChange}
            onPresenceAction={onPresenceAction}
            presence={activePresence}
            contamination={contamination}
            contaminationLevel={contaminationLevel(session)}
            utilitiesBlocked={Boolean(blockedPresence || activePresence)}
            onPower={(enabled) => advance({ type: "contamination-power", enabled, now: performance.now() })}
            presenceMessage={presenceMessage}
            horrorSettings={<><HorrorSettings settings={horrorSettings} onChange={setHorrorSettings} /><IntelligenceSettings /></>}
            intrusion={activeHorror && !fullHorror ? activeHorror : null}
            intensity={horrorSettings}
            corruption={horrorSettings.disableJumpscares ? 0 : corruption}
            pursuitStill={activeHorror?.id === "pursuitGap"}
            horrorNotice={!activeHorror && <HorrorNotice kind={horror.notice}
              canDisregard={!horror.counts.keenchh}
              onDismiss={() => {
                advance({ type: "horror-dismiss" });
                if (!communicationId && warning?.eventId) dispatch({ type: "dismiss-communication", id: warning.eventId, acknowledged: true });
              }}
              onDisregard={() => advance({ type: "horror-check", signal: "disregard", input: horrorInput() })} />}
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
            onChapterV={(action) => advance({ type: "chapter-v", action, now: performance.now() })}
            chapterBlocked={majorEvent || session.renderer.active}
            onReferencePlay={playReference}
            onReferenceStop={referenceVoice.cancel}
            referenceAllowed={referenceAllowed}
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
        {systemPanel}
        {!systemPanel && screensaver && <StandbyScreen pattern={screensaver} communication={presenceMessage}
          subdued={horrorSettings.disableJumpscares}
          wake={() => advance({ type: "presence-cancel", reason: "desktop restored", now: performance.now() })} />}
        {fullHorror && <HorrorPresentation active={activeHorror} settings={horrorSettings} chapter={session.story.chapter} />}
        {conclusion && <ChapterVConclusion scene={scene} audioControls={audioControls}
          onReturn={() => advance({ type: "return-from-chapter-v" })} />}
        {failsafeFrame && (
          <FailsafeScene frame={failsafeFrame} sceneType={failsafeScene}
            focusRef={dreadOverlay} onAcknowledge={() => onRendererAction("acknowledge-live-warning")} />
        )}
        {frame && (
          <section className={`dread-screen dread-screen--${dreadScene}`} ref={dreadOverlay} tabIndex={-1} aria-label="ConeOS display">
            <div aria-live="polite" aria-atomic="true">
              {dreadScene === "silence" && !frame.communication &&
                (horrorSettings.disableJumpscares || horrorSettings.intensity === "ATMOSPHERIC") &&
                <p>ConeOS connection interrupted.</p>}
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

      <button className="desktop-button" onClick={() => onSystem("bios")}>Open Cosmic BIOS (F2 / F12)</button>
      {bootMessages.slice(0, visibleCount).filter((_, index) => system.firmware.bootDetail === "verbose" || index === bootMessages.length - 1).map((message) => (
        <p
          key={message}
          className={
            message === bootMessages.at(-1)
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
  const [firmware, setFirmware] = useState(null);
  const [orientation, setOrientation] = useState(false);
  const [horrorSettings, setHorrorSettings] = useState(readHorrorSettings);
  const [preferences, setPreferences] = useState(readOrientation);
  const [discovered, setDiscovered] = useState(() => readEndings());
  const audioContextRef = useRef(null);

  useEffect(() => { saveHorrorSettings(horrorSettings); }, [horrorSettings]);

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
      firmware={firmware}
      onFirmware={setFirmware}
      audioContextRef={audioContextRef}
      enableAudio={enableAudio}
      mix={mix}
      onMusicVolume={onMusicVolume}
      audioControls={audioControls}
      discovered={discovered}
      onDiscover={onDiscover}
      preferences={preferences}
      horrorSettings={horrorSettings}
      setHorrorSettings={setHorrorSettings}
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
