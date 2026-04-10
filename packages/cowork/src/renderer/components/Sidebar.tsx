import React from "react";
import type { CoworkSession } from "../../shared/ipc-types";

interface SidebarProps {
	sessions: CoworkSession[];
	activeSessionId: string | null;
	collapsed: boolean;
	onToggle: () => void;
	onCreateSession: () => void;
	onSelectSession: (id: string) => void;
	onDeleteSession: (id: string) => void;
	onOpenSettings: () => void;
}

export function Sidebar({
	sessions,
	activeSessionId,
	collapsed,
	onToggle,
	onCreateSession,
	onSelectSession,
	onDeleteSession,
	onOpenSettings,
}: SidebarProps) {
	if (collapsed) return null;

	return (
		<div className="w-64 bg-surface-raised border-r border-border flex flex-col shrink-0">
			<div className="drag-region h-12 flex items-center px-3 border-b border-border">
				<div className="flex items-center gap-2 no-drag">
					<div className="w-6 h-6 bg-accent rounded-md flex items-center justify-center">
						<svg width="14" height="14" viewBox="0 0 14 14" fill="none">
							<path d="M7 1L12.5 4.5V9.5L7 13L1.5 9.5V4.5L7 1Z" fill="white" fillOpacity="0.9" />
						</svg>
					</div>
					<span className="text-sm font-semibold text-text-primary">Cowork</span>
				</div>
				<div className="flex-1" />
				<button
					onClick={onToggle}
					className="no-drag p-1.5 rounded-md hover:bg-surface-overlay text-text-secondary"
					title="Collapse sidebar"
				>
					<svg width="14" height="14" viewBox="0 0 14 14" fill="none">
						<path d="M9 3L5 7L9 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
					</svg>
				</button>
			</div>

			<div className="p-2">
				<button
					onClick={onCreateSession}
					className="w-full flex items-center gap-2 px-3 py-2 text-sm text-text-secondary hover:text-text-primary hover:bg-surface-overlay rounded-lg transition-colors"
				>
					<svg width="14" height="14" viewBox="0 0 14 14" fill="none">
						<path d="M7 2V12M2 7H12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
					</svg>
					New Session
				</button>
			</div>

			<div className="flex-1 overflow-y-auto px-2 py-1">
				{sessions.length === 0 ? (
					<p className="text-xs text-text-muted px-3 py-4 text-center">
						No sessions yet. Create one to get started.
					</p>
				) : (
					sessions.map((session) => (
						<div
							key={session.id}
							onClick={() => onSelectSession(session.id)}
							className={`group flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer mb-0.5 transition-colors ${
								session.id === activeSessionId
									? "bg-surface-overlay text-text-primary"
									: "text-text-secondary hover:bg-surface-overlay hover:text-text-primary"
							}`}
						>
							<span className="flex-1 text-sm truncate">{session.title}</span>
							<button
								onClick={(e) => {
									e.stopPropagation();
									onDeleteSession(session.id);
								}}
								className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-border text-text-muted hover:text-error transition-all"
							>
								<svg width="12" height="12" viewBox="0 0 12 12" fill="none">
									<path d="M3 3L9 9M9 3L3 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
								</svg>
							</button>
						</div>
					))
				)}
			</div>

			<div className="p-2 border-t border-border">
				<button
					onClick={onOpenSettings}
					className="w-full flex items-center gap-2 px-3 py-2 text-sm text-text-secondary hover:text-text-primary hover:bg-surface-overlay rounded-lg transition-colors"
				>
					<svg width="14" height="14" viewBox="0 0 14 14" fill="none">
						<circle cx="7" cy="7" r="2.5" stroke="currentColor" strokeWidth="1.5" />
						<path
							d="M7 1V2.5M7 11.5V13M1 7H2.5M11.5 7H13M2.5 2.5L3.5 3.5M10.5 10.5L11.5 11.5M11.5 2.5L10.5 3.5M3.5 10.5L2.5 11.5"
							stroke="currentColor"
							strokeWidth="1.2"
							strokeLinecap="round"
						/>
					</svg>
					Settings
				</button>
			</div>
		</div>
	);
}
