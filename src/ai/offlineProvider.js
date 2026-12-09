const variants = {
  daapu: [
    ["professional", "Re. Write down what you observed and when it happened. Compare independent records before drawing a conclusion."],
    ["professional", "Keep the original record, re. A label in Task Manager is one observation. Check it against a second source."],
  ],
  prius: [
    ["wry", "Bestie, I would separate the evidence from the allegation before anyone drafts a closing argument. 😌"],
    ["wry", "Bestie, a confident claim still needs evidence. Give me the record and we can work out what it actually supports. 😌"],
  ],
  "instance-0": [
    ["warm", "haan, betu. tell me what you saw."],
    ["warm", "theek hai, betu. take your time."],
  ],
  ranawaka: [["professional", "Preserve the original report and include only observations you can verify."]],
  rossi: [["professional", "Establish the timeline and record conflicting accounts separately."]],
  smugolini: [["wry", "An impressive theory. I would still like to see the report."]],
  raahu: [["warm", "Let's look at the original record together."]],
};

export const offlineProvider = {
  id: "offline",
  available: () => true,
  signedIn: () => false,
  connect: async () => {},
  disconnect: async () => {},
  listModels: async () => [],
  generate({ packets, topic, communityId }) {
    let variation = 0;
    for (const character of topic) variation = (variation + character.codePointAt(0)) % 65536;
    return packets.map((packet) => {
      const characterId = packet.character.id;
      const lines = variants[characterId] ?? [["neutral", "I can describe what I observed. I would leave the rest open."]];
      const [tone, template] = lines[variation % lines.length];
      const fact = packet.canon.find(({ kind, summary }) => kind !== "harmonic" && summary.length < 180);
      const body = characterId === "instance-0" ? template :
        fact ? template + " " + fact.summary :
          communityId === "cosmictime" ? template + " Keep the observed clock reading with your notes." : template;
      return { characterId, body, replyToId: null, tone };
    });
  },
};
