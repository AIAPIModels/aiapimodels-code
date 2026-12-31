import { once } from "node:events";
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
  return { ...local, token };
}
