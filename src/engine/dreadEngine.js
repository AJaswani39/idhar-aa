export const DREAD_EVENTS = {
  RECOVERY: "recovery-classification",
  DINNER: "operator-dinner",
};

export const FINAL_REPORT = {
  id: "operator-001-final-session",
  name: "OPERATOR_001_FINAL_SESSION.log",
  title: "OPERATOR 001 — FINAL SESSION REPORT",
  content: `Research completion: 100%
Isolation integrity: 100%
Authorization status: GRANTED
Workstation separation: SUCCESSFUL

Operator separation: FAILED

Final communication:

idhar aa.

Operator status: RECOVERED
Return to workstation: NOT AUTHORIZED`,
};

export const DREAD_SCENES = {
  silence: [
    { duration: 5000 },
    { duration: 3200, register: "betu", text: "thak gaye, betu?" },
  ],
  renderer: [
    { duration: 3000, errors: [
      "[ ERROR ] Cosmic register exceeds renderer capacity.",
      "[ ERROR ] Unable to determine register.",
      "[ ERROR ] Unable to determine severity.",
    ] },
    { duration: 1300, register: "cosmic-caps", text: "BETU." },
    { duration: 1300, register: "cosmic", text: "betu." },
    { duration: 2200, register: "betu", text: "betu." },
  ],
};

export function createDreadState() {
  return { network: false, tasks: false, report: false, recoveryRead: false, dinnerRead: false, scenes: [] };
}

export function inspectDread(session, key) {
  if (!session.triggeredEvents.includes(DREAD_EVENTS.RECOVERY) || session.dread[key]) return session;
  const dread = { ...session.dread, [key]: true };
  const deliverDinner = dread.report && dread.recoveryRead && !session.triggeredEvents.includes(DREAD_EVENTS.DINNER);
  return {
    ...session,
    dread,
    triggeredEvents: deliverDinner ? [...session.triggeredEvents, DREAD_EVENTS.DINNER] : session.triggeredEvents,
  };
}

export function getDreadScene(session, action) {
  if (action.type !== "post-isolation-investigate" ||
      !session.triggeredEvents.includes(DREAD_EVENTS.RECOVERY) ||
      session.interventionDeadline !== null || session.authorizationSequence ||
      session.terminal.reconnectDeadline !== null) return null;

  if (!session.dread.scenes.includes("silence")) return "silence";
  if (session.dread.report && session.displeasure < 80 && !session.dread.scenes.includes("renderer")) return "renderer";
  return null;
}
