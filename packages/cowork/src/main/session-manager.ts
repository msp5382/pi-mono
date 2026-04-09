import crypto from "crypto";
import type { CoworkSession } from "../shared/ipc-types.js";

export class SessionManager {
	private sessions = new Map<string, CoworkSession>();

	create(): CoworkSession {
		const id = crypto.randomUUID();
		const session: CoworkSession = {
			id,
			title: "New Session",
			messages: [],
			createdAt: Date.now(),
			updatedAt: Date.now(),
		};
		this.sessions.set(id, session);
		return session;
	}

	list(): CoworkSession[] {
		return Array.from(this.sessions.values())
			.sort((a, b) => b.updatedAt - a.updatedAt)
			.map((s) => ({ ...s, messages: [] }));
	}

	load(id: string): CoworkSession | null {
		return this.sessions.get(id) ?? null;
	}

	save(session: CoworkSession): void {
		session.updatedAt = Date.now();
		if (session.messages.length > 0 && session.title === "New Session") {
			const firstMsg = session.messages[0];
			if (firstMsg.role === "user") {
				session.title = firstMsg.content.slice(0, 80) + (firstMsg.content.length > 80 ? "..." : "");
			}
		}
		this.sessions.set(session.id, session);
	}

	delete(id: string): void {
		this.sessions.delete(id);
	}
}
