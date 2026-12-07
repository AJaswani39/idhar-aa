import { CONTEXT_HINTS } from "../engine/tutorialEngine";

export default function ContextHint({ id, preferences, onDismiss }) {
  if (!preferences?.hints || preferences.viewed.includes(id)) return null;
  const [title, description] = CONTEXT_HINTS[id];
  return (
    <aside className="context-hint" aria-label={`${title} guidance`}>
      <p><strong>{title}</strong> · Operator guidance</p>
      <p>{description}</p>
      <button className="desktop-button" onClick={() => onDismiss(id)}>Dismiss guidance</button>
    </aside>
  );
}
