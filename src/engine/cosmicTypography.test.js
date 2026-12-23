import test from "node:test";
import assert from "node:assert/strict";
import { COSMIC_REGISTERS, DEEP_BLACK, typographyStyle } from "./cosmicTypography.js";

test("extrusion scales in em across tiny and enormous text", () => {
  const small = typographyStyle("betu", { fontSize: "10px" });
  const large = typographyStyle("betu", { fontSize: "144px" });
  assert.equal(small["--cosmic-extrusion"], large["--cosmic-extrusion"]);
  assert.match(small["--cosmic-extrusion"], /0\.0780em 0\.1200em 0 #245638$/);
  assert.equal(small["--cosmic-weight"], 400);
  assert.deepEqual(typographyStyle("cosmic-affection"), typographyStyle("betu"));
  assert.deepEqual(typographyStyle("tiny-vengeance"), typographyStyle("vengeance"));
  assert.equal(small["--cosmic-case"], "lowercase");
});

test("register defaults remain immutable and overrides preserve direction and weight", () => {
  const style = typographyStyle("cosmic-caps", { fontWeight: 100, extrusionDirection: [-1, 0], extrusionDepth: 0.2 });
  assert.match(style["--cosmic-extrusion"], /-0\.2000em 0\.0000em 0 #780000$/);
  assert.equal(style["--cosmic-weight"], 100);
  assert.equal(style["--cosmic-face"], "#ff0000");
  assert.equal(COSMIC_REGISTERS["cosmic-caps"].fontWeight, 900);
  assert.equal(typographyStyle("betu", { extrusionDepth: 0 })["--cosmic-extrusion"], "none");
  assert.equal(COSMIC_REGISTERS["deep-black"], DEEP_BLACK);
  const black = typographyStyle("deep-black", { fontSize: 10, fontWeight: 100, capitalization: "uppercase", faceColor: "red" });
  assert.equal(black["--cosmic-face"], "#000000");
  assert.equal(black["--cosmic-weight"], 100);
  assert.equal(black["--cosmic-case"], "none");
  assert.match(black["--cosmic-extrusion"], /0\.1040em 0\.1600em 0 #000000$/);
});
