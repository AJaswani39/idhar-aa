import CosmicMessage from "./CosmicMessage";
import "./PresencePresentation.css";

export function PresenceShadow({ active, chapter, settings }) {
  const frame = active?.frames[active.frame];
  if (!frame?.shadow) return null;
  const clear = chapter >= 5 && active.id === "manifestation";
  return <div aria-hidden="true" className="presence-shadow" data-clear={clear}
    data-static={settings.disableJumpscares} />;
}

export function PresenceReadout({ active, app, communication, inside = false }) {
  const frame = active?.frames[active.frame];
  const diagnostic = frame?.diagnostic && (inside ? frame.target === app : !frame.target) ? frame.diagnostic : null;
  if (!diagnostic && !communication) return null;
  return (
    <aside className={inside ? "presence-readout presence-readout--window" : "presence-readout"} role="status" aria-atomic="true">
      {diagnostic && <p>{diagnostic}</p>}
      {communication && <CosmicMessage communication={communication} />}
    </aside>
  );
}
