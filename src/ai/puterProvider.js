import { normalizeProviderError, providerError } from "./aiProvider.js";

const importSdk = () => import("@heyputer/puter.js").then(({ puter }) => puter);

function modelPrice(model) {
  const { costs, input_cost_key, output_cost_key } = model;
  if (!costs || !Number.isFinite(costs.tokens) || costs.tokens <= 0 ||
    model.costs_currency !== "usd-cents" ||
    !Number.isFinite(costs[input_cost_key]) || !Number.isFinite(costs[output_cost_key])) return Infinity;
  return (costs[input_cost_key] + costs[output_cost_key]) / costs.tokens;
}

export function selectTextModels(models) {
  return models.filter((entry) => entry && typeof (entry.puterId ?? entry.id) === "string" &&
    (!entry.modalities?.input || entry.modalities.input.includes("text")) &&
    (!entry.modalities?.output || entry.modalities.output.includes("text")) &&
    (entry.max_tokens == null || entry.max_tokens >= 600) &&
    (entry.context == null || entry.context >= 8192) &&
    entry.structured_output !== false)
    .map((entry) => ({ id: entry.puterId ?? entry.id, name: entry.name ?? entry.id, price: modelPrice(entry),
      fast: /mini|nano|flash|haiku|small|lite|instant/i.test(entry.id ?? "") }))
    .sort((a, b) => Number(b.fast) - Number(a.fast) || a.price - b.price || a.id.localeCompare(b.id))
    .filter((entry, index, all) => all.findIndex(({ id }) => id === entry.id) === index)
    .map(({ id, name }) => ({ id, name: typeof name === "string" ? name : id }));
}

export function createPuterProvider(load = importSdk) {
  let sdk;
  let preparing;
  const signedIn = () => Boolean(sdk?.auth.isSignedIn());
  async function call(operation) {
    try { return await operation(); } catch (error) { throw normalizeProviderError(error); }
  }

  return {
    id: "puter",
    available: () => Boolean(sdk),
    signedIn,
    prepare() {
      preparing ??= Promise.resolve().then(load).then((value) => {
        sdk = value;
        if (!sdk?.auth || !sdk.ai) {
          sdk = undefined;
          throw providerError("unavailable");
        }
      }).catch(() => {
        preparing = undefined;
        throw providerError("unavailable");
      });
      return preparing;
    },
    connect() {
      if (!sdk) return Promise.reject(providerError("unavailable"));
      return call(async () => {
        if (!signedIn()) await sdk.auth.signIn();
        if (!signedIn()) throw providerError("cancelled");
      });
    },
    disconnect: () => call(() => sdk?.auth.signOut()),
    listModels: () => call(async () => {
      if (!signedIn()) throw providerError("disconnected");
      const models = await sdk.ai.listModels();
      if (!Array.isArray(models)) throw providerError("model");
      return selectTextModels(models);
    }),
    generate: (request, model, signal) => call(async () => {
      if (!signedIn()) throw providerError("disconnected");
      const response = await sdk.ai.chat(request.messages, {
        model, normalize: true, max_tokens: 600, signal,
        outputFormat: { type: "json_schema", name: "npc_replies", strict: true, schema: request.schema },
      });
      if (response?.finish_reason !== "stop" || response.message?.refusal ||
        typeof response.message?.content !== "string") throw providerError("invalid");
      const detail = response.usageDetails;
      const usage = {};
      for (const key of ["inputTokens", "outputTokens"]) {
        if (Number.isFinite(detail?.[key]) && detail[key] >= 0) usage[key] = detail[key];
      }
      return { text: response.message.content, usage };
    }),
  };
}
