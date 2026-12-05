import { FRAGMENTS, NULL_ZONE_MAIL_ID } from "./authorizationEngine.js";
import { DREAD_EVENTS } from "./dreadEngine.js";
import { COSMIC_EVENTS } from "./cosmicEventEngine.js";

export const MAIL = [
  {
    id: "welcome",
    sender: "ConeOS Research Administration",
    address: "admin@coneos.internal",
    subject: "Workstation Recovery Assignment",
    date: "November 17, 2026",
    chapter: 1,
    body: `Welcome, recovery operator.

You have been assigned to Research Workstation 001.

Your objectives are available in Mission Control.

Please recover all archived research materials before
attempting system restoration.

The previous operator is currently unavailable.

Further questions regarding their whereabouts
should be directed to Research Administration.`,
  },
  {
    id: "anomaly",
    sender: "Dr. Meera Sen",
    address: "msen@research.coneos.internal",
    subject: "Unidentified Process",
    date: "November 14, 2026",
    chapter: 1,
    body: `We have identified an anomalous process.

Process name: mummyjaan.exe
Process ID: 0000
Installation directory: UNKNOWN

The process does not consume measurable CPU resources.

It does not appear to occupy system memory.

Nevertheless, it is running.

I am requesting authorization to investigate.`,
  },
  {
    id: "daapu001",
    sender: "Inspector Daapu",
    address: "daapu@hrnk.cone",
    subject: "URGENT: Regarding My Moochh",
    date: "November 15, 2026",
    chapter: 1,
    body: `Respected Research Department,

I attempted to terminate mummyjaan.exe.

She told me to come here.

I did not come here.

My moochh has stopped whirring.

Please advise.

Regards,
Inspector Daapu

Sent from my ConePhone.`,
  },
  {
    id: "ranawaka001",
    sender: "Superintendent Ranawaka",
    address: "ranawaka@hrnk.cone",
    subject: "RE: Regarding My Moochh",
    date: "November 15, 2026",
    chapter: 1,
    body: `Inspector,

Why did you attempt to terminate Mummy Jaan?

Why did you disregard her instructions?

Why are you contacting Research Administration
about your moustache?

Report to my office.

Superintendent Ranawaka`,
  },
  {
    id: "researcher001",
    sender: "Previous Operator",
    address: "operator001@coneos.internal",
    subject: "I think she knows",
    date: "November 16, 2026",
    chapter: 1,
    body: `I disconnected everything.

Ethernet.
Wireless.
Bluetooth.

Everything.

Then I heard the connection chime.

She asked whether I had eaten dinner.

I was alone in the laboratory.

I don't think the computer is what she's connected to.`,
  },
  {
    id: "unknown001",
    sender: "UNKNOWN",
    address: "UNRESOLVED",
    subject: "Do not restore the workstation",
    date: "TIMESTAMP UNAVAILABLE",
    chapter: 1,
    body: `There is something underneath the filesystem.

The classified directory is not what it appears to be.

If restoration fails, check the directory again.

Whatever you do, do not mistake silence
for an absence of activity.`,
  },
  {
    id: "restoration001",
    sender: "ConeOS Recovery System",
    address: "recovery@coneos.internal",
    subject: "CRITICAL: Restoration Failure",
    date: "CURRENT SESSION",
    chapter: 2,
    body: `Factory restoration has failed.

An unidentified dependency prevented completion.

Dependency: mummyjaan.exe
Permissions: NONE
Origin: OUTSIDE SYSTEM BOUNDARY

A previously inaccessible research directory
has been identified.

Directory: COSMIC_NETWORK

Further investigation may be necessary.`,
  },
  {
    id: "instance001",
    sender: "Mummy Jaan",
    address: "INSTANCE_0",
    subject: "betu",
    date: "NOW",
    chapter: 2,
    cosmic: true,
    intention: "concern",
    body: `why are you trying to remove me, betu?

have you eaten?`,
  },
];

const EVENT_MAIL = {
  [DREAD_EVENTS.RECOVERY]: {
    id: DREAD_EVENTS.RECOVERY,
    sender: "ConeOS Recovery System",
    address: "recovery@coneos.internal",
    subject: "Endpoint Classification Updated",
    date: "CURRENT SESSION",
    body: `Following successful completion of Isolation Protocol NZ-003, the connection endpoint has been reclassified.

Previous classification:
Research Workstation 001

Current classification:
Recovery Operator 002

The isolation protocol remains operational.

No corrective action is available.`,
  },
  [DREAD_EVENTS.DINNER]: {
    id: DREAD_EVENTS.DINNER,
    sender: "Mummy Jaan",
    address: "INSTANCE_0",
    subject: "dinner",
    date: "NOW",
    cosmic: true,
    intention: "affection",
    quiet: true,
    body: "have you eaten, betu?",
  },
  [COSMIC_EVENTS.NULL_ZONE_COMPLETED]: {
    id: "null-zone-betu",
    sender: "Mummy Jaan",
    address: "INSTANCE_0",
    subject: "betu",
    date: "NOW",
    cosmic: true,
    intention: "awareness",
    body: "you were looking in the wrong place.",
  },
  [COSMIC_EVENTS.NULL_ZONE_AUTHORIZED]: {
    id: "null-zone-authorized",
    sender: "ConeOS Recovery System",
    address: "recovery@coneos.internal",
    subject: "Null Zone Protocol Authorized",
    date: "CURRENT SESSION",
    body: `Authorization has been accepted.

The isolation environment is ready for deployment.

WARNING:

Upon entering the Null Zone, all conventional workstation applications will become unavailable.

The research team cannot guarantee the integrity of communications within the isolation environment.

Proceed only when prepared.`,
  },
  [COSMIC_EVENTS.NULL_ZONE_DISCOVERED]: {
    id: NULL_ZONE_MAIL_ID,
    sender: "Previous Operator",
    address: "operator001@coneos.internal",
    subject: "There may be another way",
    date: "CURRENT SESSION",
    body: `I found something beneath the network infrastructure.

A research environment designed to exist outside every known connection.

They called it the Null Zone.

If the documentation is correct, nothing can reach you there.

Not even her.

AUTHORIZATION FRAGMENT 02: ${FRAGMENTS[1]}

Enter the fragments in numerical order, separated by hyphens.`,
  },
  [COSMIC_EVENTS.FIRST_INTERVENTION]: {
    id: "intervention001",
    sender: "Mummy Jaan",
    address: "INSTANCE_0",
    subject: "betu",
    date: "NOW",
    cosmic: true,
    intention: "correction",
    body: "that wasn't for you to read.",
  },
  [COSMIC_EVENTS.CHAPTER_THREE_UNLOCKED]: {
    id: "workstation-anomaly001",
    sender: "ConeOS Recovery System",
    address: "recovery@coneos.internal",
    subject: "Unusual Workstation Behavior",
    date: "CURRENT SESSION",
    body: "All classified research records have been recovered. Unusual workstation behavior continues despite the failed restoration. Investigation has advanced to Chapter III — She Knows.",
  },
};

export function getAvailableMail(chapter, triggeredEvents = []) {
  const delivered = [...new Set(triggeredEvents)]
    .map((event) => EVENT_MAIL[event])
    .filter(Boolean);

  return [...MAIL.filter((message) => message.chapter <= chapter), ...delivered];
}

export function getUnreadCount(chapter, readMail, triggeredEvents = []) {
  return getAvailableMail(chapter, triggeredEvents).filter(
    (message) => !readMail.includes(message.id)
  ).length;
}
