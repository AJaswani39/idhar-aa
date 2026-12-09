import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from "react";
import { createSocialSession } from "../engine/socialSession";
import { aiSettings } from "../ai/aiSettings";
import { createNPCResponseEngine } from "../ai/npcResponseEngine";

const preferenceKey = "coneos.keenchhit.notifications";
function readNotificationPreference() {
  try { return localStorage.getItem(preferenceKey) !== "off"; } catch { return true; }
}

export function useSocialSession(environment) {
  const [social] = useState(() => createSocialSession({ engine: createNPCResponseEngine(aiSettings.provider), settings: aiSettings, notificationEnabled: readNotificationPreference() }));
  const state = useSyncExternalStore(social.subscribe, social.getSnapshot);
  useLayoutEffect(() => {
    const unsubscribe = aiSettings.onInvalidate(social.cancelGeneration);
    return () => { unsubscribe(); social.dispose(); };
  }, [social]);
  useLayoutEffect(() => { social.configure(environment); }, [environment, social]);
  useEffect(() => {
    try { localStorage.setItem(preferenceKey, state.notificationEnabled ? "on" : "off"); } catch { /* Optional settings storage. */ }
  }, [state.notificationEnabled]);
  return { state, social };
}
