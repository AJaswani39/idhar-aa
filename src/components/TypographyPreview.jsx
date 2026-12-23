import { useEffect, useRef, useState } from "react";
import CosmicTypography from "./CosmicTypography";
import { COSMIC_REGISTERS } from "../engine/cosmicTypography";
import { createCosmicAudioPlayer } from "../engine/soundEngine";
import "./TypographyPreview.css";

export default function TypographyPreview() {
  const [register, setRegister] = useState("betu");
  const [text, setText] = useState("betu");
  const [size, setSize] = useState("");
  const [weight, setWeight] = useState("");
  const [capitalization, setCapitalization] = useState("");
  const [depth, setDepth] = useState("");
  const [manifestation, setManifestation] = useState(0);
  const [audio, setAudio] = useState(false);
  const [status, setStatus] = useState("");
  const [player] = useState(() => createCosmicAudioPlayer({ preview: true }));
  const context = useRef(null);
  const request = useRef(0);
  useEffect(() => () => {
    request.current += 1;
    player.dispose();
    context.current?.close().catch(() => {});
    context.current = null;
  }, [player]);

  function stopManifestation() {
    request.current += 1;
    player.cancel();
    setManifestation(0);
    setStatus("");
  }

  function preset(utterance, fontSize, fontWeight) {
    stopManifestation();
    setRegister("deep-black");
    setText(utterance);
    setSize(fontSize);
    setWeight(fontWeight);
    setDepth("");
    setCapitalization("");
  }

  async function manifest() {
    if (manifestation) return;
    const attempt = ++request.current;
    setManifestation(attempt);
    if (!audio) return;
    try {
      context.current ??= new AudioContext();
      await context.current.resume();
      if (request.current === attempt) {
        setStatus(player.play(context.current, "VOID_PRELUDE") ? "Void Bell" : "Audio unavailable");
      }
    } catch {
      if (request.current === attempt) setStatus("Audio unavailable");
    }
  }

  function reset() {
    stopManifestation();
    setRegister("betu");
    setText("betu");
    setSize("");
    setWeight("");
    setCapitalization("");
    setDepth("");
    setAudio(false);
  }

  const config = COSMIC_REGISTERS[register];
  const typography = {
    fontSize: size || config.fontSize,
    fontWeight: weight ? Number(weight) : config.fontWeight,
    capitalization: capitalization || config.capitalization,
    extrusionDepth: depth === "" ? config.extrusionDepth : Number(depth),
    animation: "none",
  };
  return <main className="typography-preview">
    <h1>Deep Black Engine · v3.8</h1>
    <div className="typography-controls">
      <label>Register <select aria-label="Register" value={register} onChange={event => { stopManifestation(); setRegister(event.target.value); }}>
        {Object.entries(COSMIC_REGISTERS).map(([id, entry]) => <option key={id} value={id}>{entry.family ? `${entry.label} / ${entry.family}` : entry.label}</option>)}
      </select></label>
      <label>Size <select aria-label="Size" value={size} onChange={event => setSize(event.target.value)}>
        <option value="">Register default</option><option value="10px">Tiny</option><option value="14px">Small</option>
        <option value="32px">Medium</option><option value="clamp(48px, 12vw, 144px)">Enormous</option>
      </select></label>
      <label>Weight <select aria-label="Weight" value={weight} onChange={event => setWeight(event.target.value)}>
        <option value="">Register default</option>
        {[[100,"Thin"], [200,"Extra light"], [300,"Light"], [400,"Regular"], [500,"Medium"], [600,"Semibold"], [700,"Bold"], [800,"Extra bold"], [900,"Heavy"]].map(([value,label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
      <label>Capitalization <select aria-label="Capitalization" disabled={register === "deep-black"} value={capitalization} onChange={event => setCapitalization(event.target.value)}>
        <option value="">Register default</option><option value="none">Original</option><option value="lowercase">Lowercase</option><option value="uppercase">Uppercase</option>
      </select></label>
      <label>Extrusion depth <select aria-label="Extrusion depth" value={depth} onChange={event => setDepth(event.target.value)}>
        <option value="">Register default</option>
        {[0.06, 0.12, 0.16, 0.24, 0.35].map(value => <option key={value} value={value}>{value} em</option>)}
      </select></label>
      <label>Utterance <textarea value={text} onChange={event => setText(event.target.value)} rows={3} /></label>
      <div className="typography-samples">{["betu", "idhar aa", "IDHAR AA", "try it betu", "mera betu", "idhar aa\nbetu"].map(sample =>
        <button key={sample} onClick={() => setText(sample)}>{sample.replace("\n", " / ")}</button>)}</div>
      <div className="typography-samples">
        <button onClick={() => preset("try it betu", "10px", "100")}>Tiny Vengeance</button>
        <button onClick={() => preset("idhar aa", "32px", "400")}>Quiet Summons</button>
        <button onClick={() => preset("IDHAR AA", "clamp(48px, 12vw, 144px)", "900")}>Absolute Decree</button>
        <button onClick={() => preset("betu", "10px", "100")}>Cosmic Silence</button>
      </div>
      <label><span><input type="checkbox" checked={audio} onChange={event => { stopManifestation(); setAudio(event.target.checked); }} /> Audio preview</span></label>
      <div className="typography-samples">
        <button disabled={register !== "deep-black" || Boolean(manifestation)} onClick={manifest}>Manifest Deep Black</button>
        <button onClick={reset}>Reset</button>
        <span role="status">{status}</span>
      </div>
    </div>
    <section key={manifestation} className={`typography-stage${register === "deep-black" ? " typography-stage-black" : ""}${manifestation ? " deep-black-manifestation" : ""}`} aria-label="Typography preview">
      <CosmicTypography register={register} typography={typography} text={text} />
    </section>

  </main>;
}
