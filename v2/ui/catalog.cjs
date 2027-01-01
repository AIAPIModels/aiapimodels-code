const { join } = require("node:path");
const series = [
  ["gpt", "GPT", /^(gpt|o\d|codex|chatgpt)/i],
  ["claude", "Claude", /^claude/i],
  ["gemini", "Gemini", /^gemini/i],
  ["deepseek", "DeepSeek", /^deepseek/i],
  ["qwen", "Qwen", /^qwen/i],
  ["glm", "GLM", /^glm/i],
  ["grok", "Grok", /^grok/i],
  ["kimi", "Kimi", /^(kimi|moonshot)/i],
  ["minimax", "MiniMax", /^minimax/i],
  ["mimo", "MiMo", /^mimo/i],
  ["hy", "混元", /^(hy\d|hunyuan)/i],
  ["other", "其他", /.*/],
];
function select(publicModels, allowed) {
  const seen = new Set();
  return publicModels
    .filter((m) => {
      if (
        !m ||
        m.kind !== "文本" ||
        m.available !== true ||
        m.tool_call === false ||
        m.supportsTools === false ||
        !Array.isArray(m.formats) ||
        !m.formats.some((x) =>
          ["openai-chat", "openai-responses", "anthropic-messages"].includes(x),
        )
      )
        return false;
      if (
        typeof m.name !== "string" ||
        !/^[\w][\w.\/:+-]{0,180}$/.test(m.name) ||
        seen.has(m.name) ||
        (allowed && !allowed.has(m.name))
      )
        return false;
      seen.add(m.name);
      return true;
    })
    .map(({ name, context, maxOutput, formats, chatImages }) => ({
      name,
      context,
      maxOutput,
      formats,
      chatImages,
    }));
}
async function sync(secret, signal, request = fetch) {
  const common = {
    redirect: "error",
    credentials: "omit",
    cache: "no-store",
    signal: AbortSignal.any([signal, AbortSignal.timeout(18000)]),
  };
  const [account, market] = await Promise.all([
    request("https://api.aiapimodels.com/v1/models", {
      ...common,
      headers: { Authorization: "Bearer " + secret },
    }),
    request("https://www.aiapimodels.com/api/portal", common),
  ]);
  if (!account.ok || !market.ok) throw Error("catalog");
  const { data, has_more } = await account.json(),
    { models } = await market.json();
  if (!Array.isArray(data) || has_more || !Array.isArray(models))
    throw Error("catalog");
  const result = select(models, new Set(data.map((x) => x.id)));
  if (!result.length) throw Error("empty");
  return result;
}
function configuration(models, proxy) {
  const provider = {};
  let first;
  for (const [slug, name] of series) {
    const group = models.filter(
      (m) => series.find(([, , p]) => p.test(m.name))[0] === slug,
    );
    for (const m of group) {
      const has = (x) => m.formats.includes(x);
      const adapter =
        slug === "claude" && has("anthropic-messages")
          ? "anthropic"
          : slug === "gpt" && has("openai-responses")
            ? "openai"
            : has("openai-chat")
              ? "openai-compatible"
              : has("openai-responses")
                ? "openai"
                : "anthropic";
      const key = "aim-" + slug + "-" + adapter;
      const entry = (provider[key] ??= {
        name,
        npm: "@ai-sdk/" + adapter,
        options: { apiKey: proxy.token, baseURL: proxy.origin + "/v1" },
        models: Object.create(null),
      });
      entry.models[m.name] = {
        name: m.name,
        tool_call: true,
        attachment: !!m.chatImages,
        limit: {
          context: Number(m.context) || 128000,
          output: Number(m.maxOutput) || 16384,
        },
      };
      first ??= key + "/" + m.name;
    }
  }
  if (!first) throw Error("empty");
  return {
    autoupdate: false,
    share: "disabled",
    enabled_providers: Object.keys(provider),
    provider,
    model: first,
    agent: { title: { disable: true }, summary: { disable: true } },
  };
}
function setup(cfg, models, proxy, root, resources) {
  const config = configuration(models, proxy);
  const opencode = join(resources, process.platform === "win32" ? "engine/bin/opencode.exe" : "engine/bin/opencode");
  const instances = (cfg.providerInstances ??= {});
  for (const key of Object.keys(instances)) instances[key].enabled = false;
  for (const driver of ["codex", "claudeAgent"])
    instances[driver] = {
      ...instances[driver],
      driver,
      enabled: false,
      config: { ...instances[driver]?.config, enabled: false },
    };
  instances.opencode = {
    driver: "opencode",
    enabled: true,
    displayName: "AIAPIModels",
    config: { enabled: true, binaryPath: opencode },
  };
  cfg.textGenerationModelSelection = {
    instanceId: "opencode",
    model: config.model,
    options: [],
  };
  const available = new Set(
    Object.entries(config.provider).flatMap(([key, v]) =>
      Object.keys(v.models).map((id) => key + "/" + id),
    ),
  );
  const valid = (s) => s?.instanceId === "opencode" && available.has(s.model);
  if (!valid(cfg.defaultModelSelection))
    cfg.defaultModelSelection = { ...cfg.textGenerationModelSelection };
  if (!valid(cfg.fallbackModelSelection)) cfg.fallbackModelSelection = null;
  cfg.defaultRuntimeMode ??= "approval-required";
  return {
    ...(process.platform === "win32" ? {
      XDG_CONFIG_HOME: join(root, "models", "config"),
      XDG_DATA_HOME: join(root, "models", "data"),
      XDG_STATE_HOME: join(root, "models", "state"),
      XDG_CACHE_HOME: join(root, "models", "cache"),
      OPENCODE_DISABLE_PROJECT_CONFIG: "1",
      OPENCODE_DISABLE_CLAUDE_CODE: "1",
      OPENCODE_DISABLE_AUTOUPDATE: "1",
      OPENCODE_DISABLE_MODELS_FETCH: "1",
      OPENCODE_DISABLE_DEFAULT_PLUGINS: "1",
    } : {}),
    AIM_ENGINE_HOME: join(root, "models"),
    OPENCODE_CONFIG_CONTENT: JSON.stringify(config),
  };
}
module.exports = { select, sync, configuration, setup };
