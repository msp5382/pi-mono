export interface CoworkMessage {
	id: string;
	role: "user" | "assistant" | "toolResult";
	content: string;
	timestamp: number;
	toolCalls?: CoworkToolCall[];
	toolResults?: CoworkToolResult[];
	isStreaming?: boolean;
	usage?: { inputTokens: number; outputTokens: number; cost?: number };
}

export interface CoworkToolCall {
	id: string;
	name: string;
	arguments: Record<string, unknown>;
	status: "pending" | "running" | "done" | "error";
	result?: string;
}

export interface CoworkToolResult {
	toolCallId: string;
	toolName: string;
	content: string;
	isError: boolean;
}

export interface CoworkSession {
	id: string;
	title: string;
	messages: CoworkMessage[];
	createdAt: number;
	updatedAt: number;
	workingDirectory?: string;
}

export interface ProviderConfig {
	provider: string;
	model: string;
	apiKey?: string;
}

export type AgentStatus = "idle" | "streaming" | "tool_executing" | "error";

export interface IpcChannels {
	"session:create": () => CoworkSession;
	"session:list": () => CoworkSession[];
	"session:load": (id: string) => CoworkSession | null;
	"session:delete": (id: string) => void;
	"agent:prompt": (sessionId: string, message: string) => void;
	"agent:stop": (sessionId: string) => void;
	"agent:event": (event: AgentStreamEvent) => void;
	"provider:list": () => ProviderInfo[];
	"provider:models": (provider: string) => ModelInfo[];
	"provider:set": (config: ProviderConfig) => void;
	"provider:current": () => ProviderConfig;
	"folder:select": () => string | null;
	"folder:read": (dirPath: string) => FileEntry[];
}

export interface AgentStreamEvent {
	sessionId: string;
	type:
		| "message_start"
		| "text_delta"
		| "text_end"
		| "thinking_start"
		| "thinking_delta"
		| "thinking_end"
		| "tool_start"
		| "tool_update"
		| "tool_end"
		| "done"
		| "error";
	data: Record<string, unknown>;
}

export interface ProviderInfo {
	name: string;
	displayName: string;
	hasApiKey: boolean;
}

export interface ModelInfo {
	id: string;
	name: string;
	provider: string;
}

export interface FileEntry {
	name: string;
	path: string;
	isDirectory: boolean;
	size?: number;
	modified?: number;
}
