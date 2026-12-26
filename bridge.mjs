import { browserLogin } from "./browser-login.mjs";
import { createServer } from "node:http";
import { request as https } from "node:https";
import { randomBytes } from "node:crypto";
export async function listen(handler) {
  const server = createServer(handler);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = "http://127.0.0.1:" + server.address().port;
  return {
    server,
    origin,
    close() {
      server.close();
      server.closeAllConnections();
    },
  };
}
export async function relay(secret, forward = https) {
  const token = randomBytes(32).toString("hex");
  const local = await listen((req, res) => {
    if (
      req.method !== "POST" ||
      req.headers.host !== local.origin.slice(7) ||
      req.headers.origin ||
      !["/v1/responses", "/v1/messages", "/v1/chat/completions"].includes(
        req.url,
      ) ||
      (req.headers.authorization !== "Bearer " + token &&
        req.headers["x-api-key"] !== token)
    )
      return res.writeHead(403).end();
    const upstream = forward(
      "https://api.aiapimodels.com" + req.url,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: "Bearer " + secret,
          ...(req.url === "/v1/messages"
            ? { "x-api-key": secret, "anthropic-version": "2023-06-01" }
            : {}),
        },
      },
      (response) => {
        res.writeHead(response.statusCode, {
          "content-type":
            response.headers["content-type"] || "application/json",
        });
        response.on("error", () => res.destroy()).pipe(res);
      },
    );
    upstream.on("error", () =>
      res.headersSent ? res.destroy() : res.writeHead(502).end(),
    );
    res.on("close", () => upstream.destroy());
    req.pipe(upstream);
  });
  const provider = (name, npm, model) => ({
    name,
    npm,
    options: { apiKey: token, baseURL: local.origin + "/v1" },
    models: {
      [model]: {
        name: model,
        tool_call: true,
        limit: { context: 128000, output: 16384 },
      },
    },
  });
  const config = {
    autoupdate: false,
    share: "disabled",
    enabled_providers: ["aim", "aimclaude"],
    model: "aim/gpt-6.2-sol",
    agent: { title: { disable: true }, summary: { disable: true } },
    provider: {
      aim: provider("AIAPIModels · GPT", "@ai-sdk/openai", "gpt-6.2-sol"),
      aimclaude: provider(
        "AIAPIModels · Claude",
        "@ai-sdk/anthropic",
        "claude-sonnet-5-5",
      ),
    },
  };
  return { ...local, config };
}
import { once } from "node:events";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { join, dirname } from "node:path";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";
const root = join(
  homedir(),
  "Library",
  "Application Support",
  "AIAPIModels Code",
);
const engine = join(
  dirname(fileURLToPath(import.meta.url)),
  "../MacOS/opencode",
);
const site = "https://www.aiapimodels.com";
const emit = (event, data = {}) =>
  process.stdout.write(JSON.stringify({ event, ...data }) + "\n");
let session = "",
  proxy,
  child,
  loading = false,
  profile;
