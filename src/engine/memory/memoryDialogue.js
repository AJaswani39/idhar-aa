import { PROGRAM_GUIDANCE, TOPICS } from "./memoryRules.js";

export function groundedRecall(memory, characterId) {
  if (memory.verification === "VERIFIED_EVENT") {
    if (memory.topics.includes("endpoint")) return "The verified record shows that the operator endpoint stayed connected.";
    if (memory.topics.includes("temporal")) return "The workstation recorded a temporal anomaly. Let’s compare it with the current reading.";
    if (memory.topics.includes("investigation")) return "The workstation recorded a manifestation report. Let’s compare the observations.";
    return "There is a verified workstation record worth checking here.";
  }
  if (memory.resolvedClaim || memory.verification === "PLAYER_STATEMENT" || memory.verification === "UNVERIFIED_OPINION") return "";
  const style = characterId === "daapu" ? "Re, " : characterId === "prius" ? "Bestie, " : "";
  if (memory.guidance && PROGRAM_GUIDANCE[memory.guidance]) {
    return (style || "") + (style ? "did" : "Did") + " you follow up on " + PROGRAM_GUIDANCE[memory.guidance] + "?";
  }
  const topic = TOPICS[memory.topics[0]]?.[1] ?? "this question";
  if (!memory.crossThread) return "Let’s continue with " + topic + ".";
  return style + (style ? "we" : "We") + " discussed " + topic + " in an earlier thread.";
}
