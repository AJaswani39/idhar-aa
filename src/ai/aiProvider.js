const reasons = {
  disabled: "AI is disabled",
  disconnected: "Connect a Puter account first",
  unavailable: "Puter is unavailable",
  cancelled: "Connection was cancelled",
  network: "Puter could not be reached",
  quota: "Puter usage allowance or rate limit reached",
  model: "Selected model is unavailable or does not support this request",
  timeout: "The request timed out",
  invalid: "The reply did not pass validation",
  limit: "Session request limit reached",
  busy: "An earlier request is still active",
  stale: "The request is no longer current",
  context: "The fictional context is too large",
};

export function providerError(code) {
  return Object.assign(new Error(reasons[code]), { code });
}

export function normalizeProviderError(error) {
  const code = error?.code ?? error?.error?.code ?? (typeof error?.error === "string" ? error.error : null);
  if (Object.hasOwn(reasons, code)) return providerError(code);
  const details = String(code ?? "") + " " + (typeof error?.message === "string" ? error.message : "");
  if (/cancel|popup_(?:closed|blocked)|window_closed|denied/i.test(details)) return providerError("cancelled");
  if (/reauth|auth_required|unauthoriz|not.signed|token_auth|\b401\b/i.test(details)) return providerError("disconnected");
  if (/quota|allowance|credit|balance|usage.limit|\b40[23]\b|\b429\b|rate.limit/i.test(details)) return providerError("quota");
  if (/timeout|timed.out/i.test(details)) return providerError("timeout");
  if (/model|output.?format|json.?schema/i.test(details)) return providerError("model");
  if (/network|fetch|offline/i.test(details)) return providerError("network");
  return providerError("unavailable");
}
