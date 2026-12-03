import { useEffect, useRef, useState } from "react";
import { ARTICULATIONS, COSMIC_HARMONICS } from "../engine/cosmicHarmonicRegistry";
import { createCosmicAudioPlayer, getHarmonicPlan } from "../engine/soundEngine";
import AudioControls from "./AudioControls";
import "./HarmonicSoundboard.css";

const entries = Object.values(COSMIC_HARMONICS);
const pitchNames = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
const noteName = (midi) => pitchNames[midi % 12] + (Math.floor(midi / 12) - 1);

export default function HarmonicSoundboard() {
  const [id, setId] = useState("NORMAL_CONNECTION");
  const [semitones, setSemitones] = useState(0);
  const [octave, setOctave] = useState(0);
  const [articulation, setArticulation] = useState("");
  const [voicing, setVoicing] = useState("canonical");
  const [mix, setMix] = useState({ volume: 0.7, muted: false });
  const [status, setStatus] = useState("");
  const [player] = useState(() => createCosmicAudioPlayer({ preview: true }));
  const contextRef = useRef(null);
  const request = useRef(0);
  const entry = COSMIC_HARMONICS[id];
  const options = { semitones, octave, articulation, voicing };
  const plan = getHarmonicPlan(entry, options);
  const auditionNotes = plan.map(({ midi }) => midi.map(noteName).join(" + ")).join(" → ");

  useEffect(() => () => {
    request.current += 1;
    player.dispose();
    contextRef.current?.close().catch(() => {});
    contextRef.current = null;
  }, [player]);

  function changeMix(next) {
    player.setMix(next.volume, next.muted);
    setMix(next);
  }

  async function play() {
    const attempt = ++request.current;
    player.setMix(mix.volume, mix.muted);
    try {
      contextRef.current ??= new AudioContext();
      const context = contextRef.current;
      await context.resume();
      if (request.current !== attempt) return;
      const played = player.play(context, id, options);
      setStatus(played ? `Preview started: ${entry.name}` : "Browser audio is unavailable.");
    } catch {
      if (request.current === attempt) setStatus("Browser audio is unavailable.");
    }
  }

  function stop() {
    request.current += 1;
    player.cancel();
    setStatus("Audio stopped.");
  }

  return (
    <main className="harmonic-soundboard">
      <header>
        <a href="/">← ConeOS</a>
        <h1>Cosmic Harmonic Soundboard</h1>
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
          <AudioControls mix={mix} onChange={changeMix} />
        </div>
        <p role="status">{status}</p>
      </section>
    </main>
  );
}
