import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { browserLogin } from "../browser-login.mjs";
test("browser login accepts only this attempt and keeps the verifier and key out of URLs", async (t) => {
  const request = globalThis.fetch;
  const code = "d".repeat(64);
  let challenge;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "https://www.aiapimodels.com/api/code-login");
    const data = JSON.parse(options.body);
    assert.equal(data.code, code);
    assert.equal(
      createHash("sha256").update(data.verifier).digest("hex"),
      challenge,
    );
    return Response.json({ name: "Example", secret: "ai-login-fixture" });
  });
  const open = Promise.withResolvers();
  const result = browserLogin(open.resolve, AbortSignal.timeout(5000));
  const url = new URL(await open.promise);
  assert.equal(
    url.origin + url.pathname,
    "https://www.aiapimodels.com/code-login",
  );
  const [port, hash] = url.hash.slice(1).split(".");
  challenge = hash;
  const local = "http://127.0.0.1:" + port + "/return/";
  assert.equal((await request(local + "wrong?code=" + code)).status, 403);
  const callback = local + challenge + "?code=" + code;
  assert.equal((await request(callback, { method: "POST" })).status, 403);
  const response = await request(callback);
  assert.equal(response.status, 200);
  assert.ok(!(await response.text()).includes("ai-login-fixture"));
  assert.equal((await result).name, "Example");
  await assert.rejects(request(callback));
});
test("cancellation closes the listener", async () => {
  const cancel = new AbortController();
  const open = Promise.withResolvers();
  const result = browserLogin(open.resolve, cancel.signal);
  const port = new URL(await open.promise).hash.slice(1).split(".")[0];
  cancel.abort(Error("cancelled"));
  await assert.rejects(result, /cancelled/);
  await assert.rejects(fetch("http://127.0.0.1:" + port + "/"));
});
