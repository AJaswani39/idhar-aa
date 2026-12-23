import { useState } from "react";
import CosmicTypography from "./CosmicTypography";
import { COSMIC_REGISTERS } from "../engine/cosmicTypography";
import "./TypographyPreview.css";

export default function TypographyPreview() {
  const [register, setRegister] = useState("betu");
  const [text, setText] = useState("betu");
  const [size, setSize] = useState("");
  const [weight, setWeight] = useState("");
  const [capitalization, setCapitalization] = useState("");
  const [depth, setDepth] = useState("");
  const config = COSMIC_REGISTERS[register];
  const typography = {
    fontSize: size || config.fontSize,
    fontWeight: weight ? Number(weight) : config.fontWeight,
    capitalization: capitalization || config.capitalization,
    extrusionDepth: depth === "" ? config.extrusionDepth : Number(depth),
    animation: "none",
  };
  return <main className="typography-preview">
    <h1>Cosmic Typography Engine 2.0</h1>
    <div className="typography-controls">
      <label>Register <select aria-label="Register" value={register} onChange={event => setRegister(event.target.value)}>
        {Object.entries(COSMIC_REGISTERS).map(([id, entry]) => <option key={id} value={id}>{entry.family ? `${entry.label} / ${entry.family}` : entry.label}</option>)}
      </select></label>
      <label>Size <select aria-label="Size" value={size} onChange={event => setSize(event.target.value)}>
        <option value="">Register default</option><option value="10px">Tiny</option><option value="14px">Small</option>
        <option value="32px">Medium</option><option value="clamp(48px, 12vw, 144px)">Enormous</option>
      </select></label>
      <label>Weight <select aria-label="Weight" value={weight} onChange={event => setWeight(event.target.value)}>
        <option value="">Register default</option>
        {[[100,"Thin"], [400,"Regular"], [500,"Medium"], [700,"Bold"], [900,"Heavy"]].map(([value,label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
      <label>Capitalization <select aria-label="Capitalization" value={capitalization} onChange={event => setCapitalization(event.target.value)}>
        <option value="">Register default</option><option value="none">Original</option><option value="lowercase">Lowercase</option><option value="uppercase">Uppercase</option>
      </select></label>
      <label>Extrusion depth <select aria-label="Extrusion depth" value={depth} onChange={event => setDepth(event.target.value)}>
        <option value="">Register default</option>
        {[0.06, 0.12, 0.16, 0.24, 0.35].map(value => <option key={value} value={value}>{value} em</option>)}
      </select></label>
      <label>Utterance <textarea value={text} onChange={event => setText(event.target.value)} rows={3} /></label>
      <div className="typography-samples">{["betu", "idhar aa", "IDHAR AA", "try it betu", "mera betu", "idhar aa\nbetu"].map(sample =>
        <button key={sample} onClick={() => setText(sample)}>{sample.replace("\n", " / ")}</button>)}</div>
    </div>
    <section className="typography-stage" aria-label="Typography preview">
      <CosmicTypography register={register} typography={typography} text={text} />
    </section>
    <p>Deep Black reserved for v3.8.</p>
  </main>;
}
