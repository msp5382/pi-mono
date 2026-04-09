import { getEnvApiKey, getModels, getProviders } from "@mariozechner/pi-ai";
import type { IpcMain } from "electron";
import type { ModelInfo, ProviderConfig, ProviderInfo } from "../shared/ipc-types.js";

const PROVIDER_DISPLAY_NAMES: Record<string, string> = {
	openai: "OpenAI",
	anthropic: "Anthropic",
	google: "Google Gemini",
	"google-vertex": "Google Vertex AI",
	"amazon-bedrock": "Amazon Bedrock",
	mistral: "Mistral",
	groq: "Groq",
	cerebras: "Cerebras",
	xai: "xAI",
	openrouter: "OpenRouter",
	"github-copilot": "GitHub Copilot",
};

let currentConfig: ProviderConfig = {
	provider: "google",
	model: "gemini-2.5-flash",
};

export function setupProviderHandlers(ipcMain: IpcMain): void {
	ipcMain.handle("provider:list", async (): Promise<ProviderInfo[]> => {
		const providers = getProviders();
		return providers.map((p) => ({
			name: p,
			displayName: PROVIDER_DISPLAY_NAMES[p] ?? p,
			hasApiKey: !!getEnvApiKey(p),
		}));
	});

	ipcMain.handle("provider:models", async (_event, provider: string): Promise<ModelInfo[]> => {
		const models = getModels(provider as any);
		return models.map((m) => ({
			id: m.id,
			name: m.name || m.id,
			provider: m.provider,
		}));
	});

	ipcMain.handle("provider:set", async (_event, config: ProviderConfig) => {
		currentConfig = config;
	});

	ipcMain.handle("provider:current", async (): Promise<ProviderConfig> => {
		return currentConfig;
	});
}
