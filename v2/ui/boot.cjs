const { app, BrowserWindow, ipcMain, shell, Menu } = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const crypto = require("node:crypto");
const { spawn } = require("node:child_process");
const base = path.join(
  app.getPath("appData"),
  "AIAPIModels Code 2.0 Preview 1",
);
const env = process.env;
env.T3CODE_DISABLE_AUTO_UPDATE = "true";
env.T3CODE_TELEMETRY_ENABLED = "false";
env.DO_NOT_TRACK = "1";
env.PATH = [
  path.join(process.resourcesPath, "engine/bin"),
  env.PATH,
].join(path.delimiter);
app.setName("AIAPIModels Code 2.0 Preview 7");
if (
  env.AIM_WORKSPACE === "1" &&
  env.AIM_SESSION_TOKEN &&
  env.T3CODE_HOME?.startsWith(base + path.sep)
) {
  const info = JSON.parse(env.AIM_PROFILE || "null");
  delete env.AIM_PROFILE;
  const allowed = (e) =>
    e.senderFrame === e.sender.mainFrame &&
    e.senderFrame.url.startsWith("t3code://app/");
  ipcMain.on("aim:profile", (e) => {
    e.returnValue = allowed(e) ? info : null;
  });
  ipcMain.on("aim:menu", (e) => {
    if (!allowed(e)) return;
    const window = BrowserWindow.fromWebContents(e.sender);
    const open = (url) =>
      shell
        .openExternal(url)
        .catch(() =>
          require("electron").dialog.showErrorBox("无法打开系统浏览器", url),
        );
    Menu.buildFromTemplate([
      { label: "AIAPIModels · 在浏览器中打开", enabled: false },
      { type: "separator" },
      ...require("./profile.cjs").menuItems(open),
    ]).popup({ window });
  });
  delete env.AIM_WORKSPACE;
  app.setPath("userData", env.T3CODE_DESKTOP_USER_DATA_DIR);
  require("./main.cjs");
} else {
  const userDir = path.join(base, "Login");
  fs.mkdirSync(userDir, { recursive: true, mode: 0o700 });
  app.setPath("userData", userDir);
  if (!app.requestSingleInstanceLock()) app.quit();
  else {
    let win, child, controller, proxy;
    app.on("second-instance", () => {
      if (win && !win.isDestroyed() && !child) win.show();
    });
    app.on("before-quit", () => {
      controller?.abort();
      proxy?.close();
      child?.kill();
    });
    app.whenReady().then(async () => {
      Menu.setApplicationMenu(
        Menu.buildFromTemplate([{ role: "appMenu" }, { role: "editMenu" }]),
      );
      win = new BrowserWindow({
        width: 890,
        height: 566,
        resizable: false,
        maximizable: false,
        fullscreenable: false,
        titleBarStyle: process.platform === "darwin" ? "hiddenInset" : "default",
        useContentSize: true,
        autoHideMenuBar: true,
        backgroundColor: "#f7f9f7",
        webPreferences: {
          preload: path.join(__dirname, "aim-preload.cjs"),
          sandbox: true,
          contextIsolation: true,
          nodeIntegration: false,
        },
      });
      win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
      win.webContents.on("will-navigate", (e) => e.preventDefault());
      win.on("closed", () => app.quit());
      ipcMain.on("aim:github", (e) => {
        if (e.sender === win.webContents) shell.openExternal("https://github.com/AIAPIModels/aiapimodels-code");
      });
      ipcMain.on("aim:cancel", (e) => {
        if (e.sender === win.webContents) controller?.abort();
      });
      ipcMain.handle("aim:open", async (e, mode) => {
        if (
          e.sender !== win.webContents ||
          controller ||
          child ||
          !["login", "preview"].includes(mode)
        )
          return;
        controller = new AbortController();
        const offline = mode === "preview";
        try {
          const { browserLogin } = await import("./browser-login.mjs");
          const { relay, listen } = await import("./relay.mjs");
          const auth = offline
            ? null
            : await browserLogin(
                (url) => shell.openExternal(url),
                AbortSignal.any([
                  controller.signal,
                  AbortSignal.timeout(180000),
                ]),
              );
          controller.signal.throwIfAborted();
          const catalog = require("./catalog.cjs");
          let models;
          try {
            if (!offline) win.webContents.send("aim:sync");
            models = offline
              ? require("./preview.json")
              : await catalog.sync(auth.secret, controller.signal);
          } catch (error) {
            return controller.signal.aborted
              ? "cancel"
              : error.message === "empty"
                ? "empty"
                : "catalog";
          }
          proxy = offline
            ? {
                ...(await listen((req, res) => {
                  res.writeHead(403, { "content-type": "application/json" });
                  res.end(
                    JSON.stringify({
                      error: {
                        message:
                          "离线预览仅供查看，请退出并使用 AIAPIModels 登录。",
                      },
                    }),
                  );
                })),
                token: crypto.randomBytes(32).toString("hex"),
              }
            : await relay(auth.secret);
          const id = offline
            ? "Preview"
            : crypto
                .createHash("sha256")
                .update(auth.secret)
                .digest("hex")
                .slice(0, 24);
          const root = path.join(base, id),
            home = path.join(root, "codex"),
            data = path.join(root, "electron");
          for (const dir of [data, home])
            fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
          const state = path.join(root, "desktop", "userdata");
          fs.mkdirSync(state, { recursive: true, mode: 0o700 });
          const prefs = path.join(state, "client-settings.json");
          if (!fs.existsSync(prefs))
            fs.writeFileSync(
              prefs,
              JSON.stringify({
                language: "zh",
                onboardingCompletedAt: new Date().toISOString(),
                githubStarPromptDismissed: true,
              }),
              { mode: 0o600 },
            );
          const settings = path.join(state, "settings.json");
          const cfg = fs.existsSync(settings)
            ? JSON.parse(fs.readFileSync(settings, "utf8"))
            : {};
          const engineEnv = catalog.setup(
            cfg,
            models,
            proxy,
            root,
            process.resourcesPath,
          );
          cfg.enableProviderUpdateChecks = false;
          cfg.autoUpdateProviders = false;
          cfg.agentFeedback = { mode: "off" };
          cfg.environmentName = offline ? "AIAPIModels · 预览" : "AIAPIModels";
          fs.writeFileSync(settings, JSON.stringify(cfg, null, 2), {
            mode: 0o600,
          });
          const vars = {
            ...env,
            ...engineEnv,
            AIM_WORKSPACE: "1",
            AIM_PROFILE: JSON.stringify(require("./profile.cjs").profile(auth)),
            AIM_SESSION_TOKEN: proxy.token,
            T3CODE_HOME: path.join(root, "desktop"),
            T3CODE_DESKTOP_USER_DATA_DIR: data,
            CODEX_HOME: home,
          };
          for (const k of [
            "OPENCODE_CONFIG", "OPENCODE_CONFIG_DIR", "OPENCODE_AUTH_CONTENT",
            "ANTHROPIC_API_KEY", "GOOGLE_GENERATIVE_AI_API_KEY", "GEMINI_API_KEY",
            "OPENAI_API_KEY",
            "OPENAI_BASE_URL",
            "CODEX_API_KEY",
            "CODEX_THREAD_ID",
            "ELECTRON_RUN_AS_NODE",
          ])
            delete vars[k];
          controller.signal.throwIfAborted();
          child = spawn(process.execPath, [], {
            env: vars,
            stdio: "inherit",
            cwd: root,
          });
          child.once("error", () => {
            child = null;
            proxy.close();
            app.dock?.show();
            win.show();
            win.webContents.send("aim:error");
          });
          child.once("exit", (code, signal) => {
            child = null;
            proxy.close();
            if (code || signal) {
              app.dock?.show();
              win.show();
              win.webContents.send("aim:error");
            } else app.quit();
          });
          win.hide();
          app.dock?.hide();
          return "ok";
        } catch (err) {
          proxy?.close();
          console.warn("Start failed:", err.name, err.code || "");
          return controller.signal.aborted ? "cancel" : "error";
        } finally {
          controller = null;
        }
      });
      await win.loadFile(path.join(__dirname, "login.html"));
    });
  }
}
