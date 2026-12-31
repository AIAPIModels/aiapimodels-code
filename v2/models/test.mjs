import { test } from "node:test";
import { strict as assert } from "node:assert";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp } from "node:fs/promises";
import { resolve } from "node:path";
import http from "node:http";
import { relay, listen } from "../ui/relay.mjs";
import catalog from "../ui/catalog.cjs";
import preview from "../ui/preview.json" with { type: "json" };
const portal = {models: preview.map(m => ({...m, kind:"文本", available:true}))};
const all = catalog.select(portal.models);
test("account scope, stale and media exclusion, no credential sent to portal", async () => {
  const fn = async (url, options) => {
    if (url.includes("/v1/models")) {
      assert.equal(options.headers.Authorization, "Bearer ai-fixture");
      return Response.json({
        data: [{ id: "gpt-6" }, { id: "removed" }, { id: "gpt-image-1" }],
      });
    }
    assert.equal(options.headers, undefined);
    return Response.json(portal);
  };
  const ids = await catalog.sync(
    "ai-fixture",
    new AbortController().signal,
    fn,
  );
  assert.deepEqual(
    ids.map((m) => m.name),
    ["gpt-6"],
  );
  await assert.rejects(
    catalog.sync(
      "bad",
      new AbortController().signal,
      async () => new Response("", { status: 401 }),
    ),
  );
  assert.equal(all.length, 72);
});
test("real OpenCode inventory and gateway streams", async (t) => {
  const root = await mkdtemp("/private/tmp/aim-model-test-");
  const hits = [];
  const gateway = await listen(async (req, res) => {
    let body = "";
    for await (const c of req) body += c;
    const model = JSON.parse(body).model;
    hits.push([req.url, model, req.headers.authorization]);
    res.writeHead(200, { "Content-Type": "text/event-stream" });
    if (req.url === "/v1/chat/completions") {
      for (const [delta, finish_reason] of [
        [{ role: "assistant", content: "TEST_OK" }, null],
        [{}, "stop"],
      ])
        res.write(
          "data: " +
            JSON.stringify({
              id: "chatcmpl_mock",
              object: "chat.completion.chunk",
              created: 1,
              model,
              choices: [{ index: 0, delta, finish_reason }],
            }) +
            "\n\n",
        );
      return res.end("data: [DONE]\n\n");
    }
    const send = (type, data) =>
      res.write(
        "event: " +
          type +
          "\ndata: " +
          JSON.stringify({ type, ...data }) +
          "\n\n",
      );
    if (req.url === "/v1/responses") {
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
  const proxy = await relay("ai-fixture", (url, ...args) =>
    http.request(gateway.origin + new URL(url).pathname, ...args),
  );
  t.after(() => {
    proxy.close();
    gateway.close();
  });
  const cfg = {};
  const vars = catalog.setup(
    cfg,
    all,
    proxy,
    root,
    resolve("build/AIAPIModels Code 2.0.app/Contents/Resources"),
  );
  const exec = async (args) => {
    const run = promisify(execFile)(
      cfg.providerInstances.opencode.config.binaryPath,
      args,
      {
        env: {
          ...vars,
          HOME: root,
          PATH: "/usr/bin:/bin",
          LANG: "en_US.UTF-8",
        },
        cwd: root,
        timeout: 20000,
      },
    );
    run.child.stdin.end();
    return (await run).stdout;
  };
  const list = (await exec(["models"])).trim().split("\n");
  console.log(list.length, list.slice(0, 2));
  assert.equal(list.length, all.length);
  for (const [prefix, endpoint] of [
    ["gpt", "responses"],
    ["claude", "messages"],
    ["gemini", "chat/completions"],
  ]) {
    const model = list.find((x) => x.startsWith("aim-" + prefix + "-"));
    const output = await exec([
      "run",
      "--pure",
      "--format",
      "json",
      "--model",
      model,
      "Return TEST_OK",
    ]);
    console.log(prefix, hits.at(-1)?.slice(0, 2));
    assert.match(output, /TEST_OK/);
    assert.deepEqual(hits.at(-1), [
      "/v1/" + endpoint,
      model.split("/")[1],
      "Bearer ai-fixture",
    ]);
  }
});
test("twelve groups, no inherited provider or removed default", () => {
  const cfg = {
    providerInstances: { personal: { driver: "codex", enabled: true } },
    defaultModelSelection: { instanceId: "codex", model: "stale" },
  };
  const vars = catalog.setup(
    cfg,
    all,
    { origin: "http://127.0.0.1:8000", token: "temporary" },
    "/tmp",
    "/app",
  );
  const settings = JSON.parse(vars.OPENCODE_CONFIG_CONTENT);
  assert.equal(Object.keys(settings.provider).length, 12);
  assert.deepEqual(
    Object.keys(cfg.providerInstances).filter(
      (k) => cfg.providerInstances[k].enabled,
    ),
    ["opencode"],
  );
  assert.equal(cfg.defaultModelSelection.instanceId, "opencode");
  assert.ok(!JSON.stringify(cfg).includes("temporary"));
  for (const p of Object.values(settings.provider))
    assert.equal(p.options.baseURL, "http://127.0.0.1:8000/v1");
});
