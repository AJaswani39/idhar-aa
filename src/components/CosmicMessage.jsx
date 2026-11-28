import "./CosmicMessage.css";

function CosmicMessage({ register = "betu", children }) {
  return (
    <div className={`cosmic-font cosmic-font--${register}`}>
      {children}
    </div>
  );
}

export default CosmicMessage;