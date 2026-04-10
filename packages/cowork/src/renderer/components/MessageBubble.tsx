import React, { useState } from "react";
import type { CoworkMessage, CoworkToolCall } from "../../shared/ipc-types";

interface MessageBubbleProps {
	message: CoworkMessage;
}

export function MessageBubble({ message }: MessageBubbleProps) {
	if (message.role === "user") {
		return (
			<div className="flex justify-end animate-fade-in">
				<div className="max-w-[80%] bg-accent/10 border border-accent/20 rounded-2xl rounded-br-md px-4 py-3">
					<p className="text-sm text-text-primary whitespace-pre-wrap">{message.content}</p>
				</div>
			</div>
		);
	}

	return (
		<div className="animate-fade-in">
			<div className="flex items-start gap-3">
				<div className="w-7 h-7 bg-surface-overlay rounded-lg flex items-center justify-center shrink-0 mt-0.5">
					<svg width="14" height="14" viewBox="0 0 14 14" fill="none">
						<path d="M7 1L12.5 4.5V9.5L7 13L1.5 9.5V4.5L7 1Z" fill="currentColor" className="text-accent" fillOpacity="0.8" />
					</svg>
				</div>
				<div className="flex-1 min-w-0">
					{message.toolCalls && message.toolCalls.length > 0 && (
						<div className="mb-3 space-y-2">
							{message.toolCalls.map((tc) => (
								<ToolCallCard key={tc.id} toolCall={tc} />
							))}
						</div>
					)}
					{message.content && (
						<div className="prose prose-sm prose-invert max-w-none">
							<MarkdownContent content={message.content} />
						</div>
					)}
					{message.usage && (
						<div className="mt-2 text-xs text-text-muted">
							{message.usage.inputTokens + message.usage.outputTokens} tokens
							{message.usage.cost != null && message.usage.cost > 0 && ` / $${message.usage.cost.toFixed(4)}`}
						</div>
					)}
				</div>
			</div>
		</div>
	);
}

function ToolCallCard({ toolCall }: { toolCall: CoworkToolCall }) {
	const [expanded, setExpanded] = useState(false);
	const statusColor =
		toolCall.status === "running"
			? "text-warning"
			: toolCall.status === "error"
				? "text-error"
				: "text-success";
	const statusIcon =
		toolCall.status === "running"
			? "\u25B6"
			: toolCall.status === "error"
				? "\u2717"
				: "\u2713";

	return (
		<div className="border border-border rounded-lg overflow-hidden">
			<button
				onClick={() => setExpanded(!expanded)}
				className="w-full flex items-center gap-2 px-3 py-2 text-xs hover:bg-surface-overlay transition-colors"
			>
				<span className={statusColor}>{statusIcon}</span>
				<span className="font-medium text-text-secondary">{toolCall.name}</span>
				<span className="text-text-muted truncate flex-1 text-left">
					{summarizeArgs(toolCall.arguments)}
				</span>
				<svg
					width="12"
					height="12"
					viewBox="0 0 12 12"
					fill="none"
					className={`text-text-muted transition-transform ${expanded ? "rotate-180" : ""}`}
				>
					<path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
				</svg>
			</button>
			{expanded && (
				<div className="border-t border-border px-3 py-2 bg-surface">
					<div className="text-xs text-text-muted mb-1">Arguments:</div>
					<pre className="text-xs text-text-secondary overflow-x-auto whitespace-pre-wrap">
						{JSON.stringify(toolCall.arguments, null, 2)}
					</pre>
					{toolCall.result && (
						<>
							<div className="text-xs text-text-muted mt-2 mb-1">Result:</div>
							<pre className="text-xs text-text-secondary overflow-x-auto whitespace-pre-wrap max-h-48 overflow-y-auto">
								{toolCall.result.slice(0, 2000)}
								{toolCall.result.length > 2000 ? "..." : ""}
							</pre>
						</>
					)}
				</div>
			)}
		</div>
	);
}

function summarizeArgs(args: Record<string, unknown>): string {
	const parts: string[] = [];
	for (const [key, val] of Object.entries(args)) {
		const str = typeof val === "string" ? val : JSON.stringify(val);
		parts.push(`${key}: ${str.slice(0, 40)}`);
	}
	return parts.join(", ");
}

function MarkdownContent({ content }: { content: string }) {
	const parts = content.split(/(```[\s\S]*?```)/g);
	return (
		<>
			{parts.map((part, i) => {
				if (part.startsWith("```")) {
					const lines = part.split("\n");
					const lang = lines[0].replace("```", "").trim();
					const code = lines.slice(1, -1).join("\n");
					return (
						<pre key={i} className="bg-surface rounded-lg p-3 my-2 overflow-x-auto border border-border">
							{lang && <div className="text-xs text-text-muted mb-2">{lang}</div>}
							<code className="text-xs text-text-primary">{code}</code>
						</pre>
					);
				}
				return (
					<div key={i} className="text-sm text-text-primary leading-relaxed whitespace-pre-wrap">
						{renderInlineMarkdown(part)}
					</div>
				);
			})}
		</>
	);
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
	const nodes: React.ReactNode[] = [];
	const lines = text.split("\n");

	for (let i = 0; i < lines.length; i++) {
		let line = lines[i];

		if (line.startsWith("### ")) {
			nodes.push(
				<h3 key={i} className="text-base font-semibold mt-3 mb-1">
					{line.slice(4)}
				</h3>,
			);
		} else if (line.startsWith("## ")) {
			nodes.push(
				<h2 key={i} className="text-lg font-semibold mt-4 mb-1">
					{line.slice(3)}
				</h2>,
			);
		} else if (line.startsWith("# ")) {
			nodes.push(
				<h1 key={i} className="text-xl font-bold mt-4 mb-2">
					{line.slice(2)}
				</h1>,
			);
		} else if (line.startsWith("- ") || line.startsWith("* ")) {
			nodes.push(
				<div key={i} className="flex gap-2 ml-2">
					<span className="text-text-muted">{"\u2022"}</span>
					<span>{renderInlineFormatting(line.slice(2))}</span>
				</div>,
			);
		} else if (/^\d+\.\s/.test(line)) {
			const num = line.match(/^(\d+)\.\s/)![1];
			nodes.push(
				<div key={i} className="flex gap-2 ml-2">
					<span className="text-text-muted">{num}.</span>
					<span>{renderInlineFormatting(line.replace(/^\d+\.\s/, ""))}</span>
				</div>,
			);
		} else if (line.startsWith("> ")) {
			nodes.push(
				<blockquote key={i} className="border-l-2 border-accent pl-3 text-text-secondary italic">
					{renderInlineFormatting(line.slice(2))}
				</blockquote>,
			);
		} else {
			nodes.push(<span key={i}>{renderInlineFormatting(line)}{i < lines.length - 1 ? "\n" : ""}</span>);
		}
	}
	return nodes;
}

function renderInlineFormatting(text: string): React.ReactNode {
	const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g);
	return parts.map((part, i) => {
		if (part.startsWith("`") && part.endsWith("`")) {
			return (
				<code key={i} className="bg-surface-overlay px-1.5 py-0.5 rounded text-xs text-accent font-mono">
					{part.slice(1, -1)}
				</code>
			);
		}
		if (part.startsWith("**") && part.endsWith("**")) {
			return (
				<strong key={i} className="font-semibold">
					{part.slice(2, -2)}
				</strong>
			);
		}
		if (part.startsWith("*") && part.endsWith("*")) {
			return <em key={i}>{part.slice(1, -1)}</em>;
		}
		return part;
	});
}
