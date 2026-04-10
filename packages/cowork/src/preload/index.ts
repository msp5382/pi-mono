import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("coworkAPI", {
	session: {
		create: () => ipcRenderer.invoke("session:create"),
		list: () => ipcRenderer.invoke("session:list"),
		load: (id: string) => ipcRenderer.invoke("session:load", id),
		delete: (id: string) => ipcRenderer.invoke("session:delete", id),
	},
	agent: {
		prompt: (sessionId: string, message: string) => ipcRenderer.invoke("agent:prompt", sessionId, message),
		stop: (sessionId: string) => ipcRenderer.invoke("agent:stop", sessionId),
		onEvent: (callback: (event: unknown) => void) => {
			const handler = (_event: unknown, data: unknown) => callback(data);
			ipcRenderer.on("agent:event", handler);
			return () => ipcRenderer.removeListener("agent:event", handler);
		},
	},
	provider: {
		list: () => ipcRenderer.invoke("provider:list"),
		models: (provider: string) => ipcRenderer.invoke("provider:models", provider),
		set: (config: unknown) => ipcRenderer.invoke("provider:set", config),
		current: () => ipcRenderer.invoke("provider:current"),
	},
	folder: {
		select: () => ipcRenderer.invoke("folder:select"),
		read: (dirPath: string) => ipcRenderer.invoke("folder:read", dirPath),
	},
});
