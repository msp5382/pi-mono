import React from "react";

interface WelcomeViewProps {
	onCreateSession: () => void;
}

export function WelcomeView({ onCreateSession }: WelcomeViewProps) {
	return (
		<div className="flex-1 flex items-center justify-center">
			<div className="text-center max-w-md">
				<div className="w-16 h-16 bg-surface-overlay rounded-2xl flex items-center justify-center mx-auto mb-6">
					<svg width="32" height="32" viewBox="0 0 32 32" fill="none">
						<path
							d="M16 2L28 9V23L16 30L4 23V9L16 2Z"
							stroke="currentColor"
							strokeWidth="1.5"
							className="text-accent"
						/>
						<path
							d="M16 10L22 13.5V20.5L16 24L10 20.5V13.5L16 10Z"
							fill="currentColor"
							className="text-accent"
							fillOpacity="0.3"
						/>
					</svg>
				</div>
				<h1 className="text-2xl font-semibold text-text-primary mb-2">
					Delegate to Cowork, delight in the result
				</h1>
				<p className="text-text-secondary text-sm mb-8 leading-relaxed">
					Hand off a task, get a polished deliverable. Organize files, build spreadsheets,
					prepare reports, and more.
				</p>
				<div className="grid grid-cols-2 gap-3 mb-8">
					{[
						{ icon: "\uD83D\uDCC1", label: "Organize files", desc: "Sort and rename" },
						{ icon: "\uD83D\uDCCA", label: "Build spreadsheets", desc: "Extract and format" },
						{ icon: "\uD83D\uDCDD", label: "Prepare reports", desc: "Draft from notes" },
						{ icon: "\uD83D\uDD0D", label: "Analyze data", desc: "Find patterns" },
					].map((item) => (
						<div
							key={item.label}
							className="p-3 bg-surface-raised border border-border rounded-xl text-left hover:border-border-bright transition-colors"
						>
							<span className="text-lg">{item.icon}</span>
							<div className="text-sm font-medium text-text-primary mt-1">{item.label}</div>
							<div className="text-xs text-text-muted">{item.desc}</div>
						</div>
					))}
				</div>
				<button
					onClick={onCreateSession}
					className="inline-flex items-center gap-2 px-6 py-2.5 bg-accent hover:bg-accent-hover text-white text-sm font-medium rounded-xl transition-colors"
				>
					<svg width="14" height="14" viewBox="0 0 14 14" fill="none">
						<path d="M7 2V12M2 7H12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
					</svg>
					New Session
				</button>
			</div>
		</div>
	);
}
