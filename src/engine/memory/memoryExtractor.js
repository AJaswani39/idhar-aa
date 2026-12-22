import { BEHAVIOR_MESSAGES } from "../behaviorEngine.js";
import { FACTS, PROGRAM_GUIDANCE, TOPICS } from "./memoryRules.js";

export function memoryTopics(text) {
  return Object.entries(TOPICS).filter(([, [pattern]]) => pattern.test(text)).map(([topic]) => topic);
}

export function extractInteraction(text, response = "") {
  const topics = memoryTopics(text);
  if (!topics.length) return null;
  const commitment = /\b(?:i promise|i commit|i will)\b[^.!?\n]{0,90}\b(?:check|review|inspect|read|verify)\b/i.test(text)
    ? "investigate" : /\b(?:i promise|i commit|i will)\b[^.!?\n]{0,90}\b(?:acknowledge|listen)\b/i.test(text) ? "acknowledge" : null;
  const claim = /\bi (?:successfully )?(?:disconnected|terminated) (?:instance (?:0|zero)|mummyjaan(?:\.exe)?|the cosmic network)\b/i.test(text)
    ? "operator-endpoint-disconnected" : null;
  const guidance = [
    ["eventViewer", /\b(?:check|review|consult|open|use) (?:the )?event viewer\b/i],
    ["timestamps", /\b(?:record|compar\w*|keep|retain|preserv\w*)\b.{0,80}\b(?:timestamps?|clock readings?|readings?|order)\b/i],
    ["evidence", /\b(?:original (?:record|report|observations?)|observations? you can verify)\b/i],
    ["independent", /\b(?:independent record|second source|independent evidence)\b/i],
    ["legal", /\bevidence from the allegation\b/i],
  ].find(([, pattern]) => !/\b(?:do not|don.t|never)\s+(?:check|review|consult|open|use)\b/i.test(response) && pattern.test(response))?.[0] ?? null;
  const speculation = Boolean(claim) || topics.includes("theory");
  const category = commitment ? "COMMITMENT" : speculation ? "SPECULATION" : topics.some((topic) =>
    ["temporal", "endpoint", "investigation", "workstation"].includes(topic)) ? "INVESTIGATIVE" :
    /\?/.test(text) || topics.includes("law") ? "CONVERSATIONAL" : "SOCIAL";
  const summary = commitment ? "The operator stated an intention to " + (commitment === "investigate" ? "check evidence." : "acknowledge guidance.") :
    claim ? "The operator claimed to disconnect the underlying connection." :
      guidance ? "The NPC recommended " + PROGRAM_GUIDANCE[guidance] + "." :
        "A fictional exchange concerned " + TOPICS[topics[0]][1] + ".";
  return { topics, commitment, claim, guidance, category, summary };
}

export function projectMemorySignals(run) {
  const { behavior } = run.session;
  const fromLog = run.contamination.logs.filter(({ source, kind }) => source === "SESSION" &&
    Object.hasOwn(FACTS, kind) && FACTS[kind].visibility === "SHARED").map(({ id, kind, time }) => ({ id, kind, time }));
  const actions = [];
  for (const id of behavior.cooperation) {
    if (id.startsWith("acknowledge:")) actions.push({ id: "behavior-" + id, kind: "INSTRUCTION_ACKNOWLEDGED" });
    else if (/^(research:|investigate-network$|inspect-instance$)/.test(id)) {
      actions.push({ id: "behavior-" + id, kind: "INVESTIGATION_RECORDED" });
    }
  }
  for (const id of behavior.triggeredEvents) {
    if (BEHAVIOR_MESSAGES[id]?.warning) actions.push({ id: "behavior-warning-" + id, kind: "WARNING_ISSUED" });
    if (id === "acknowledgement") actions.push({ id: "behavior-" + id, kind: "RECONCILIATION_ACKNOWLEDGED" });
  }
  return [...fromLog, ...actions];
}
