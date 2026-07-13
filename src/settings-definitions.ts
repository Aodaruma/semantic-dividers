import type {
	SettingDefinitionGroup,
	SettingDefinitionItem,
} from 'obsidian';
import {
	DIVIDER_KINDS,
	type DividerKind,
	type DividerLineStyle,
	type SemanticDividersSettings,
} from './settings';

export const LINE_STYLE_LABELS: Readonly<Record<DividerLineStyle, string>> = {
	solid: 'Solid',
	dashed: 'Dashed',
	dotted: 'Dotted',
	double: 'Double',
};

export const DIVIDER_LABELS: Readonly<Record<DividerKind, string>> = {
	major: 'Major divider (---)',
	medium: 'Medium divider (***)',
	minor: 'Minor divider (___)',
};

interface DefinitionCallbacks {
	getSettings: () => SemanticDividersSettings;
	saveSettings: () => Promise<void>;
	restoreDefaults: () => Promise<void>;
}

export function createSettingDefinitions(
	callbacks: DefinitionCallbacks,
): SettingDefinitionItem[] {
	return [
		{
			type: 'group',
			heading: 'Syntax',
			items: [
				{
					name: 'Support spaced syntax',
					desc: 'Also recognize forms such as - - -, * * *, and _ _ _.',
					render: (setting) => {
						setting.addToggle((toggle) =>
							toggle
								.setValue(callbacks.getSettings().supportSpacedSyntax)
								.onChange(async (value) => {
									callbacks.getSettings().supportSpacedSyntax = value;
									await callbacks.saveSettings();
								}),
						);
					},
				},
				{
					name: 'Show Markdown on the active divider line',
					desc: 'Reveal the Markdown marker while editing a divider.',
					render: (setting) => {
						setting.addToggle((toggle) =>
							toggle
								.setValue(callbacks.getSettings().showSourceOnActiveLine)
								.onChange(async (value) => {
									callbacks.getSettings().showSourceOnActiveLine = value;
									await callbacks.saveSettings();
								}),
						);
					},
				},
			],
		},
		...DIVIDER_KINDS.map((kind) => createDividerGroup(kind, callbacks)),
		{
			type: 'group',
			heading: 'Reset',
			items: [
				{
					name: 'Restore default styles',
					desc: 'Reset all syntax and divider appearance settings.',
					render: (setting) => {
						setting.addButton((button) =>
							button
								.setButtonText('Restore defaults')
								.onClick(callbacks.restoreDefaults),
						);
					},
				},
			],
		},
	];
}

function createDividerGroup(
	kind: DividerKind,
	callbacks: DefinitionCallbacks,
): SettingDefinitionGroup {
	return {
		type: 'group',
		heading: DIVIDER_LABELS[kind],
		items: [
			{
				name: 'Enable custom style',
				desc: 'Use the configured appearance for this divider level.',
				render: (setting) => {
					setting.addToggle((toggle) =>
						toggle
							.setValue(callbacks.getSettings()[kind].enabled)
							.onChange(async (value) => {
								callbacks.getSettings()[kind].enabled = value;
								await callbacks.saveSettings();
							}),
					);
				},
			},
			createSliderDefinition(
				kind,
				callbacks,
				'width',
				'Width',
				'Width as a percentage of the content area.',
				5,
				100,
				1,
			),
			createSliderDefinition(
				kind,
				callbacks,
				'thickness',
				'Thickness',
				'Line thickness in pixels.',
				0.5,
				6,
				0.5,
			),
			createSliderDefinition(
				kind,
				callbacks,
				'opacity',
				'Opacity',
				'Line opacity from 0.1 to 1.',
				0.1,
				1,
				0.05,
			),
			createSliderDefinition(
				kind,
				callbacks,
				'marginTop',
				'Top margin',
				'Space above the divider in em units.',
				0,
				5,
				0.1,
			),
			createSliderDefinition(
				kind,
				callbacks,
				'marginBottom',
				'Bottom margin',
				'Space below the divider in em units.',
				0,
				5,
				0.1,
			),
			{
				name: 'Line style',
				desc: 'Choose the border style used for the divider.',
				render: (setting) => {
					setting.addDropdown((dropdown) => {
						for (const [value, label] of Object.entries(
							LINE_STYLE_LABELS,
						)) {
							dropdown.addOption(value, label);
						}
						dropdown
							.setValue(callbacks.getSettings()[kind].lineStyle)
							.onChange(async (value) => {
								if (isDividerLineStyle(value)) {
									callbacks.getSettings()[kind].lineStyle = value;
									await callbacks.saveSettings();
								}
							});
					});
				},
			},
		],
	};
}

function createSliderDefinition(
	kind: DividerKind,
	callbacks: DefinitionCallbacks,
	property: 'width' | 'thickness' | 'opacity' | 'marginTop' | 'marginBottom',
	name: string,
	description: string,
	minimum: number,
	maximum: number,
	step: number,
): NonNullable<SettingDefinitionGroup['items']>[number] {
	return {
		name,
		desc: description,
		render: (setting) => {
			setting.addSlider((slider) =>
				slider
					.setLimits(minimum, maximum, step)
					.setValue(callbacks.getSettings()[kind][property])
					.onChange(async (value) => {
						callbacks.getSettings()[kind][property] = value;
						await callbacks.saveSettings();
					}),
			);
		},
	};
}

export function isDividerLineStyle(value: string): value is DividerLineStyle {
	return Object.prototype.hasOwnProperty.call(LINE_STYLE_LABELS, value);
}
