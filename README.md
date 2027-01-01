# AIAPIModels Code 2.0

[下载 macOS Apple Silicon 预览版](https://github.com/AIAPIModels/aiapimodels-code/releases/tag/v2.0.6) · [官网](https://www.aiapimodels.com) · [旧版 0.3 文档](README-legacy.md)

**独立的非官方衍生项目。** An unofficial derivative of [T3 Code](https://github.com/pingdotgg/t3code/tree/v0.1.18). Not affiliated with, endorsed by or maintained by T3 Tools, Inc.

通过系统浏览器登录 AIAPIModels，自动同步账户可用的编程模型，按系列分组。调用使用平台余额。可先选择「先看看工作区」查看预览列表。使用编程助手前请确认项目可信，仔细检查文件改动和命令执行授权。

## 安装

macOS 请打开下载的 DMG，将应用拖入 Applications。预览版使用临时签名，未经 Apple 公证，macOS 可能阻止启动。

Windows x64 请从 Releases 下载 EXE 并双击安装。预览版未签名。Windows 打包流程见 [Windows workflow](.github/workflows/windows.yml)。

## 从源码构建

2.0 的定制源码和打包脚本在 [v2](v2)，根目录的 Swift 客户端属于旧版。构建使用固定哈希的上游 macOS 发行包，在打包时修改 Electron 资源，再加入 OpenCode 1.19.6。仓库未复制完整上游源码。使用 Apple Silicon Mac、命令行开发工具、Python 3.10+ 和 Node.js 24，在全新检出目录运行

```sh
cd v2
bash dependencies.sh
bash package.sh
python3 brand/check.py --final
python3 audit.py 'build/AIAPIModels Code 2.0.app' ui account brand models
node --test account/test.cjs models/test.mjs
```

构建无需平台密钥，测试使用模拟网关。登录时浏览器返回一次性授权码，客户端在本机兑换凭据，编程引擎通过回环代理调用平台。请勿提交账户数据、日志或本地环境文件。

本项目采用 [MIT](LICENSE) 许可。另见 [上游许可](v2/LICENSE)、[商标说明](v2/TRADEMARK.md) 和 [OpenCode 许可](OpenCode-LICENSE.txt)。
