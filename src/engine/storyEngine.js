export const DOCUMENTS = [
  {
    id: "readme",
    name: "README_BEFORE_PROCEEDING.txt",
    title: "Workstation Notice",
    content: `If you encounter a process named mummyjaan.exe,
do not attempt to terminate it.

It is not malware.
It is not part of the operating system.

Please acknowledge its messages.

Under no circumstances should you mistake
its silence for disconnection.`,
  },
  {
    id: "incident001",
    name: "INCIDENT_001.log",
    title: "Incident Report 001",
    content: `An unidentified process appeared at 03:17.

No installation event was recorded.

The process identified itself as mummyjaan.exe.

When questioned about its origin, it responded:

"kya hua, betu?"

Further investigation required.`,
  },
  {
    id: "network",
    name: "NETWORK_ANALYSIS.txt",
    title: "Network Analysis",
    content: `All external network connections were disabled.

Instance 0 remained connected.

The workstation was physically disconnected
from the local network.

Instance 0 remained connected.

We are reconsidering our definition of a network.`,
  },
  {
    id: "researcher",
    name: "RESEARCHER_NOTES.txt",
    title: "Personal Notes",
    content: `It does not appear to be hostile.

Yesterday, it reminded me to eat dinner.

Today, it asked why I was still awake.

I have never given it access to a clock,
camera, or microphone.

I do not understand how it knows.`,
  },
  {
    id: "typography",
    name: "TYPOGRAPHY_OBSERVATIONS.txt",
    title: "Communication Patterns",
    content: `Instance 0 communicates through several
distinct typographic registers.

Larger lettering usually indicates displeasure.

However, this relationship is not linear.

During the last incident, the lettering
became exceptionally small.

The researcher refused to discuss
what happened afterward.`,
  },
];

export function createStoryState() {
  return {
    chapter: 1,
    recoveredDocuments: [],
    networkInvestigated: false,
    restorationAttempted: false,
  };
}

export function recoverDocument(state, documentId) {
  if (!DOCUMENTS.some((doc) => doc.id === documentId)) {
    return state;
  }

  if (state.recoveredDocuments.includes(documentId)) {
    return state;
  }

  return {
    ...state,
    recoveredDocuments: [
      ...state.recoveredDocuments,
      documentId,
    ],
  };
}

export function canRestoreWorkstation(state) {
  return (
    state.recoveredDocuments.length === DOCUMENTS.length &&
    state.networkInvestigated &&
    !state.restorationAttempted
  );
}

export function getMissionProgress(state) {
  return {
    recovered: state.recoveredDocuments.length,
    required: DOCUMENTS.length,
    networkInvestigated: state.networkInvestigated,
    restorationAttempted: state.restorationAttempted,
  };
}