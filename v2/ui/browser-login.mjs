import { createHash, randomBytes } from "node:crypto";
import { createServer } from "node:http";
import { once } from "node:events";

export async function browserLogin(open, signal) {
  const verifier = randomBytes(32).toString("hex");
  const challenge = createHash("sha256").update(verifier).digest("hex");
  const site = "https://www.aiapimodels.com";
  const path = "/return/" + challenge;
  let complete,
    fail,
    exchanging = false;
  const pending = new Promise((resolve, reject) => {
    complete = resolve;
    fail = reject;
  });
  const server = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; style-src 'unsafe-inline'",
    );
    const code = req.url.slice(path.length + 6);
    if (
      req.method !== "GET" ||
      req.headers.host !== "127.0.0.1:" + server.address()?.port ||
      !req.url.startsWith(path + "?code=") ||
      !/^[a-f0-9]{64}$/.test(code) ||
      exchanging
    )
      return res.writeHead(403).end();
    exchanging = true;
    const page = (status, message) => {
      res.writeHead(status, { "Content-Type": "text/html; charset=utf-8" });
      res.end(
        '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>AIAPIModels Code</title><body style="background:#f1faf6;color:#113c32;text-align:center;font:16px system-ui;padding:20vh 20px"><h2>AIAPIModels Code</h2><p>' +
          message +
          "</p></body>",
      );
    };
    try {
      const r = await fetch(site + "/api/code-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        redirect: "error",
        signal: AbortSignal.any([signal, AbortSignal.timeout(30000)]),
        body: JSON.stringify({ action: "exchange", code, verifier }),
      });
      const data = await r.json();
      if (!r.ok || !data.secret?.startsWith("ai-") || !data.name)
        throw Error(data.error || "授权失败，请重新登录。");
      page(
        200,
        "登录成功，已返回客户端。可以关闭此标签页。<br>Signed in. You can close this tab.",
      );
      complete(data);
    } catch (error) {
      page(
        400,
        "登录未完成，请回到客户端重试。<br>Return to the app to try again.",
      );
      fail(error);
    }
  });
  const abort = () => fail(signal.reason);
  try {
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    signal.throwIfAborted();
    signal.addEventListener("abort", abort, { once: true });
    Promise.resolve(
      open(site + "/code-login#" + server.address().port + "." + challenge),
    ).catch(fail);
    return await pending;
  } finally {
    signal.removeEventListener("abort", abort);
    server.close();
    server.closeIdleConnections();
  }
}
