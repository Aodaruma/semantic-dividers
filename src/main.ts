import { Plugin } from 'obsidian';
import { registerInsertDividerCommands } from './commands/insert-divider';
import { createDividerEditorExtension } from './editor/divider-extension';
import { createDividerPostProcessor } from './reading/divider-post-processor';
import {
	normalizeSettings,
	type SemanticDividersSettings,
} from './settings';
import { SemanticDividersSettingTab } from './settings-tab';
import { applyStyleSettings, clearStyleSettings } from './style-settings';

export default class SemanticDividersPlugin extends Plugin {
	settings!: SemanticDividersSettings;
	private readonly styledDocuments = new Set<Document>();

	async onload(): Promise<void> {
		this.settings = normalizeSettings(await this.loadData());
		this.addStyledDocument(document);

		this.registerMarkdownPostProcessor(
			createDividerPostProcessor(() => this.settings),
		);
		this.registerEditorExtension(
			createDividerEditorExtension(() => this.settings),
		);
		registerInsertDividerCommands(this);
		this.addSettingTab(new SemanticDividersSettingTab(this.app, this));

		this.registerEvent(
			this.app.workspace.on('window-open', (_workspaceWindow, window) => {
				this.addStyledDocument(window.document);
			}),
		);
		this.registerEvent(
			this.app.workspace.on('window-close', (_workspaceWindow, window) => {
				clearStyleSettings(window.document);
				this.styledDocuments.delete(window.document);
			}),
		);
	}

	onunload(): void {
		for (const document of this.styledDocuments) {
			clearStyleSettings(document);
		}
		this.styledDocuments.clear();
	}

	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
		for (const document of this.styledDocuments) {
			applyStyleSettings(document, this.settings);
		}
		this.app.workspace.updateOptions();
	}

	private addStyledDocument(document: Document): void {
		this.styledDocuments.add(document);
		applyStyleSettings(document, this.settings);
	}
}
