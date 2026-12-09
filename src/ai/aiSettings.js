import { createPuterProvider } from "./puterProvider.js";
import { normalizeProviderError } from "./aiProvider.js";

export function createAISettings(provider = createPuterProvider()) {
  let state = { enabled: false, status: "DISCONNECTED", ready: false, busy: false, models: [], model: "", limit: 5, notice: "" };
  let revision = 0;
  const listeners = new Set();
  const invalidations = new Set();
  function publish(changes) {
    state = { ...state, ...changes };
    listeners.forEach((listener) => listener());
  }
  function invalidate() {
    revision++;
    invalidations.forEach((listener) => listener());
  }
  async function operation(work, failureStatus) {
    const ticket = ++revision;
    publish({ busy: true, notice: "" });
    try {
      const result = await work();
      if (ticket === revision) publish({ ...result, busy: false });
    } catch (error) {
      if (ticket === revision) {
        const reason = normalizeProviderError(error);
        const status = reason.code === "disconnected" ? "DISCONNECTED" : failureStatus;
        publish({ busy: false, status, notice: reason.message });
      }
    }
  }
  async function discover() {
    const models = await provider.listModels();
    return { models, model: models.some(({ id }) => id === state.model) ? state.model : models[0]?.id ?? "",
      status: "CONNECTED", notice: models.length ? "Model catalogue available. No AI credits used." : "No suitable text models are available." };
  }
  return {
    provider,
    getSnapshot: () => state,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    onInvalidate(listener) { invalidations.add(listener); return () => invalidations.delete(listener); },
    enable() {
      if (state.enabled && state.ready || state.busy) return;
      publish({ enabled: true });
      return operation(async () => {
        await provider.prepare();
        return { ready: true, status: provider.signedIn() ? "CONNECTED" : "DISCONNECTED" };
      }, "UNAVAILABLE");
    },
    disable() {
      invalidate();
      publish({ enabled: false, ready: false, status: "DISCONNECTED", busy: false, models: [], model: "", notice: "" });
    },
    connect() {
      if (!state.enabled || !state.ready || state.busy) return;
      return operation(async () => {
        await provider.connect();
        return { status: "CONNECTED", notice: "Account connected. Test the connection to load available models." };
      }, "DISCONNECTED");
    },
    disconnect() {
      if (!state.enabled || !state.ready || state.busy) return;
      invalidate();
      publish({ models: [], model: "", status: "DISCONNECTED" });
      return operation(async () => {
        await provider.disconnect();
        return { status: "DISCONNECTED", notice: "Account disconnected." };
      }, "UNAVAILABLE");
    },
    testConnection() {
      if (!state.enabled || state.status !== "CONNECTED" || state.busy) return;
      return operation(discover, "UNAVAILABLE");
    },
    selectModel(model) {
      if (state.models.some(({ id }) => id === model)) {
        invalidate();
        publish({ model });
      }
    },
    setLimit(limit) {
      if (Number.isInteger(limit) && limit >= 1 && limit <= 20) publish({ limit });
    },
  };
}

export const aiSettings = createAISettings();
