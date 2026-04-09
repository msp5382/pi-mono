import React, { useState, useRef, useEffect } from "react";

interface ChatInputProps {
	onSend: (message: string) => void;
	onStop: () => void;
	isStreaming: boolean;
	disabled: boolean;
}

export function ChatInput({ onSend, onStop, isStreaming, disabled }: ChatInputProps) {
	const [value, setValue] = useState("");
	const textareaRef = useRef<HTMLTextAreaElement>(null);

	useEffect(() => {
		if (textareaRef.current) {
			textareaRef.current.style.height = "auto";
			textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + "px";
		}
	}, [value]);

	const handleSubmit = () => {
		const trimmed = value.trim();
		if (!trimmed || disabled) return;
		onSend(trimmed);
		setValue("");
	};

	const handleKeyDown = (e: React.KeyboardEvent) => {
		if (e.key === "Enter" && !e.shiftKey) {
			e.preventDefault();
			handleSubmit();
		}
	};

	return (
		<div className="border-t border-border px-4 py-3">
			<div className="max-w-3xl mx-auto">
				<div className="relative bg-surface-raised border border-border rounded-xl overflow-hidden focus-within:border-accent/50 transition-colors">
					<textarea
						ref={textareaRef}
						value={value}
						onChange={(e) => setValue(e.target.value)}
						onKeyDown={handleKeyDown}
						placeholder="Describe what you need..."
						disabled={disabled || isStreaming}
						rows={1}
						className="w-full bg-transparent px-4 py-3 pr-24 text-sm text-text-primary placeholder:text-text-muted resize-none focus:outline-none disabled:opacity-50"
					/>
					<div className="absolute right-2 bottom-2 flex items-center gap-1">
						{isStreaming ? (
							<button
								onClick={onStop}
								className="flex items-center gap-1.5 px-3 py-1.5 bg-error/10 text-error text-xs font-medium rounded-lg hover:bg-error/20 transition-colors"
							>
								<svg width="10" height="10" viewBox="0 0 10 10" fill="none">
									<rect x="1" y="1" width="8" height="8" rx="1" fill="currentColor" />
								</svg>
								Stop
							</button>
						) : (
							<button
								onClick={handleSubmit}
								disabled={!value.trim() || disabled}
								className="flex items-center gap-1.5 px-3 py-1.5 bg-accent text-white text-xs font-medium rounded-lg hover:bg-accent-hover disabled:opacity-30 disabled:hover:bg-accent transition-colors"
							>
								Send
								<svg width="12" height="12" viewBox="0 0 12 12" fill="none">
									<path d="M2 6H10M7 3L10 6L7 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
								</svg>
							</button>
						)}
					</div>
				</div>
				<div className="flex items-center justify-between mt-2 px-1">
					<p className="text-xs text-text-muted">
						Shift+Enter for new line
					</p>
				</div>
			</div>
		</div>
	);
}
