import "./CosmicMessage.css";

function CosmicMessage({ communication, children }) {
  return (
    <div className={`cosmic-font cosmic-font--${communication.renderedRegister}`}>
      {children ?? communication.content}
    </div>
  );
}

export default CosmicMessage;