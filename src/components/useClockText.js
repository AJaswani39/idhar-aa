import { useEffect, useState } from "react";
import { cosmicTimeText } from "../engine/cosmicTime";

function formatClock(time, format) {
  return format === "12" ? time.replace(/^([01]\d|2[0-3]):([0-5]\d:[0-5]\d)$/, (_, hours, rest) =>
    `${Number(hours) % 12 || 12}:${rest} ${Number(hours) < 12 ? "AM" : "PM"}`) : time;
}

export function useClockText(clock, format) {
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    if (clock.mode === "frozen" || clock.display !== null) return;
    const timer = setInterval(() => setNow(performance.now()), 250);
    return () => clearInterval(timer);
  }, [clock.display, clock.mode]);
  return formatClock(cosmicTimeText(clock, Math.max(now, clock.anchor ?? 0)), format);
}
