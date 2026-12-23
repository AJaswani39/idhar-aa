import { useEffect, useRef } from "react";
import { HORROR_EVENTS, HORROR_SETTINGS, proximityText, windowMessage } from "../engine/horrorDirector";
import CosmicMessage from "./CosmicMessage";
import CosmicTypography from "./CosmicTypography";
import "./HorrorIntrusion.css";

export function HorrorSettings({ settings, onChange }) {
  return (
    <details className="horror-settings">
      <summary>Horror settings</summary>
      <label>Horror intensity <select value={settings.intensity}
        onChange={(event) => onChange({ ...settings, intensity: event.target.value })}>
        {Object.entries(HORROR_SETTINGS).map(([id, profile]) => <option key={id} value={id}>{profile.label}</option>)}
      </select></label>
      <label><input type="checkbox" checked={settings.disableJumpscares}
        onChange={(event) => onChange({ ...settings, disableJumpscares: event.target.checked })} /> Disable jumpscares</label>
      <label><input type="checkbox" checked={settings.atmosphericAudio}
        onChange={(event) => onChange({ ...settings, atmosphericAudio: event.target.checked })} /> Atmospheric audio</label>
    </details>
  );
}

const LETTERS = ["K", "KE", "KEE", "KEEN", "KEENC", "KEENCH", "KEENCHH"];

export function HorrorPresentation({ active, settings, chapter = 1, inline = false }) {
  const event = HORROR_EVENTS[active.id];
  const profile = HORROR_SETTINGS[settings.intensity];
  const gentle = settings.disableJumpscares || settings.intensity === "ATMOSPHERIC";
  const focus = useRef(null);
  const full = !["window", "phantom", "reprise", "stillness"].includes(event.presentation);
  useEffect(() => { if (full && !inline) focus.current?.focus({ preventScroll: true }); }, [full, inline]);
  if (event.presentation === "reprise" || event.presentation === "stillness") return null;
  if (event.presentation === "phantom") {
    return <div className="horror-phantom" aria-hidden="true" data-defined={chapter >= 4}
      style={{ "--phantom-opacity": profile.visibility * (chapter >= 4 ? 1 : 0.55) * (gentle ? 0.62 : 1) }} />;
  }
  if (event.presentation === "window") {
    return <aside className="horror-window" role="status">
      <CosmicMessage communication={{ content: windowMessage(active.app), renderedRegister: active.app === "music" ? "system" : "betu" }} />
    </aside>;
  }
  const blackout = (active.id === "brink" || active.id === "falseSummons") && active.frame === 0;
  return (
    <section ref={focus} tabIndex={-1} className={`horror-overlay horror-overlay--${event.presentation}`}
      aria-label={event.label} data-gentle={gentle} data-intensity={settings.intensity}>
      <div role="status" aria-atomic="true">
        {blackout ? <span className={gentle ? "horror-static-note" : "horror-sr"}>Connection interrupted.</span> :
          event.presentation === "caps" ? <CosmicMessage communication={{ content: "IDHAR AA!", renderedRegister: gentle ? "cosmic" : "cosmic-caps" }} /> :
          event.presentation === "proximity" ? <p className="horror-proximity">{proximityText(3)}</p> :
          event.presentation === "blackout" ? <CosmicMessage communication={{ content: "thak gaye, betu?", renderedRegister: "betu" }} /> :
          <>
            <span className="horror-sr">KEENCHH. Workstation geometry compromised. Operator cooperation required.</span>
            <div className="horror-letters" aria-hidden="true">
              {LETTERS.map((letter, index) => <span key={letter} style={{ "--letter-index": index }}><CosmicTypography as="span" register="silver-caps" text={letter} typography={{ faceColor: "#ed8b72", extrusionColor: "#763f35", fontSize: "clamp(2.3rem, 10vw, 8rem)", animation: "none" }} /></span>)}
            </div>
          </>}
      </div>
    </section>
  );
}

export function HorrorNotice({ kind, onDismiss, onDisregard, canDisregard }) {
  if (!kind) return null;
  return (
    <aside className="horror-notice" aria-label="Instance 0 intervention">
      {kind === "correction" ? <CosmicMessage communication={{ content: "samajh aaya, betu?", renderedRegister: "betu" }} /> :
        <p>Instance 0 has asked you to stop. You can acknowledge the warning and cooperate.</p>}
      {kind === "final-warning" && <CosmicTypography text="MUMMY IS NOT ASKING AGAIN." register="cosmic-caps" typography={{ fontSize: "clamp(18px, 4vw, 32px)" }} />}
      <button className="desktop-button" onClick={onDismiss}>Acknowledge intervention</button>
      {kind !== "correction" && canDisregard && <button className="desktop-button" onClick={onDisregard}>Disregard intervention</button>}
    </aside>
  );
}
