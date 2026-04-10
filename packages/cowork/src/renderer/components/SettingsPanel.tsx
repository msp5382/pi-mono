import React, { useState, useEffect } from "react";
import type { ProviderConfig, ProviderInfo, ModelInfo } from "../../shared/ipc-types";

interface SettingsPanelProps {
	config: ProviderConfig;
	onSave: (config: ProviderConfig) => void;
	onClose: () => void;
}

export function SettingsPanel({ config, onSave, onClose }: SettingsPanelProps) {
	const [providers, setProviders] = useState<ProviderInfo[]>([]);
	const [models, setModels] = useState<ModelInfo[]>([]);
	const [provider, setProvider] = useState(config.provider);
	const [model, setModel] = useState(config.model);
	const [apiKey, setApiKey] = useState(config.apiKey ?? "");

	useEffect(() => {
		window.coworkAPI.provider.list().then(setProviders);
	}, []);

	useEffect(() => {
		window.coworkAPI.provider.models(provider).then((m) => {
			setModels(m);
			if (m.length > 0 && !m.find((mi) => mi.id === model)) {
				setModel(m[0].id);
			}
		});
	}, [provider]);

	return (
		<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
			<div
				className="bg-surface-raised border border-border rounded-2xl w-[480px] max-h-[80vh] overflow-y-auto shadow-2xl"
				onClick={(e) => e.stopPropagation()}
			>
				<div className="flex items-center justify-between px-5 py-4 border-b border-border">
					<h2 className="text-base font-semibold text-text-primary">Settings</h2>
					<button onClick={onClose} className="p-1 rounded-md hover:bg-surface-overlay text-text-secondary">
						<svg width="14" height="14" viewBox="0 0 14 14" fill="none">
							<path d="M3 3L11 11M11 3L3 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
						</svg>
					</button>
				</div>

				<div className="p-5 space-y-4">
					<div>
						<label className="block text-xs font-medium text-text-secondary mb-1.5">Provider</label>
						<select
							value={provider}
							onChange={(e) => setProvider(e.target.value)}
							className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-accent/50"
						>
							{providers.map((p) => (
								<option key={p.name} value={p.name}>
									{p.displayName} {p.hasApiKey ? "(key detected)" : ""}
								</option>
							))}
						</select>
					</div>

					<div>
						<label className="block text-xs font-medium text-text-secondary mb-1.5">Model</label>
						<select
							value={model}
							onChange={(e) => setModel(e.target.value)}
							className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-accent/50"
						>
							{models.map((m) => (
								<option key={m.id} value={m.id}>
									{m.name}
								</option>
							))}
						</select>
					</div>

					<div>
						<label className="block text-xs font-medium text-text-secondary mb-1.5">API Key (optional override)</label>
						<input
							type="password"
							value={apiKey}
							onChange={(e) => setApiKey(e.target.value)}
							placeholder="Uses environment variable by default"
							className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent/50"
						/>
						<p className="text-xs text-text-muted mt-1">
							Leave empty to use the environment variable for the selected provider.
						</p>
					</div>
				</div>

				<div className="flex justify-end gap-2 px-5 py-4 border-t border-border">
					<button
						onClick={onClose}
						className="px-4 py-2 text-sm text-text-secondary hover:text-text-primary rounded-lg hover:bg-surface-overlay transition-colors"
					>
						Cancel
					</button>
					<button
						onClick={() => onSave({ provider, model, apiKey: apiKey || undefined })}
						className="px-4 py-2 text-sm bg-accent hover:bg-accent-hover text-white rounded-lg transition-colors"
					>
						Save
					</button>
				</div>
			</div>
		</div>
	);
}
