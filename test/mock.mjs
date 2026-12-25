// Loaded only by the integration test. Neither the portal nor the gateway is contacted.
import assert from "node:assert/strict";
import https from "node:https";
import http from "node:http";
import { syncBuiltinESMExports } from "node:module";
import { once } from "node:events";
const mode = process.env.TEST_MODE;
let writes = 0;
globalThis.fetch = async (url, options) => {
  assert.equal(url, "https://www.aiapimodels.com/api/portal");
  const { action, id } = JSON.parse(options.body || "{}");
  if (action === "login")
    return Response.json(
      {},
      { headers: { "Set-Cookie": "aimember=mock; HttpOnly; Secure" } },
    );
  assert.equal(options.headers.Cookie, "aimember=mock");
  if (action === "logout") return Response.json({});
  if (action) {
    assert.equal(action, mode === "new" ? "create" : "copyKey");
    if (mode !== "new") assert.equal(id, "preferred");
    assert.equal(++writes, 1);
    return Response.json({ secret: "ai-integration-fixture" });
  }
  const k = { enabled: true, copyable: true };
  const keys = [
    { ...k, enabled: false },
    { ...k, revoked: true },
    { ...k, expires: "2000-01-01T00:00:00Z" },
    { ...k, copyable: false },
  ];
  if (mode !== "new")
    keys.push(
      { ...k, id: "other" },
      { ...k, name: "AIAPIModels Code", id: "preferred" },
    );
  return Response.json({ user: { name: "Example", balance: 5 }, keys });
};
const server = http.createServer(async (req, res) => {
  let body = "";
  for await (const data of req) body += data;
  const model = JSON.parse(body).model;
  assert.equal(req.headers.authorization, "Bearer ai-integration-fixture");
  assert.equal(req.url, mode === "new" ? "/v1/responses" : "/v1/messages");
  assert.equal(model, mode === "new" ? "gpt-6.2-sol" : "claude-sonnet-5-5");
  console.error("gateway verified", model);
  res.writeHead(200, { "Content-Type": "text/event-stream" });
  const send = (type, data) =>
    res.write(
      "event: " +
        type +
        "\ndata: " +
        JSON.stringify({ type, ...data }) +
        "\n\n",
    );
  if (mode === "new") {
    const response = { id: "resp_mock", created_at: 1, model, output: [] };
    const item = {
      id: "msg_mock",
      type: "message",
      role: "assistant",
      content: [],
    };
    send("response.created", { response });
    send("response.output_item.added", { output_index: 0, item });
    send("response.output_text.delta", {
      item_id: item.id,
      output_index: 0,
      content_index: 0,
      delta: "TEST_OK",
    });
    send("response.output_item.done", {
      output_index: 0,
      item: {
        ...item,
        content: [{ type: "output_text", text: "TEST_OK", annotations: [] }],
      },
    });
    send("response.completed", {
      response: {
        ...response,
        status: "completed",
        usage: { input_tokens: 1, output_tokens: 1, total_tokens: 2 },
      },
    });
  } else {
    send("message_start", {
      message: {
        id: "msg_mock",
        type: "message",
        model,
        role: "assistant",
        content: [],
        usage: { input_tokens: 1, output_tokens: 0 },
      },
    });
    send("content_block_start", {
      index: 0,
      content_block: { type: "text", text: "" },
    });
    send("content_block_delta", {
      index: 0,
      delta: { type: "text_delta", text: "TEST_OK" },
    });
    send("content_block_stop", { index: 0 });
    send("message_delta", {
      delta: { stop_reason: "end_turn" },
      usage: { output_tokens: 1 },
    });
    send("message_stop", {});
  }
  res.end();
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
https.request = (url, ...args) => {
  assert.equal(new URL(url).origin, "https://api.aiapimodels.com");
  return http.request(
    "http://127.0.0.1:" + server.address().port + new URL(url).pathname,
    ...args,
  );
};
syncBuiltinESMExports();
