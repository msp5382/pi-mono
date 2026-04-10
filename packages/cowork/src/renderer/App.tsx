import React, { useState, useEffect, useCallback, useRef } from "react";
import { Sidebar } from "./components/Sidebar";
import { ChatView } from "./components/ChatView";
import { WelcomeView } from "./components/WelcomeView";
import { SettingsPanel } from "./components/SettingsPanel";
import type { CoworkSession, AgentStreamEvent, ProviderConfig } from "../shared/ipc-types";

export function App() {
	const [sessions, setSessions] = useState<CoworkSession[]>([]);
	const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
	const [activeSession, setActiveSession] = useState<CoworkSession | null>(null);
	const [isStreaming, setIsStreaming] = useState(false);
	const [showSettings, setShowSettings] = useState(false);
	const [providerConfig, setProviderConfig] = useState<ProviderConfig>({ provider: "google", model: "gemini-2.5-flash" });
	const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
	const activeSessionRef = useRef(activeSession);
	activeSessionRef.current = activeSession;

	useEffect(() => {
		loadSessions();
		loadProviderConfig();
	}, []);

	useEffect(() => {
		const cleanup = window.coworkAPI.agent.onEvent((event: AgentStreamEvent) => {
			const current = activeSessionRef.current;
			if (!current || event.sessionId !== current.id) return;

			setActiveSession((prev) => {
				if (!prev) return prev;
				const updated = { ...prev, messages: [...prev.messages] };
				const lastIdx = updated.messages.length - 1;

				switch (event.type) {
					case "text_delta": {
						if (lastIdx >= 0 && updated.messages[lastIdx].role === "assistant") {
							updated.messages[lastIdx] = {
								...updated.messages[lastIdx],
								content: event.data.content as string,
							};
						}
						break;
					}
					case "tool_start": {
						if (lastIdx >= 0 && updated.messages[lastIdx].role === "assistant") {
							const msg = { ...updated.messages[lastIdx] };
							msg.toolCalls = [
								...(msg.toolCalls ?? []),
								{
									id: event.data.toolCallId as string,
									name: event.data.toolName as string,
									arguments: event.data.args as Record<string, unknown>,
									status: "running" as const,
								},
							];
							updated.messages[lastIdx] = msg;
						}
						break;
					}
					case "tool_end": {
						if (lastIdx >= 0 && updated.messages[lastIdx].role === "assistant") {
							const msg = { ...updated.messages[lastIdx] };
							msg.toolCalls = (msg.toolCalls ?? []).map((tc) =>
								tc.id === event.data.toolCallId
									? {
											...tc,
											status: (event.data.isError ? "error" : "done") as "error" | "done",
											result: String(event.data.result ?? ""),
										}
									: tc,
							);
							updated.messages[lastIdx] = msg;
						}
						break;
					}
					case "done": {
						if (lastIdx >= 0) {
							updated.messages[lastIdx] = { ...updated.messages[lastIdx], isStreaming: false };
						}
						setIsStreaming(false);
						break;
					}
					case "error": {
						if (lastIdx >= 0) {
							const errContent =
								updated.messages[lastIdx].content + `\n\n**Error:** ${event.data.message ?? "Unknown error"}`;
							updated.messages[lastIdx] = {
								...updated.messages[lastIdx],
								content: errContent,
								isStreaming: false,
							};
						}
						setIsStreaming(false);
						break;
					}
				}

				return updated;
			});
		});

		return cleanup;
	}, []);

	const loadSessions = async () => {
		const list = await window.coworkAPI.session.list();
		setSessions(list);
	};

	const loadProviderConfig = async () => {
		const config = await window.coworkAPI.provider.current();
		setProviderConfig(config);
	};

	const createSession = async () => {
		const session = await window.coworkAPI.session.create();
		setSessions((prev) => [session, ...prev]);
		setActiveSessionId(session.id);
		setActiveSession(session);
	};

	const selectSession = async (id: string) => {
		const session = await window.coworkAPI.session.load(id);
		if (session) {
			setActiveSessionId(id);
			setActiveSession(session);
		}
	};

	const deleteSession = async (id: string) => {
		await window.coworkAPI.session.delete(id);
		setSessions((prev) => prev.filter((s) => s.id !== id));
		if (activeSessionId === id) {
			setActiveSessionId(null);
			setActiveSession(null);
		}
	};

	const sendMessage = useCallback(
		async (message: string) => {
			if (!activeSession || isStreaming) return;

			setIsStreaming(true);
			const userMsg = {
				id: crypto.randomUUID(),
				role: "user" as const,
				content: message,
				timestamp: Date.now(),
			};
			const assistantMsg = {
				id: crypto.randomUUID(),
				role: "assistant" as const,
				content: "",
				timestamp: Date.now(),
				isStreaming: true,
				toolCalls: [],
			};

			setActiveSession((prev) => {
				if (!prev) return prev;
				return { ...prev, messages: [...prev.messages, userMsg, assistantMsg] };
			});

			setSessions((prev) => prev.map((s) => (s.id === activeSession.id ? { ...s, title: message.slice(0, 80), updatedAt: Date.now() } : s)));

			try {
				await window.coworkAPI.agent.prompt(activeSession.id, message);
			} catch {
				setIsStreaming(false);
			}
		},
		[activeSession, isStreaming],
	);

	const stopAgent = useCallback(async () => {
		if (activeSession) {
			await window.coworkAPI.agent.stop(activeSession.id);
			setIsStreaming(false);
		}
	}, [activeSession]);

	const selectFolder = async () => {
		const folder = await window.coworkAPI.folder.select();
		if (folder && activeSession) {
			setActiveSession((prev) => (prev ? { ...prev, workingDirectory: folder } : prev));
		}
	};

	return (
		<div className="flex h-full bg-surface">
			<Sidebar
				sessions={sessions}
				activeSessionId={activeSessionId}
				collapsed={sidebarCollapsed}
				onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
				onCreateSession={createSession}
				onSelectSession={selectSession}
				onDeleteSession={deleteSession}
				onOpenSettings={() => setShowSettings(true)}
			/>

			<main className="flex-1 flex flex-col min-w-0">
				<div className="drag-region h-12 flex items-center px-4 border-b border-border shrink-0">
					{!sidebarCollapsed ? null : (
						<button
							onClick={() => setSidebarCollapsed(false)}
							className="no-drag mr-3 p-1.5 rounded-md hover:bg-surface-overlay text-text-secondary"
						>
							<svg width="16" height="16" viewBox="0 0 16 16" fill="none">
								<path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
							</svg>
						</button>
					)}
					<span className="text-sm text-text-secondary font-medium">
						{activeSession?.title ?? "Cowork"}
					</span>
					{activeSession?.workingDirectory && (
						<span className="ml-2 text-xs text-text-muted bg-surface-overlay px-2 py-0.5 rounded">
							{activeSession.workingDirectory}
						</span>
					)}
					<div className="flex-1" />
					{activeSession && (
						<button
							onClick={selectFolder}
							className="no-drag px-3 py-1 text-xs text-text-secondary hover:text-text-primary hover:bg-surface-overlay rounded-md transition-colors"
						>
							Set Folder
						</button>
					)}
				</div>

				{activeSession ? (
					<ChatView
						session={activeSession}
						isStreaming={isStreaming}
						onSendMessage={sendMessage}
						onStop={stopAgent}
					/>
				) : (
					<WelcomeView onCreateSession={createSession} />
				)}
			</main>

			{showSettings && (
				<SettingsPanel
					config={providerConfig}
					onSave={(config) => {
						setProviderConfig(config);
						window.coworkAPI.provider.set(config);
						setShowSettings(false);
					}}
					onClose={() => setShowSettings(false)}
				/>
			)}
		</div>
	);
}
