import { useEffect } from "react";
import { IDLE_DELAY_MS, MESSAGE_DURATION_MS } from "./engine/behaviorEngine";

export default function useCosmicNarrative({ session, dispatch, cosmicSilence, communicationId, workstationInactive }) {
  const { interventionDeadline, terminal, behavior, story } = session;
  const { reconnectDeadline } = terminal;
  const authorizationDeadline = session.authorizationSequence?.deadline;
  const inactivityOccurred = behavior.triggeredEvents.includes("inactivity");

  useEffect(() => {
    if (cosmicSilence || interventionDeadline === null) return;
    const timer = setTimeout(() => {
      dispatch({ type: "intervention-due", deadline: interventionDeadline });
    }, Math.ceil(Math.max(0, interventionDeadline - performance.now())));
    return () => clearTimeout(timer);
  }, [cosmicSilence, dispatch, interventionDeadline]);

  useEffect(() => {
    if (cosmicSilence || reconnectDeadline === null) return;
    const timer = setTimeout(() => {
      dispatch({ type: "reconnect-due", deadline: reconnectDeadline });
    }, Math.ceil(Math.max(0, reconnectDeadline - performance.now())));
    return () => clearTimeout(timer);
  }, [cosmicSilence, dispatch, reconnectDeadline]);

  useEffect(() => {
    if (cosmicSilence || authorizationDeadline === undefined) return;
    const timer = setTimeout(() => {
      dispatch({ type: "authorization-step", deadline: authorizationDeadline });
    }, Math.ceil(Math.max(0, authorizationDeadline - performance.now())));
    return () => clearTimeout(timer);
  }, [authorizationDeadline, cosmicSilence, dispatch]);

  useEffect(() => {
    if (cosmicSilence || !communicationId) return;
    const timer = setTimeout(() => {
      dispatch({ type: "dismiss-communication", id: communicationId });
    }, MESSAGE_DURATION_MS);
    return () => clearTimeout(timer);
  }, [communicationId, cosmicSilence, dispatch]);

  useEffect(() => {
    if (cosmicSilence || workstationInactive || story.chapter < 3 || inactivityOccurred) return;
    let timer;

    function resetIdleTimer() {
      clearTimeout(timer);
      if (document.hidden) return;
      timer = setTimeout(() => {
        if (!document.hidden) dispatch({ type: "inactivity-due" });
      }, IDLE_DELAY_MS);
    }

    document.addEventListener("visibilitychange", resetIdleTimer);
    // Interactions with the game count. Pointer movement alone does not.
    const game = document.getElementById("root");
    game?.addEventListener("click", resetIdleTimer);
    game?.addEventListener("pointerdown", resetIdleTimer);
    game?.addEventListener("keydown", resetIdleTimer);
    game?.addEventListener("input", resetIdleTimer);
    resetIdleTimer();

    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", resetIdleTimer);
      game?.removeEventListener("click", resetIdleTimer);
      game?.removeEventListener("pointerdown", resetIdleTimer);
      game?.removeEventListener("keydown", resetIdleTimer);
      game?.removeEventListener("input", resetIdleTimer);
    };
  }, [cosmicSilence, dispatch, inactivityOccurred, story.chapter, workstationInactive]);
}
