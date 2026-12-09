import { FOUNDATIONS, PROTOCOL } from "./canon.js";
import { CHARACTERS } from "./characters.js";
import { HISTORY, TERMS } from "./history.js";
import { WORLD } from "./world.js";

function freezeTree(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(freezeTree);
    Object.freeze(value);
  }
  return value;
}

export const REGISTRY = freezeTree([...FOUNDATIONS, ...PROTOCOL, ...CHARACTERS, ...WORLD, ...HISTORY, ...TERMS]);
