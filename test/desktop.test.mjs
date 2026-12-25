import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const app = "build/AIAPIModels Code.app/Contents";
for (const mode of ["new", "existing"])
  test(
    "Bundled engine with " + mode + " key",
    { timeout: 30000 },
    async (t) => {
      const child = spawn(
        app + "/MacOS/node",
        ["--import", "./test/mock.mjs", app + "/Resources/bridge.mjs"],
        {
          env: {
            HOME: mkdtempSync(join(tmpdir(), "aim-code-")),
            TEST_MODE: mode,
            PATH: "/usr/bin:/bin",
          },
        },
      );
      t.after(() => child.stdin.end());
      let log = "",
        response = "",
        session = "";
      child.stderr.on("data", (data) => (log += data));
      const send = (body) => child.stdin.write(JSON.stringify(body) + "\n");
      send({
        action: "login",
        email: "test@example.invalid",
        password: "fixture-only",
      });
      for await (const line of createInterface({ input: child.stdout })) {
        assert.ok(!line.includes("ai-integration-fixture"));
        const data = JSON.parse(line);
        assert.notEqual(data.event, "failure", data.message);
        if (data.event === "ready") {
          assert.equal(data.created, mode === "new");
          send({
            action: "run",
            text: "Reply TEST_OK",
            model: mode === "new" ? "gpt" : "claude",
          });
        }
        if (data.event === "session") session = data.id;
        if (data.event === "text") response += data.value;
        if (data.event === "done") break;
      }
      assert.match(log, /gateway verified/);
      assert.match(response, /TEST_OK/);
      assert.match(session, /^ses_/);
    },
  );
