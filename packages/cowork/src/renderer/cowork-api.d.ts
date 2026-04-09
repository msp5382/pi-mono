import type {
	CoworkSession,
	AgentStreamEvent,
	ProviderConfig,
	ProviderInfo,
	ModelInfo,
	FileEntry,
} from "../shared/ipc-types";

interface CoworkAPI {
	session: {
		create(): Promise<CoworkSession>;
		list(): Promise<CoworkSession[]>;
		load(id: string): Promise<CoworkSession | null>;
		delete(id: string): Promise<void>;
	};
	agent: {
		prompt(sessionId: string, message: string): Promise<void>;
		stop(sessionId: string): Promise<void>;
		onEvent(callback: (event: AgentStreamEvent) => void): () => void;
	};
	provider: {
		list(): Promise<ProviderInfo[]>;
		models(provider: string): Promise<ModelInfo[]>;
		set(config: ProviderConfig): Promise<void>;
		current(): Promise<ProviderConfig>;
	};
	folder: {
		select(): Promise<string | null>;
		read(dirPath: string): Promise<FileEntry[]>;
	};
}

declare global {
	interface Window {
		coworkAPI: CoworkAPI;
	}
}
