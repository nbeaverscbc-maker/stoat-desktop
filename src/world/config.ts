import { contextBridge, ipcRenderer } from "electron";

let config: DesktopConfig = ipcRenderer.sendSync(
  "config:sync",
) as DesktopConfig;

ipcRenderer.on("config", (_, data) => (config = data));

contextBridge.exposeInMainWorld("desktopConfig", {
  get: () => config,
  set: (config: DesktopConfig) => ipcRenderer.send("config", config),
  verifyInstance: (url: string) =>
    ipcRenderer.invoke("instance:verify", url) as Promise<{
      ok: boolean;
      reason?: string;
    }>,
  applyInstance: (url: string) => ipcRenderer.send("instance:apply", url),
  getAutostart() {
    return ipcRenderer.invoke("getAutostart") as Promise<boolean>;
  },
  setAutostart(value: boolean) {
    return ipcRenderer.invoke("setAutostart", value) as Promise<boolean>;
  },
});
