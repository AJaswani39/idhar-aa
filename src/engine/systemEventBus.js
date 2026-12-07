export function appendSystemEvents(logs, events, time) {
  const seen = new Set(logs.map(({ id }) => id));
  const newEvents = [];
  for (const event of events) {
    if (seen.has(event.id)) continue;
    seen.add(event.id);
    newEvents.push({ category: "SYSTEM", kind: "SYSTEM_EVENT", source: "SESSION", time, ...event });
  }
  return newEvents.length ? [...logs.filter(({ source }) => source !== "SESSION"),
    ...[...logs.filter(({ source }) => source === "SESSION"), ...newEvents].slice(-64)] : logs;
}
