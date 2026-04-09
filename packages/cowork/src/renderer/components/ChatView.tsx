import React, { useRef, useEffect } from "react";
import { MessageBubble } from "./MessageBubble";
import { ChatInput } from "./ChatInput";
import type { CoworkSession } from "../../shared/ipc-types";

interface ChatViewProps {
	session: CoworkSession;
	isStreaming: boolean;
	onSendMessage: (message: string) => void;
	onStop: () => void;
}

export function ChatView({ session, isStreaming, onSendMessage, onStop }: ChatViewProps) {
	const scrollRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (scrollRef.current) {
			scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
		}
	}, [session.messages]);

	return (
		<div className="flex-1 flex flex-col min-h-0">
			<div ref={scrollRef} className="flex-1 overflow-y-auto">
				<div className="max-w-3xl mx-auto px-4 py-6 space-y-4">
					{session.messages.length === 0 ? (
						<div className="flex items-center justify-center h-64">
							<div className="text-center">
								<div className="w-12 h-12 bg-surface-overlay rounded-2xl flex items-center justify-center mx-auto mb-4">
									<svg width="24" height="24" viewBox="0 0 24 24" fill="none">
										<path
											d="M12 2L20 7V17L12 22L4 17V7L12 2Z"
											stroke="currentColor"
											strokeWidth="1.5"
											className="text-accent"
										/>
									</svg>
								</div>
								<p className="text-text-secondary text-sm">What would you like to work on?</p>
							</div>
						</div>
					) : (
						session.messages.map((msg) => <MessageBubble key={msg.id} message={msg} />)
					)}

					{isStreaming && (
						<div className="flex items-center gap-2 text-text-muted text-sm py-2">
							<div className="flex gap-1">
								<div className="w-1.5 h-1.5 bg-accent rounded-full animate-pulse-dot" />
								<div className="w-1.5 h-1.5 bg-accent rounded-full animate-pulse-dot" style={{ animationDelay: "0.3s" }} />
								<div className="w-1.5 h-1.5 bg-accent rounded-full animate-pulse-dot" style={{ animationDelay: "0.6s" }} />
							</div>
							<span>Working...</span>
						</div>
					)}
				</div>
			</div>

			<ChatInput
				onSend={onSendMessage}
				onStop={onStop}
				isStreaming={isStreaming}
				disabled={!session}
			/>
		</div>
	);
}
