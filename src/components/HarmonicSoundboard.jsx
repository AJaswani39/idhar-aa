import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ARTICULATIONS, COSMIC_HARMONICS } from "../engine/cosmicHarmonicRegistry";
import { createCosmicAudioPlayer, getHarmonicPlan } from "../engine/soundEngine";
import { createAudioMixer, DEFAULT_MIX } from "../engine/audioMixer";
import { createMusicPlayer } from "../engine/musicPlayer";
import { SOUNDTRACK, tritonefinity, TRITONE_TEMPOS } from "../engine/soundtrackRegistry";
import AudioControls from "./AudioControls";
import "./HarmonicSoundboard.css";

const entries = Object.values(COSMIC_HARMONICS);
const tempoPreviews = TRITONE_TEMPOS.map((bpm) => {
  const source = tritonefinity(undefined, bpm);
  return { id: `tempo-${bpm}`, title: `Tritonefinity · ${bpm} BPM`, unlock: {},
    source, duration: source.duration, playbackType: "procedural" };
});

const pitchNames = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
const noteName = (midi) => pitchNames[midi % 12] + (Math.floor(midi / 12) - 1);

export default function HarmonicSoundboard() {
  const [id, setId] = useState("NORMAL_CONNECTION");
  const [semitones, setSemitones] = useState(0);
  const [octave, setOctave] = useState(0);
  const [articulation, setArticulation] = useState("");
  const [voicing, setVoicing] = useState("canonical");
  const [mix, setMix] = useState({ ...DEFAULT_MIX, volume: 0.7 });
  const [status, setStatus] = useState("");
  const [tempo, setTempo] = useState(83);
  const [mixer] = useState(createAudioMixer);
  const [player] = useState(() => createCosmicAudioPlayer({ preview: true, mixer }));
  const [music] = useState(() => createMusicPlayer({
    mixer, enableAudio: getContext, tracks: [SOUNDTRACK[0], ...tempoPreviews], cancelAudio: player.cancel,
  }));
  const playback = useSyncExternalStore(music.subscribe, music.getSnapshot);
  const contextRef = useRef(null);
  const request = useRef(0);
  const entry = COSMIC_HARMONICS[id];
  const options = { semitones, octave, articulation, voicing };
  const plan = getHarmonicPlan(entry, options);
  const auditionNotes = plan.map(({ midi }) => midi.map(noteName).join(" + ")).join(" → ");

  useEffect(() => () => {
    request.current += 1;
    music.dispose();
    player.dispose();
    mixer.dispose();
    contextRef.current?.close().catch(() => {});
    contextRef.current = null;
  }, [mixer, music, player]);

  useEffect(() => {
    mixer.setMix(mix);
    player.setMix(1, mix.muted);
  }, [mix, mixer, player]);

  async function getContext() {
    contextRef.current ??= new AudioContext();
    await contextRef.current.resume();
    return contextRef.current;
  }

  async function play() {
    const attempt = ++request.current;
    try {
      const context = await getContext();
      if (request.current !== attempt) return;
      if (mix.muted) {
        setStatus("Master audio is muted.");
        return;
      }
      const played = player.play(context, id, options);
      setStatus(played ? `Preview started: ${entry.name}` : "Browser audio is unavailable.");
    } catch {
      if (request.current === attempt) setStatus("Browser audio is unavailable.");
    }
  }

  function stop() {
    request.current += 1;
    music.interrupt("stop-all", "SILENCE");
    music.release("stop-all");
    resumePreview();
    setStatus("Audio stopped.");
  }

  function resumePreview() {
    for (const mode of ["DUCK", "PAUSE", "HOLD"]) music.release(mode);
  }

  return (
    <main className="harmonic-soundboard">
      <header>
        <a href="/">← ConeOS</a>
        <h1>Cosmic Harmonic Soundboard</h1>
        <a href="/horror-soundboard">Cosmic Intrusion Preview</a>
      </header>
      <section className="soundboard-panel" aria-label="Harmonic preview">
        <label className="soundboard-entry">
          Harmonic entry
          <select value={id} onChange={(event) => setId(event.target.value)}>
            {["canonical", "experimental"].map((designation) => (
              <optgroup key={designation} label={designation === "canonical" ? "Canonical" : "Experimental"}>
                {entries.filter((item) => item.designation === designation).map((item) =>
                  <option key={item.id} value={item.id}>{item.name}</option>
                )}
              </optgroup>
            ))}
          </select>
        </label>
        <dl className="soundboard-details">
          <div><dt>Meaning</dt><dd>{entry.meaning}</dd></div>
          <div><dt>Reference notes</dt><dd>{entry.voicings.map((notes) => notes.join(" + ")).join(" → ")}</dd></div>
          <div><dt>Preview notes</dt><dd>{auditionNotes}</dd></div>
          <div><dt>Performance</dt><dd>{entry.playback} · {articulation || entry.articulation} · {entry.dynamics}</dd></div>
          <div><dt>Cosmic register</dt><dd>{entry.fontRegister}</dd></div>
          <div><dt>Source</dt><dd>{entry.source} · {entry.designation}</dd></div>
        </dl>
        <div className="soundboard-settings">
          <label>
            Transposition
            <select value={semitones} onChange={(event) => setSemitones(Number(event.target.value))}>
              {Array.from({ length: 25 }, (_, index) => index - 12).map((value) =>
                <option key={value} value={value}>{value > 0 ? "+" : ""}{value} semitones</option>
              )}
            </select>
          </label>
          <label>
            Octave register
            <select value={octave} onChange={(event) => setOctave(Number(event.target.value))}>
              <option value={-1}>One octave lower</option>
              <option value={0}>Reference octave</option>
              <option value={1}>One octave higher</option>
            </select>
          </label>
          <label>
            Voicing
            <select value={voicing} onChange={(event) => setVoicing(event.target.value)}>
              <option value="canonical">Registry voicing</option>
              <option value="closed">Closed position</option>
            </select>
          </label>
          <label>
            Articulation
            <select value={articulation} onChange={(event) => setArticulation(event.target.value)}>
              <option value="">Registry articulation</option>
              {Object.keys(ARTICULATIONS).map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
          </label>
        </div>
        <div className="soundboard-play">
          <button onClick={play}>Play preview</button>
          <button onClick={stop}>Stop All Audio</button>
          <AudioControls mix={mix} onChange={setMix} />
        </div>
        <p role="status">{status}</p>
      </section>
      <section className="soundboard-panel" aria-label="Music bus and interruptions">
        <h2>Music bus and interruptions</h2>
        <div className="soundboard-play">
          <button onClick={() => music.play(SOUNDTRACK[0])}>Play ConeOS Theme</button>
          <label>
            Tritonefinity tempo stage
            <select value={tempo} onChange={(event) => setTempo(Number(event.target.value))}>
              {TRITONE_TEMPOS.map((bpm) => <option key={bpm} value={bpm}>{bpm} BPM</option>)}
            </select>
          </label>
          <button onClick={() => music.play(tempoPreviews.find((track) => track.id === `tempo-${tempo}`))}>Play tempo stage</button>
          <label>
            Music volume
            <input type="range" min="0" max="100" value={Math.round(mix.music * 100)}
              onChange={(event) => setMix({ ...mix, music: Number(event.target.value) / 100 })} />
          </label>
        </div>
        <div className="soundboard-play">
          <button onClick={() => music.interrupt("DUCK", "DUCK")}>Duck</button>
          <button onClick={() => music.interrupt("PAUSE", "PAUSE")}>Pause</button>
          <button onClick={() => music.interrupt("HOLD", "HOLD")}>Hold</button>
          <button onClick={resumePreview}>Resume / Release</button>
        </div>
        <p role="status">{playback.status?.[0] ?? (playback.playing ? `Playing ${playback.track.title}` : "Idle")}</p>
      </section>
    </main>
  );
}
