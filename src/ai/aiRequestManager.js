import { normalizeProviderError, providerError } from "./aiProvider.js";

export function createRequestManager({ provider, offline, validate, timeout = 15000 }) {
  let session = 0;
  let used = 0;
  let generation = 0;
  let active;
  let transport;
  let previous;

  function reset() {
    session++;
    used = 0;
    previous = undefined;
    cancel();
  }

  function cancel() {
    previous = undefined;
    active?.invalidate();
    active = undefined;
  }

  function generate(request, { enabled, model, limit, preferOffline = false }) {
    const key = JSON.stringify([enabled, model, preferOffline, request.messages, request.schema]);
    if (active?.key === key) return active.promise;
    if (previous?.key === key) return previous.promise;

    const id = session + ":" + ++generation;
    const start = performance.now();
    const fallback = (reason) => ({
      id, provider: "offline", model: null, replies: offline.generate(request), fallback: reason,
      latency: Math.round(performance.now() - start), count: used,
    });
    if (preferOffline) return Promise.resolve(fallback(null));
    if (active || transport) return Promise.resolve(fallback("busy"));
    if (!enabled) return Promise.resolve(fallback("disabled"));
    if (!provider.available()) return Promise.resolve(fallback("unavailable"));
    if (!provider.signedIn()) return Promise.resolve(fallback("disconnected"));
    if (!model) return Promise.resolve(fallback("model"));
    if (used >= limit) return Promise.resolve(fallback("limit"));
    if (new TextEncoder().encode(JSON.stringify(request.messages)).length > 14000) return Promise.resolve(fallback("context"));

    used++;
    const controller = new AbortController();
    let invalidate;
    const invalidated = new Promise((resolve) => { invalidate = () => {
      resolve({ id, stale: true });
      controller.abort(providerError("stale"));
    }; });
    let timer;
    const expiry = new Promise((resolve) => { timer = setTimeout(() => {
      resolve(fallback("timeout"));
      controller.abort(providerError("timeout"));
    }, timeout); });
    const flight = Promise.resolve().then(() => {
      if (active?.id !== id) throw providerError("stale");
      return provider.generate(request, model, controller.signal);
    });
    transport = flight;
    const response = flight.then((value) => {
      if (active?.id !== id) return { id, stale: true };
      const replies = validate(value.text, request);
      return { id, provider: provider.id, model, replies, usage: value.usage, count: used,
        latency: Math.round(performance.now() - start) };
    }).catch((error) => active?.id === id ? fallback(normalizeProviderError(error).code) : { id, stale: true })
      .finally(() => { if (transport === flight) transport = undefined; });

    const promise = Promise.race([response, expiry, invalidated]).finally(() => {
      clearTimeout(timer);
      if (active?.id === id) active = undefined;
    });
    active = { id, key, promise, invalidate };
    previous = { key, promise };
    return promise;
  }

  return { generate, reset, cancel, requestCount: () => used };
}
