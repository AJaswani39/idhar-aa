import { useEffect } from "react";

export default function useAnticipation(cue, onAnticipate) {
  useEffect(() => {
    if (!cue || !onAnticipate) return;
    const timer = setTimeout(() => {
      if (!document.hidden) onAnticipate(cue);
    }, 1100);
    return () => clearTimeout(timer);
  }, [cue, onAnticipate]);
}
