import CosmicTypography from "./CosmicTypography";

function CosmicMessage({ communication, children }) {
  return <CosmicTypography register={communication.renderedRegister} text={communication.content}>{children}</CosmicTypography>;
}

export default CosmicMessage;
