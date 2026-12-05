import { COSMIC_HARMONICS } from "../engine/cosmicHarmonicRegistry";
import CosmicMessage from "./CosmicMessage";

export default function FailsafeScene({ frame, sceneType, focusRef, onAcknowledge }) {
  const warning = sceneType === "warning";
  const { communication, lines } = frame;
  const harmonic = COSMIC_HARMONICS[communication?.harmonic];

  return (
    <section className="dread-screen dread-screen--renderer" ref={focusRef} tabIndex={-1}
      aria-label={warning ? "Live harmonic warning" : "Cosmic Font Renderer"}
      role={warning ? "dialog" : undefined} aria-modal={warning ? true : undefined}>
      <div>
        <div aria-live="polite" aria-atomic="true">
          {lines?.map((line) => <p key={line}>{line}</p>)}
          {communication && (
            <CosmicMessage communication={communication} />
          )}
          {communication?.eventId === "renderer-corrupted-call" && (
            <p className="system-label">Harmonic fallback: {harmonic.name} · {harmonic.meaning}</p>
          )}
        </div>
        {warning && (
          <>
            <p>Harmonic fallback: {harmonic.pitchClasses.join("–").replace("#", "♯")} · Genuine warning. Stop the optional integrity probe.</p>
            <button className="desktop-button" onClick={onAcknowledge}>Acknowledge and stop investigation</button>
          </>
        )}
      </div>
    </section>
  );
}
