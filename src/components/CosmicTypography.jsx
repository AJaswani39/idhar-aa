import "@fontsource-variable/noto-serif";
import { resolveCosmicRegister, typographyStyle } from "../engine/cosmicTypography";
import "./CosmicMessage.css";

export default function CosmicTypography({ text, register = "betu", typography, as: Element = "div", children }) {
  if (register === "system") return <Element className="cosmic-system-message">{children ?? text}</Element>;
  const registerId = resolveCosmicRegister(register);
  return (
    <Element className={`cosmic-font cosmic-font--${registerId}`} style={typographyStyle(registerId, typography)}>
      {children ?? text}
    </Element>
  );
}
