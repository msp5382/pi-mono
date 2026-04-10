import type { AgentEvent } from "@mariozechner/pi-agent-core";
import { Agent } from "@mariozechner/pi-agent-core";
import type { Api, Model } from "@mariozechner/pi-ai";
import { getEnvApiKey, getModel, getModels } from "@mariozechner/pi-ai";
import crypto from "crypto";
import type { AgentStreamEvent, CoworkSession, ProviderConfig } from "../shared/ipc-types.js";
import { createCoworkTools } from "./tools.js";

interface ActiveAgent {
	agent: Agent;
	abortController: AbortController;
}

export class AgentManager {
	private agents = new Map<string, ActiveAgent>();
	private config: ProviderConfig = {
		provider: "google",
		model: "gemini-2.5-flash",
	};

	setConfig(config: ProviderConfig): void {
		this.config = config;
	}

	getConfig(): ProviderConfig {
		return this.config;
	}

	private resolveModel(): Model<Api> {
		const model = getModel(this.config.provider as any, this.config.model as any);
		if (!model) {
			const models = getModels(this.config.provider as any);
			if (models.length > 0) return models[0];
			throw new Error(`No model found for ${this.config.provider}/${this.config.model}`);
		}
		return model;
	}

	async prompt(
		sessionId: string,
		session: CoworkSession,
		message: string,
		onEvent: (event: AgentStreamEvent) => void,
	): Promise<void> {
		this.stop(sessionId);

		const model = this.resolveModel();
		const abortController = new AbortController();
		const tools = createCoworkTools(session.workingDirectory);

		const agent = new Agent({
			getApiKey: () => this.config.apiKey ?? getEnvApiKey(model.provider),
			initialState: {
				model,
				systemPrompt: this.buildSystemPrompt(session),
				tools,
			},
		});

		this.agents.set(sessionId, { agent, abortController });

		const userMsg = {
			id: crypto.randomUUID(),
			role: "user" as const,
			content: message,
			timestamp: Date.now(),
		};
		session.messages.push(userMsg);

		const currentAssistantMsg: CoworkSession["messages"][0] & {
			toolCalls: NonNullable<CoworkSession["messages"][0]["toolCalls"]>;
		} = {
			id: crypto.randomUUID(),
			role: "assistant" as const,
			content: "",
			timestamp: Date.now(),
			isStreaming: true,
			toolCalls: [],
		};
		session.messages.push(currentAssistantMsg);

		agent.subscribe((event: AgentEvent) => {
			if (abortController.signal.aborted) return;

			switch (event.type) {
				case "message_update": {
					const assistantEvent = event.assistantMessageEvent;
					if (assistantEvent.type === "text_delta") {
						currentAssistantMsg.content += assistantEvent.delta;
						onEvent({
							sessionId,
							type: "text_delta",
							data: { delta: assistantEvent.delta, content: currentAssistantMsg.content },
						});
					} else if (assistantEvent.type === "thinking_delta") {
						onEvent({
							sessionId,
							type: "thinking_delta",
							data: { delta: assistantEvent.delta },
						});
					}
					break;
				}
				case "tool_execution_start": {
					currentAssistantMsg.toolCalls!.push({
						id: event.toolCallId,
						name: event.toolName,
						arguments: event.args as Record<string, unknown>,
						status: "running",
					});
					onEvent({
						sessionId,
						type: "tool_start",
						data: { toolCallId: event.toolCallId, toolName: event.toolName, args: event.args },
					});
					break;
				}
				case "tool_execution_end": {
					const tc = currentAssistantMsg.toolCalls!.find((t) => t.id === event.toolCallId);
					if (tc) {
						tc.status = event.isError ? "error" : "done";
						tc.result = typeof event.result === "string" ? event.result : JSON.stringify(event.result);
					}
					onEvent({
						sessionId,
						type: "tool_end",
						data: {
							toolCallId: event.toolCallId,
							toolName: event.toolName,
							result: event.result,
							isError: event.isError,
						},
					});
					break;
				}
				case "agent_end": {
					currentAssistantMsg.isStreaming = false;
					const lastMsg = event.messages[event.messages.length - 1];
					if (lastMsg?.role === "assistant") {
						currentAssistantMsg.usage = {
							inputTokens: lastMsg.usage?.input ?? 0,
							outputTokens: lastMsg.usage?.output ?? 0,
							cost: lastMsg.usage?.cost?.total,
						};
					}
					onEvent({ sessionId, type: "done", data: {} });
					break;
				}
			}
		});

		try {
			await agent.prompt(message);
		} catch (error) {
			currentAssistantMsg.isStreaming = false;
			const errMsg = error instanceof Error ? error.message : String(error);
			onEvent({
				sessionId,
				type: "error",
				data: { message: errMsg },
			});
		} finally {
			this.agents.delete(sessionId);
		}
	}

	stop(sessionId: string): void {
		const active = this.agents.get(sessionId);
		if (active) {
			active.abortController.abort();
			this.agents.delete(sessionId);
		}
	}

	private buildSystemPrompt(session: CoworkSession): string {
		const parts = [
			"You are a helpful AI assistant in a desktop application called Cowork.",
			"You help users with knowledge work: organizing files, creating documents, analyzing data, and automating tasks.",
			"You have access to tools for reading and writing files, listing directories, and executing commands.",
			"Be concise and helpful. When working with files, always confirm before making destructive changes.",
			"Format your responses using Markdown for readability.",
		];
		if (session.workingDirectory) {
			parts.push(`\nThe user's working directory is: ${session.workingDirectory}`);
		}
		return parts.join("\n");
	}
}
