import { app, BrowserWindow, dialog, ipcMain } from "electron";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { AgentManager } from "./agent-manager.js";
import { setupProviderHandlers } from "./provider-handlers.js";
import { SessionManager } from "./session-manager.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow: BrowserWindow | null = null;

function createWindow() {
	mainWindow = new BrowserWindow({
		width: 1280,
		height: 860,
		minWidth: 800,
		minHeight: 600,
		titleBarStyle: "hiddenInset",
		trafficLightPosition: { x: 16, y: 16 },
		backgroundColor: "#0f0f0f",
		webPreferences: {
			preload: path.join(__dirname, "..", "preload", "index.js"),
			contextIsolation: true,
			nodeIntegration: false,
		},
	});

	const isDev = process.env.COWORK_DEV === "1";
	if (isDev) {
		mainWindow.loadURL("http://localhost:5173");
		mainWindow.webContents.openDevTools();
	} else {
		mainWindow.loadFile(path.join(__dirname, "..", "renderer", "index.html"));
	}

	mainWindow.on("closed", () => {
		mainWindow = null;
	});
}

const sessionManager = new SessionManager();
const agentManager = new AgentManager();

function setupIPC() {
	ipcMain.handle("session:create", async () => {
		return sessionManager.create();
	});

	ipcMain.handle("session:list", async () => {
		return sessionManager.list();
	});

	ipcMain.handle("session:load", async (_event, id: string) => {
		return sessionManager.load(id);
	});

	ipcMain.handle("session:delete", async (_event, id: string) => {
		return sessionManager.delete(id);
	});

	ipcMain.handle("agent:prompt", async (event, sessionId: string, message: string) => {
		const session = sessionManager.load(sessionId);
		if (!session) throw new Error(`Session ${sessionId} not found`);

		const sender = event.sender;
		await agentManager.prompt(sessionId, session, message, (agentEvent) => {
			sender.send("agent:event", agentEvent);
			sessionManager.save(session);
		});
	});

	ipcMain.handle("agent:stop", async (_event, sessionId: string) => {
		agentManager.stop(sessionId);
	});

	ipcMain.handle("folder:select", async () => {
		if (!mainWindow) return null;
		const result = await dialog.showOpenDialog(mainWindow, {
			properties: ["openDirectory"],
		});
		if (result.canceled || result.filePaths.length === 0) return null;
		return result.filePaths[0];
	});

	ipcMain.handle("folder:read", async (_event, dirPath: string) => {
		try {
			const entries = fs.readdirSync(dirPath, { withFileTypes: true });
			return entries
				.filter((e) => !e.name.startsWith("."))
				.map((entry) => {
					const fullPath = path.join(dirPath, entry.name);
					let stats: fs.Stats | null = null;
					try {
						stats = fs.statSync(fullPath);
					} catch {
						stats = null;
					}
					return {
						name: entry.name,
						path: fullPath,
						isDirectory: entry.isDirectory(),
						size: stats?.size,
						modified: stats?.mtimeMs,
					};
				})
				.sort((a, b) => {
					if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
					return a.name.localeCompare(b.name);
				});
		} catch {
			return [];
		}
	});

	setupProviderHandlers(ipcMain);
}

app.whenReady().then(() => {
	setupIPC();
	createWindow();

	app.on("activate", () => {
		if (BrowserWindow.getAllWindows().length === 0) {
			createWindow();
		}
	});
});

app.on("window-all-closed", () => {
	if (process.platform !== "darwin") {
		app.quit();
	}
});
