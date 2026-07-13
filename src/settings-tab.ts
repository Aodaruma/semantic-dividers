import {
	App,
	PluginSettingTab,
	Setting,
	type SettingDefinitionItem,
} from 'obsidian';
import type SemanticDividersPlugin from './main';
import {
	createSettingDefinitions,
	DIVIDER_LABELS,
	isDividerLineStyle,
	LINE_STYLE_LABELS,
} from './settings-definitions';
import {
	DEFAULT_SETTINGS,
	DIVIDER_KINDS,
	normalizeSettings,
	type DividerKind,
	type DividerStyleSettings,
} from './settings';

export class SemanticDividersSettingTab extends PluginSettingTab {
	constructor(
		app: App,
		private readonly plugin: SemanticDividersPlugin,
	) {
		super(app, plugin);
	}

	display(): void {
		this.renderLegacySettings();
	}

	getSettingDefinitions(): SettingDefinitionItem[] {
		return createSettingDefinitions({
			getSettings: () => this.plugin.settings,
			saveSettings: () => this.plugin.saveSettings(),
			restoreDefaults: async () => {
				this.plugin.settings = normalizeSettings(DEFAULT_SETTINGS);
				await this.plugin.saveSettings();
				this.refreshDeclarativeSettings();
			},
		});
	}

	private renderLegacySettings(): void {
		const { containerEl } = this;
		containerEl.empty();

		new Setting(containerEl).setName('Syntax').setHeading();
		new Setting(containerEl)
			.setName('Support spaced syntax')
			.setDesc('Also recognize forms such as - - -, * * *, and _ _ _.')
			.addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings.supportSpacedSyntax)
					.onChange(async (value) => {
						this.plugin.settings.supportSpacedSyntax = value;
						await this.plugin.saveSettings();
					}),
			);

		new Setting(containerEl)
			.setName('Show Markdown on the active divider line')
			.setDesc(
				'Reveal the Markdown marker while editing a divider.',
			)
			.addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings.showSourceOnActiveLine)
					.onChange(async (value) => {
						this.plugin.settings.showSourceOnActiveLine = value;
						await this.plugin.saveSettings();
					}),
			);

		for (const kind of DIVIDER_KINDS) {
			this.addDividerSettings(containerEl, kind);
		}

		new Setting(containerEl).setName('Reset').setHeading();
		new Setting(containerEl)
			.setName('Restore default styles')
			.setDesc('Reset all syntax and divider appearance settings.')
			.addButton((button) =>
					button.setButtonText('Restore defaults').onClick(async () => {
						this.plugin.settings = normalizeSettings(DEFAULT_SETTINGS);
						await this.plugin.saveSettings();
						this.renderLegacySettings();
					}),
			);
	}

	private refreshDeclarativeSettings(): void {
		const update = Reflect.get(this, 'update');
		if (typeof update === 'function') {
			Reflect.apply(update, this, []);
		}
	}

	private addDividerSettings(containerEl: HTMLElement, kind: DividerKind): void {
		const settings = this.plugin.settings[kind];

		new Setting(containerEl).setName(DIVIDER_LABELS[kind]).setHeading();
		new Setting(containerEl)
			.setName('Enable custom style')
			.setDesc('Use the configured appearance for this divider level.')
			.addToggle((toggle) =>
				toggle.setValue(settings.enabled).onChange(async (value) => {
					settings.enabled = value;
					await this.plugin.saveSettings();
				}),
			);

		this.addSlider(
			containerEl,
			settings,
			'width',
			'Width',
			'Width as a percentage of the content area.',
			5,
			100,
			1,
		);
		this.addSlider(
			containerEl,
			settings,
			'thickness',
			'Thickness',
			'Line thickness in pixels.',
			0.5,
			6,
			0.5,
		);
		this.addSlider(
			containerEl,
			settings,
			'opacity',
			'Opacity',
			'Line opacity from 0.1 to 1.',
			0.1,
			1,
			0.05,
		);
		this.addSlider(
			containerEl,
			settings,
			'marginTop',
			'Top margin',
			'Space above the divider in em units.',
			0,
			5,
			0.1,
		);
		this.addSlider(
			containerEl,
			settings,
			'marginBottom',
			'Bottom margin',
			'Space below the divider in em units.',
			0,
			5,
			0.1,
		);

		new Setting(containerEl)
			.setName('Line style')
			.setDesc('Choose the border style used for the divider.')
			.addDropdown((dropdown) => {
				for (const [value, label] of Object.entries(LINE_STYLE_LABELS)) {
					dropdown.addOption(value, label);
				}
				dropdown
					.setValue(settings.lineStyle)
					.onChange(async (value) => {
						if (isDividerLineStyle(value)) {
							settings.lineStyle = value;
							await this.plugin.saveSettings();
						}
					});
			});
	}

	private addSlider(
		containerEl: HTMLElement,
		settings: DividerStyleSettings,
		property: 'width' | 'thickness' | 'opacity' | 'marginTop' | 'marginBottom',
		name: string,
		description: string,
		minimum: number,
		maximum: number,
		step: number,
	): void {
		new Setting(containerEl)
			.setName(name)
			.setDesc(description)
			.addSlider((slider) =>
				slider
					.setLimits(minimum, maximum, step)
					.setValue(settings[property])
					.onChange(async (value) => {
						settings[property] = value;
						await this.plugin.saveSettings();
					}),
			);
	}
}
