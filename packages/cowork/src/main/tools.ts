import type { AgentTool, AgentToolResult } from "@mariozechner/pi-agent-core";
import { Type } from "@sinclair/typebox";
import { execSync } from "child_process";
import fs from "fs";
import path from "path";

function makeTextResult(text: string): AgentToolResult<void> {
	return { content: [{ type: "text", text }], details: undefined };
}

const ReadFileParams = Type.Object({
	path: Type.String({ description: "Absolute or relative path to the file" }),
});

const WriteFileParams = Type.Object({
	path: Type.String({ description: "Absolute or relative path to write to" }),
	content: Type.String({ description: "Content to write" }),
});

const ListDirectoryParams = Type.Object({
	path: Type.String({ description: "Directory path to list (default: working directory)" }),
});

const RunCommandParams = Type.Object({
	command: Type.String({ description: "Shell command to execute" }),
});

const SearchFilesParams = Type.Object({
	pattern: Type.String({ description: "Search pattern (e.g., '*.ts', 'README*')" }),
	directory: Type.Optional(Type.String({ description: "Directory to search in" })),
});

export function createCoworkTools(workingDirectory?: string): AgentTool<any, any>[] {
	const cwd = workingDirectory ?? process.cwd();

	const readFile: AgentTool<typeof ReadFileParams, void> = {
		name: "read_file",
		label: "Read File",
		description: "Read the contents of a file at the given path",
		parameters: ReadFileParams,
		execute: async (_id, params) => {
			try {
				const filePath = path.resolve(cwd, params.path);
				const content = fs.readFileSync(filePath, "utf-8");
				return makeTextResult(content);
			} catch (e) {
				throw new Error(`Failed to read file: ${e instanceof Error ? e.message : e}`);
			}
		},
	};

	const writeFile: AgentTool<typeof WriteFileParams, void> = {
		name: "write_file",
		label: "Write File",
		description: "Write content to a file, creating directories as needed",
		parameters: WriteFileParams,
		execute: async (_id, params) => {
			try {
				const filePath = path.resolve(cwd, params.path);
				fs.mkdirSync(path.dirname(filePath), { recursive: true });
				fs.writeFileSync(filePath, params.content, "utf-8");
				return makeTextResult(`File written: ${filePath}`);
			} catch (e) {
				throw new Error(`Failed to write file: ${e instanceof Error ? e.message : e}`);
			}
		},
	};

	const listDirectory: AgentTool<typeof ListDirectoryParams, void> = {
		name: "list_directory",
		label: "List Directory",
		description: "List files and directories at the given path",
		parameters: ListDirectoryParams,
		execute: async (_id, params) => {
			try {
				const dirPath = path.resolve(cwd, params.path || ".");
				const entries = fs.readdirSync(dirPath, { withFileTypes: true });
				const listing = entries
					.filter((e) => !e.name.startsWith("."))
					.map((e) => {
						const icon = e.isDirectory() ? "d" : "f";
						let size = "";
						if (!e.isDirectory()) {
							try {
								const stats = fs.statSync(path.join(dirPath, e.name));
								size = ` (${formatSize(stats.size)})`;
							} catch {
								size = "";
							}
						}
						return `[${icon}] ${e.name}${size}`;
					})
					.join("\n");
				return makeTextResult(listing || "(empty directory)");
			} catch (e) {
				throw new Error(`Failed to list directory: ${e instanceof Error ? e.message : e}`);
			}
		},
	};

	const runCommand: AgentTool<typeof RunCommandParams, void> = {
		name: "run_command",
		label: "Run Command",
		description: "Execute a shell command and return its output",
		parameters: RunCommandParams,
		execute: async (_id, params) => {
			try {
				const output = execSync(params.command, {
					cwd,
					encoding: "utf-8",
					timeout: 30000,
					maxBuffer: 1024 * 1024,
				});
				return makeTextResult(output);
			} catch (e: unknown) {
				const execError = e as { stderr?: string; stdout?: string; message: string };
				const stderr = execError.stderr || "";
				const stdout = execError.stdout || "";
				throw new Error(`Command failed:\n${stderr}\n${stdout}`);
			}
		},
	};

	const searchFiles: AgentTool<typeof SearchFilesParams, void> = {
		name: "search_files",
		label: "Search Files",
		description: "Search for files matching a pattern using glob-like matching",
		parameters: SearchFilesParams,
		execute: async (_id, params) => {
			try {
				const searchDir = path.resolve(cwd, params.directory || ".");
				const results: string[] = [];
				searchRecursive(searchDir, params.pattern, results, 0, 3);
				return makeTextResult(results.length > 0 ? results.join("\n") : "No files found");
			} catch (e) {
				throw new Error(`Search failed: ${e instanceof Error ? e.message : e}`);
			}
		},
	};

	return [readFile, writeFile, listDirectory, runCommand, searchFiles];
}

function formatSize(bytes: number): string {
	if (bytes < 1024) return `${bytes}B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
	return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

function searchRecursive(dir: string, pattern: string, results: string[], depth: number, maxDepth: number): void {
	if (depth > maxDepth || results.length > 100) return;
	try {
		const entries = fs.readdirSync(dir, { withFileTypes: true });
		for (const entry of entries) {
			if (entry.name.startsWith(".")) continue;
			const fullPath = path.join(dir, entry.name);
			if (entry.isDirectory()) {
				searchRecursive(fullPath, pattern, results, depth + 1, maxDepth);
			} else if (matchGlob(entry.name, pattern)) {
				results.push(fullPath);
			}
		}
	} catch {
		// Skip inaccessible directories
	}
}

function matchGlob(name: string, pattern: string): boolean {
	const regex = new RegExp(`^${pattern.replace(/\./g, "\\.").replace(/\*/g, ".*").replace(/\?/g, ".")}$`);
	return regex.test(name);
}