async function portal(body) {
  const res = await fetch(site + "/api/portal", {
    method: body ? "POST" : "GET",
    redirect: "error",
    signal: AbortSignal.timeout(30000),
    headers: {
      Origin: site,
      "Content-Type": "application/json",
      ...(session ? { Cookie: "aimember=" + session } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw Error(data.error || "官网暂时无法连接，请重试");
  if (body?.action === "login") {
    session = res.headers
      .getSetCookie()
      .map((v) => /^aimember=([^;]+)/.exec(v)?.[1])
      .find(Boolean);
    if (!session) throw Error("登录会话无效，请重试");
  }
  return data;
}
let browserAttempt;
async function login({ email, password, action }) {
  if (proxy || loading) return;
  loading = true;
  try {
    if (action === "google") {
      browserAttempt = new AbortController();
      const signal = AbortSignal.any([
        browserAttempt.signal,
        AbortSignal.timeout(300000),
      ]);
      const result = await browserLogin(
        (url) => emit("browser", { url }),
        signal,
      );
      signal.throwIfAborted();
      proxy = await relay(result.secret);
      profile = {
        name: result.name,
        balance: result.balance,
        created: result.created,
        browser: true,
      };
      emit("ready", profile);
      return;
    }
    await portal({ action: "login", email, password });
    const { user, keys } = await portal();
    if (!user || !Array.isArray(keys)) throw Error("登录已过期");
    const usable = keys.filter(
      (k) =>
        k.enabled &&
        k.copyable &&
        !k.revoked &&
        (!k.expires || Date.parse(k.expires) > Date.now()),
    );
    const current =
      usable.find((k) => k.name === "AIAPIModels Code") || usable[0];
    const { secret } = await portal(
      current
        ? { action: "copyKey", id: current.id }
        : { action: "create", name: "AIAPIModels Code" },
    );
    if (!secret?.startsWith("ai-"))
      throw Error("密钥不可用，请在官网控制台检查");
    proxy = await relay(secret);
    profile = {
      name: user.name,
      balance: user.available ?? user.balance,
      created: !current,
    };
    emit("ready", profile);
  } catch (e) {
    await logout();
    emit("failure", {
      message:
        e.name === "TimeoutError"
          ? "登录已超时，请重试。"
          : e.message === "fetch failed"
            ? "连接官网失败，请检查网络。"
            : e.message,
    });
  } finally {
    browserAttempt = undefined;
    loading = false;
  }
}
async function logout() {
  cancel();
  proxy?.close();
  proxy = null;
  profile = null;
  if (session) {
    const task = portal({ action: "logout" }).catch(() => {});
    session = "";
    await task;
  }
}
function cancel() {
  if (!child) return;
  const old = child;
  child = null;
  try {
    process.kill(-old.pid, "SIGTERM");
  } catch {}
  emit("done");
}
async function run({ text, model, project, edit, id }) {
  if (!proxy || child || !text.trim()) return;
  const cwd = project || join(root, "Empty");
  if (!project) mkdirSync(cwd, { recursive: true });
  const permission = {
    "*": "deny",
    read: {
      "*": "allow",
      "*.env": "deny",
      "*.env.*": "deny",
      "*.pem": "deny",
      "*.key": "deny",
    },
    glob: "allow",
    grep: "allow",
    list: "allow",
    edit: project && edit ? "allow" : "deny",
    external_directory: "deny",
    bash: "deny",
    task: "deny",
    webfetch: "deny",
  };
  const config = { ...proxy.config, permission };
  const env = {
    HOME: homedir(),
    LANG: "en_US.UTF-8",
    PATH: "/usr/bin:/bin:/usr/sbin:/sbin:/opt/homebrew/bin:/usr/local/bin",
    TMPDIR: process.env.TMPDIR,
    XDG_CONFIG_HOME: join(root, "config"),
    XDG_DATA_HOME: join(root, "data"),
    XDG_STATE_HOME: join(root, "state"),
    XDG_CACHE_HOME: join(root, "cache"),
    OPENCODE_DISABLE_PROJECT_CONFIG: "1",
    OPENCODE_DISABLE_CLAUDE_CODE: "1",
    OPENCODE_DISABLE_AUTOUPDATE: "1",
    OPENCODE_DISABLE_MODELS_FETCH: "1",
    OPENCODE_CONFIG_CONTENT: JSON.stringify(config),
  };
  const args = [
    "run",
    "--pure",
    "--format",
    "json",
    "--model",
    model === "claude" ? "aimclaude/claude-sonnet-5-5" : "aim/gpt-6.2-sol",
  ];
  if (/^ses_[a-zA-Z0-9]+$/.test(id)) args.push("-s", id);
  const proc = (child = spawn(engine, args, {
    cwd,
    env,
    detached: true,
    stdio: ["pipe", "pipe", "pipe"],
  }));
  proc.stdin.on("error", () => {});
  proc.stdin.end(text);
  proc.stderr.resume();
  let answered = false;
  const closed = once(proc, "close").catch(() => [1]);
  for await (const line of createInterface({ input: proc.stdout })) {
    if (child !== proc) continue;
    let msg;
    try {
      msg = JSON.parse(line);
    } catch {
      continue;
    }
    if (msg.sessionID) emit("session", { id: msg.sessionID });
    if (msg.type === "text" && msg.part?.text) {
      answered = true;
      emit("text", { value: msg.part.text });
    }
    if (msg.type === "tool_use")
      emit("tool", { name: msg.part?.tool, status: msg.part?.state?.status });
    if (msg.type === "error") {
      answered = true;
      const code = msg.error?.data?.statusCode;
      emit("text", {
        value:
          code === 401
            ? "密钥已失效，请重新登录。"
            : code === 402
              ? "可用余额不足，请前往官网充值。"
              : "请求失败，请检查余额、模型权限和网络后重试。" +
                (code ? " HTTP " + code : ""),
      });
    }
  }
  await closed;
  if (child !== proc) return;
  child = null;
  if (!answered)
    emit("text", { value: "未收到模型回复，请检查网络和项目权限。" });
  emit("done");
  if (!session) return;
  const owner = proxy;
  portal()
    .then(({ user }) => {
      if (proxy === owner && user)
        emit("balance", { balance: user.available ?? user.balance });
    })
    .catch(() => {});
}
const input = createInterface({ input: process.stdin });
input.on("line", async (line) => {
  try {
    const data = JSON.parse(line);
    if (data.action === "login" || data.action === "google") await login(data);
    if (data.action === "cancelLogin")
      browserAttempt?.abort(Error("已取消网页登录。"));
    if (data.action === "logout") await logout();
    if (data.action === "run") await run(data);
    if (data.action === "cancel") cancel();
  } catch {
    cancel();
    emit("failure", { message: "操作未完成，请检查项目文件夹或重新登录。" });
  }
});
input.on("close", () => {
  cancel();
  proxy?.close();
  process.exit();
});
