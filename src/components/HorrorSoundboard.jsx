import { useEffect, useRef, useState } from "react";
import { createAudioMixer, DEFAULT_MIX } from "../engine/audioMixer";
import { createCosmicAudioPlayer } from "../engine/soundEngine";
import { createMusicPlayer } from "../engine/musicPlayer";
import { SOUNDTRACK } from "../engine/soundtrackRegistry";
import { DEFAULT_HORROR, HORROR_EVENTS } from "../engine/horrorDirector";
import AudioControls from "./AudioControls";
import { HorrorPresentation, HorrorSettings } from "./HorrorIntrusion";
import "./HarmonicSoundboard.css";

export default function HorrorSoundboard() {
  const [settings, setSettings] = useState(DEFAULT_HORROR);
  const [mix, setMix] = useState(DEFAULT_MIX);
  const [active, setActive] = useState(null);
  const [status, setStatus] = useState("Ready");
  const [app, setApp] = useState("files");
  const context = useRef(null);
  const timer = useRef(null);
  const run = useRef(0);
  const [mixer] = useState(createAudioMixer);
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
    audio.dispose();
    music.dispose();
    mixer.dispose();
    context.current?.close().catch(() => {});
    context.current = null;
  }, [audio, mixer, music]);

  function stop() {
    run.current += 1;
    clearTimeout(timer.current);
    audio.cancel();
    music.stop();
    setActive(null);
    setStatus("Preview stopped");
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
    if (id === "brink") {
      music.play(SOUNDTRACK.find(({ id: trackId }) => trackId === "tritonefinity"));
      timer.current = setTimeout(() => frame(0), 1400);
    } else frame(0);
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
      <div className="horror-preview-stage">
        {active && <HorrorPresentation active={active} settings={settings} chapter={5} inline />}
      </div>
      <p role="status">{status}</p>
      <div className="soundboard-play">
        <button onClick={stop}>Stop Preview</button>
        <button onClick={() => {
          stop();
          setSettings(DEFAULT_HORROR);
          setMix(DEFAULT_MIX);
          setApp("files");
          setStatus("Ready");
        }}>Reset Preview</button>
      </div>
    </main>
  );
}
