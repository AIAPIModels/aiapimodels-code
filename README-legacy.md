# AIAPIModels Code

A macOS coding assistant powered by OpenCode and the AIAPIModels gateway. The desktop app bundles its runtime and coding engine. End users do not need Node.js, npm, a terminal or a manually configured API key.

**Preview 0.3.0** · Apple Silicon · macOS 13.5+ · Simplified Chinese UI

![AIAPIModels Code workspace](docs/workspace.png)

## 使用

1. 启动 AIAPIModels Code。选择「离线体验工作区」可查看示例对话，无需账户，不读取项目文件。
2. 点击「使用 Google 登录」在默认浏览器打开官网，选择 Google 账号或确认已登录的官网账户。成功后应用自动回到前台。也可使用 [AIAPIModels](https://www.aiapimodels.com/console) 官网邮箱和密码登录。客户端优先复用名为 AIAPIModels Code 的可用密钥，其次使用其他可复制的有效密钥。没有可用密钥时自动创建一把。
3. 输入问题或打开可信项目。选择 GPT 或 Claude，按 Enter 发送，Shift + Enter 换行。实际请求按官网账户费率扣费。
4. 默认只读。切换到可编辑模式后，模型可以修改项目文件。请先保存工作，并在使用后检查改动。终端命令默认禁用。
5. 退出登录会断开本次连接，不退出浏览器中的官网账户。网页登录时余额显示登录时的快照，点击余额可查看官网实时数据。重新启动应用需要重新登录。密钥可在[官网控制台](https://www.aiapimodels.com/console#keys)撤销。

[登录页](docs/login.png) · [切换模型](docs/models.png) · [离线体验](docs/demo.png)

## Privacy and permissions

Google sign-in runs on the official website in your default browser. A temporary listener on 127.0.0.1 accepts a one-time code bound to a verifier kept by this app. The authorization code expires after 90 seconds. The browser session stays in the browser. Email sign-in sends credentials over HTTPS to the official site and keeps its session in the helper process. Both methods keep the API key in the helper process. The embedded engine gets a temporary loopback credential. Authentication details are not required in project configuration.

Prompts and relevant project content can be sent to the gateway and model providers. Only open trusted projects. Tool permissions are application controls, not an OS sandbox. Keep secrets outside your workspace. OpenCode can store conversation data, logs and caches under `~/Library/Application Support/AIAPIModels Code`. The sidebar displays the current project session only. Signing out does not delete local engine data or revoke the website key.

## Build from source

Use an Apple Silicon Mac with Xcode command-line tools. Download the [Node.js 24.22.3 darwin-arm64 distribution](https://nodejs.org/dist/v24.22.3/) and [opencode-darwin-arm64 1.19.6](https://registry.npmjs.org/opencode-darwin-arm64/-/opencode-darwin-arm64-1.19.6.tgz). Verify against the Node distribution checksums and npm registry integrity metadata before extracting the archives into separate directories.

```sh
export NODE_DIR="/path/to/node-v24.22.3-darwin-arm64"
export OPENCODE_BIN="/path/to/package/bin/opencode"
./build.sh
"build/AIAPIModels Code.app/Contents/MacOS/node" --test test/*.test.mjs
open "build/AIAPIModels Code.app"
./package.sh
```

The tests exercise the bundled engine against simulated portal and streaming model responses. They require local loopback access and no production credentials. The build uses an ad hoc signature for local development. Public distribution requires separate Developer ID signing and notarization.

## Source and licenses

- `App.swift` manages the AppKit window, WebKit view, project picker and helper process.
- `ui/` contains the local interface and offline demonstration.
- `bridge.mjs` handles login, key selection, the loopback proxy and engine events.
- Application source is released under the [MIT License](LICENSE). The AIAPIModels brand identifies this project. Please use your own branding for independent distributions.
- This independent client uses [OpenCode](https://github.com/anomalyco/opencode) under its [MIT license](OpenCode-LICENSE.txt). It is not affiliated with the OpenCode team. [Lucide license](Lucide-LICENSE.txt) covers the interface icons. The build includes Node's license from its distribution.
