import CosmicMessage from "./CosmicMessage";

export default function CosmicCommunication({ message, onAcknowledge, onDismiss }) {
  return (
    <aside className={`desktop-cosmic-warning cosmic-communication${onDismiss ? " is-unsolicited" : ""}`} aria-label="Cosmic communication">
      <div aria-live="polite" aria-atomic="true">
        <CosmicMessage register={message.register}>{message.text}</CosmicMessage>
      </div>
      {(onAcknowledge || onDismiss) && (
        <div className="cosmic-communication-actions">
          {onAcknowledge && (
            <button className="desktop-button" onClick={onAcknowledge}>Acknowledge</button>
          )}
          {onDismiss && (
            <button className="desktop-button" onClick={onDismiss}>Dismiss</button>
          )}
        </div>
      )}
    </aside>
  );
}
