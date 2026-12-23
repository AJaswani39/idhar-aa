const defaults = {
  fontFamily: '"Noto Serif Variable", Georgia, "Times New Roman", serif',
  fontSize: "12px",
  fontWeight: 400,
  letterSpacing: "normal",
  faceColor: "#66cc88",
  extrusionColor: "#245638",
  extrusionDepth: 0.12,
  extrusionDirection: Object.freeze([0.65, 1]),
  lineHeight: 1.5,
  capitalization: "lowercase",
  animation: "cosmic-appear 1s ease-in forwards",
};

const register = (label, settings) => Object.freeze({ ...defaults, label, ...settings });

export const DEEP_BLACK = register("Deep Black", { family: "Absolute Vengeance", faceColor: "#000000", extrusionColor: "#000000", capitalization: "none", animation: "none", extrusionDepth: 0.16 });

export const COSMIC_REGISTERS = Object.freeze({
  "deep-black": DEEP_BLACK,
  betu: register("Betu lowercase", { family: "Cosmic Affection" }),
  cosmic: register("Cosmic", { family: "Cosmic Authority", faceColor: "#ffdd00", extrusionColor: "#806600", fontSize: "14px" }),
  exasperation: register("Exasperation", { family: "Cosmic Decree", faceColor: "#ff8800", extrusionColor: "#803800", fontSize: "22px" }),
  "betu-caps": register("Betu Caps Lock", { faceColor: "#aa44ff", extrusionColor: "#542080", fontSize: "clamp(30px, 5vw, 48px)", fontWeight: 700, capitalization: "uppercase" }),
  "cosmic-caps": register("Cosmic Caps Lock", { faceColor: "#ff0000", extrusionColor: "#780000", fontSize: "clamp(48px, 12vw, 144px)", fontWeight: 900, capitalization: "uppercase" }),
  sadness: register("Cosmic Sadness", { faceColor: "#668899", extrusionColor: "#304955", fontSize: "10px" }),
  vengeance: register("Cosmic Vengeance", { family: "Tiny Vengeance", faceColor: "#cc0000", extrusionColor: "#650000", fontSize: "10px", extrusionDepth: 0.16, animation: "cosmic-appear 3s ease-in forwards" }),
  "silver-caps": register("Silver Caps Lock", { faceColor: "#c0c0c0", extrusionColor: "#666666", fontSize: "clamp(24px, 5vw, 40px)", fontWeight: 700, capitalization: "uppercase" }),
});

// Canonical names can be used by future callers without changing existing communication IDs.
const REGISTER_ALIASES = Object.freeze({
  "cosmic-affection": "betu",
  "cosmic-authority": "cosmic",
  "cosmic-decree": "exasperation",
  "cosmic-caps-lock": "cosmic-caps",
  "tiny-vengeance": "vengeance",
});

export function resolveCosmicRegister(registerId) {
  return Object.hasOwn(REGISTER_ALIASES, registerId) ? REGISTER_ALIASES[registerId] : registerId;
}

export function typographyStyle(registerId, overrides = {}) {
  const id = resolveCosmicRegister(registerId);
  const config = { ...(Object.hasOwn(COSMIC_REGISTERS, id) ? COSMIC_REGISTERS[id] : defaults), ...overrides };
  if (id === "deep-black") Object.assign(config, { faceColor: "#000000", extrusionColor: "#000000", capitalization: "none", animation: "none" });
  const depth = Math.max(0, Math.min(0.35, config.extrusionDepth));
  const [x, y] = config.extrusionDirection;
  // A fixed number of zero-blur whole-text layers forms the extrusion.
  // CSS em units follow the actual font size, including responsive overrides.
  const layers = 24;
  const shadows = Array.from({ length: layers }, (_, index) => {
    const distance = depth * (index + 1) / layers;
    return `${(distance * x).toFixed(4)}em ${(distance * y).toFixed(4)}em 0 ${config.extrusionColor}`;
  });
  return {
    "--cosmic-family": config.fontFamily,
    "--cosmic-size": typeof config.fontSize === "number" ? `${config.fontSize}px` : config.fontSize,
    "--cosmic-weight": config.fontWeight,
    "--cosmic-spacing": typeof config.letterSpacing === "number" ? `${config.letterSpacing}px` : config.letterSpacing,
    "--cosmic-face": config.faceColor,
    "--cosmic-line-height": config.lineHeight,
    "--cosmic-case": config.capitalization,
    "--cosmic-animation": config.animation,
    "--cosmic-extrusion": depth ? shadows.join(", ") : "none",
    "--cosmic-padding": `${depth * Math.max(1, Math.abs(x), Math.abs(y))}em`,
  };
}
