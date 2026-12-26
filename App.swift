import Cocoa
import WebKit

final class App: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate {
  var window: NSWindow!
  var view: WKWebView!
  let helper = Process(), input = Pipe(), output = Pipe()
  var project: String?
  var buffer = Data()
  let resources = Bundle.main.resourceURL!
  func applicationDidFinishLaunching(_ notification: Notification) {
    let menu = NSMenu()
    let main = NSMenu()
    let appItem = NSMenuItem()
    menu.addItem(appItem)
    appItem.submenu = main
    main.addItem(
      withTitle: "关于 AIAPIModels Code",
      action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
    main.addItem(
      withTitle: "退出 AIAPIModels Code", action: #selector(NSApplication.terminate(_:)),
      keyEquivalent: "q")
    let edit = NSMenu(title: "编辑")
    let editItem = NSMenuItem()
    menu.addItem(editItem)
    editItem.submenu = edit
    for (name, selector, key) in [
      ("撤销", "undo:", "z"), ("剪切", "cut:", "x"), ("拷贝", "copy:", "c"), ("粘贴", "paste:", "v"),
      ("全选", "selectAll:", "a"),
    ] { edit.addItem(withTitle: name, action: Selector(selector), keyEquivalent: key) }
    NSApp.mainMenu = menu
    window = NSWindow(
      contentRect: NSRect(x: 0, y: 0, width: 1100, height: 720),
      styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView],
      backing: .buffered, defer: false)
    window.title = "AIAPIModels Code"
    window.titlebarAppearsTransparent = true
    window.titleVisibility = .hidden
    window.minSize = NSSize(width: 920, height: 620)
    window.center()
    window.appearance = NSAppearance(named: .aqua)
    let config = WKWebViewConfiguration()
    config.websiteDataStore = .nonPersistent()
    config.userContentController.add(self, name: "app")
    view = WKWebView(frame: window.contentView!.bounds, configuration: config)
    view.navigationDelegate = self
    window.contentView = view
    let ui = resources.appendingPathComponent("ui")
    view.loadFileURL(ui.appendingPathComponent("index.html"), allowingReadAccessTo: ui)
    window.makeKeyAndOrderFront(nil)
    NSApp.activate(ignoringOtherApps: true)
    helper.executableURL = Bundle.main.executableURL!.deletingLastPathComponent()
      .appendingPathComponent("node")
    helper.arguments = [resources.appendingPathComponent("bridge.mjs").path]
    helper.standardInput = input
    helper.standardOutput = output
    helper.environment = [
      "HOME": NSHomeDirectory(), "TMPDIR": NSTemporaryDirectory(), "PATH": "/usr/bin:/bin",
    ]
    output.fileHandleForReading.readabilityHandler = { [weak self] handle in
      let data = handle.availableData
      if data.isEmpty {
        handle.readabilityHandler = nil
        return
      }
      DispatchQueue.main.async { self?.receive(data) }
    }
    do { try helper.run() } catch {
      NSAlert(error: error).runModal()
      NSApp.terminate(nil)
    }
  }
  func receive(_ data: Data) {
    buffer.append(data)
    while let pos = buffer.firstIndex(of: 10) {
      let row = buffer.prefix(upTo: pos)
      if let obj = try? JSONSerialization.jsonObject(with: row) as? [String: Any] { send(obj) }
      buffer.removeSubrange(...pos)
    }
  }
  func send(_ message: [String: Any]) {
    if message["event"] as? String == "browser" {
      if let raw = message["url"] as? String, let url = URL(string: raw), url.scheme == "https",
        url.host == "www.aiapimodels.com", url.path == "/code-login", NSWorkspace.shared.open(url)
      {
        return
      }
      try? input.fileHandleForWriting.write(
        contentsOf: Data(#"{"action":"cancelLogin"}"#.utf8) + Data([10]))
      return
    }
    if message["event"] as? String == "ready", message["browser"] as? Bool == true {
      if window.isMiniaturized { window.deminiaturize(nil) }
      window.makeKeyAndOrderFront(nil)
      NSApp.activate(ignoringOtherApps: true)
    }
    view.callAsyncJavaScript(
      "window.receive(message)", arguments: ["message": message], in: nil, in: .page,
      completionHandler: nil)
  }
  func webView(
    _ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
    decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
  ) {
    decisionHandler(
      action.request.url?.isFileURL == true && action.request.url?.lastPathComponent == "index.html"
        ? .allow : .cancel)
  }
  func userContentController(
    _ userContentController: WKUserContentController, didReceive message: WKScriptMessage
  ) {
    guard message.frameInfo.isMainFrame, var body = message.body as? [String: Any],
      let action = body["action"] as? String
    else { return }
    if action == "website" {
      let pages = [
        "register": "/console", "billing": "/console#credits", "keys": "/console#keys",
        "recovery": "/console",
      ]
      NSWorkspace.shared.open(
        URL(string: "https://www.aiapimodels.com" + (pages[body["page"] as? String ?? ""] ?? "/"))!)
      return
    }
    if action == "choose" {
      let dialog = NSOpenPanel()
      dialog.canChooseFiles = false
      dialog.canChooseDirectories = true
      dialog.prompt = "打开项目"
      dialog.beginSheetModal(for: window) { result in
        if result == .OK, let url = dialog.url {
          self.project = url.path
          self.send(["event": "folder", "name": url.lastPathComponent])
        }
      }
      return
    }
    if action == "logout" || action == "clear" { project = nil }
    if action == "run" { body["project"] = project }
    guard helper.isRunning, let data = try? JSONSerialization.data(withJSONObject: body) else {
      send(["event": "failure", "message": "请重新启动应用"])
      return
    }
    try? input.fileHandleForWriting.write(contentsOf: data + Data([10]))
  }
  func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
  func applicationWillTerminate(_ notification: Notification) {
    try? input.fileHandleForWriting.close()
  }
}
let application = NSApplication.shared
let delegate = App()
application.delegate = delegate
application.setActivationPolicy(.regular)
application.run()
