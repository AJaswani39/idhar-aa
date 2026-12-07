import { useEffect } from "react";

export default function useAnticipation(cue, onAnticipate, delay = 1100) {
  useEffect(() => {
    if (!cue || !onAnticipate) return;
    const timer = setTimeout(() => {
      if (!document.hidden) onAnticipate(cue);
    }, delay);
    return () => clearTimeout(timer);
  }, [cue, delay, onAnticipate]);
}
