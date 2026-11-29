export const FRAGMENTS = ["NULL", "0000", "7314"];
export const NULL_ZONE_ARCHIVE_ID = "null-zone";
export const NULL_ZONE_MAIL_ID = "null-zone-operator";

export const AUTHORIZATION_STEPS = [
  { delay: 550, line: "FRAGMENT 01: ACCEPTED" },
  { delay: 450, line: "FRAGMENT 02: ACCEPTED" },
  { delay: 450, line: "FRAGMENT 03: ACCEPTED" },
  { delay: 700, line: "\nAUTHORIZATION GRANTED" },
  { delay: 550, line: "\nNULL ZONE PROTOCOL: READY" },
  { delay: 800 },
];

export function recoverFragment(recovered, index) {
  return recovered.includes(index) ? recovered : [...recovered, index];
}

export function formatFragments(recovered) {
  return FRAGMENTS.map((fragment, index) =>
    `FRAGMENT 0${index + 1}: ${recovered.includes(index) ? fragment : "[NOT RECOVERED]"}`
  ).join("\n");
}

export function validateAuthorization({ authorized, discovered, recovered, code }) {
  if (authorized) return "NULL ZONE PROTOCOL: ALREADY AUTHORIZED";
  if (!discovered) return "AUTHORIZATION UNAVAILABLE — DISCOVER THE NULL ZONE PROTOCOL FIRST";
  if (!code) return "Usage: nullzone --authorize [code]";
  if (recovered.length !== FRAGMENTS.length) {
    return "AUTHORIZATION INCOMPLETE — RECOVER ALL THREE FRAGMENTS";
  }
  if (code.trim().toUpperCase() !== FRAGMENTS.join("-")) {
    return "AUTHORIZATION DENIED — CHECK FRAGMENT ORDER AND HYPHENS";
  }
  return null;
}
