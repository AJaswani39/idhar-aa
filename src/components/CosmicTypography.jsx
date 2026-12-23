import "@fontsource-variable/noto-serif";
import { RESERVED_DEEP_BLACK, resolveCosmicRegister, typographyStyle } from "../engine/cosmicTypography";
import "./CosmicMessage.css";

export default function CosmicTypography({ text, register = "betu", typography, as: Element = "div", children }) {
  if (register === "system") return <Element className="cosmic-system-message">{children ?? text}</Element>;
  if (register === "deep-black") {
    return <Element className="cosmic-font cosmic-font--deep-black"
      style={typographyStyle(register, { ...RESERVED_DEEP_BLACK, extrusionDepth: 0 })}>{children ?? text}</Element>;
  }
  const registerId = resolveCosmicRegister(register);
  return (
    <Element className={`cosmic-font cosmic-font--${registerId}`} style={typographyStyle(registerId, typography)}>
      {children ?? text}
    </Element>
  );
}
