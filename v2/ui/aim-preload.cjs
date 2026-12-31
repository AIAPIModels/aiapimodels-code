const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("aim", {
  github: () => ipcRenderer.send("aim:github"),
  open: (mode) => ipcRenderer.invoke("aim:open", mode),
  cancel: () => ipcRenderer.send("aim:cancel"),
  onSync: (fn) => ipcRenderer.on("aim:sync", () => fn()),
  onError: (fn) => ipcRenderer.on("aim:error", () => fn()),
});
