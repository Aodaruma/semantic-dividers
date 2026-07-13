export const DIVIDER_KINDS = ['major', 'medium', 'minor'] as const;

export type DividerKind = (typeof DIVIDER_KINDS)[number];
export type DividerLineStyle = 'solid' | 'dashed' | 'dotted' | 'double';

export interface DividerStyleSettings {
	enabled: boolean;
	width: number;
	thickness: number;
	opacity: number;
	marginTop: number;
	marginBottom: number;
	lineStyle: DividerLineStyle;
}

export interface SemanticDividersSettings {
	major: DividerStyleSettings;
	medium: DividerStyleSettings;
	minor: DividerStyleSettings;
	supportSpacedSyntax: boolean;
	showSourceOnActiveLine: boolean;
}

export const DIVIDER_MARKERS: Readonly<Record<DividerKind, string>> = {
	major: '---',
	medium: '***',
	minor: '___',
};

export const DEFAULT_SETTINGS: Readonly<SemanticDividersSettings> = {
	major: {
		enabled: true,
		width: 100,
		thickness: 1,
		opacity: 1,
		marginTop: 2.5,
		marginBottom: 2.5,
		lineStyle: 'solid',
	},
	medium: {
		enabled: true,
		width: 52,
		thickness: 1,
		opacity: 0.72,
		marginTop: 1.8,
		marginBottom: 1.8,
		lineStyle: 'solid',
	},
	minor: {
		enabled: true,
		width: 14,
		thickness: 1,
		opacity: 0.5,
		marginTop: 1.3,
		marginBottom: 1.3,
		lineStyle: 'solid',
	},
	supportSpacedSyntax: true,
	showSourceOnActiveLine: true,
};

const LINE_STYLES: readonly DividerLineStyle[] = [
	'solid',
	'dashed',
	'dotted',
	'double',
];

export function normalizeSettings(value: unknown): SemanticDividersSettings {
	const saved = isRecord(value) ? value : {};

	return {
		major: normalizeDividerStyle(saved.major, DEFAULT_SETTINGS.major),
		medium: normalizeDividerStyle(saved.medium, DEFAULT_SETTINGS.medium),
		minor: normalizeDividerStyle(saved.minor, DEFAULT_SETTINGS.minor),
		supportSpacedSyntax: readBoolean(
			saved.supportSpacedSyntax,
			DEFAULT_SETTINGS.supportSpacedSyntax,
		),
		showSourceOnActiveLine: readBoolean(
			saved.showSourceOnActiveLine,
			DEFAULT_SETTINGS.showSourceOnActiveLine,
		),
	};
}

function normalizeDividerStyle(
	value: unknown,
	fallback: Readonly<DividerStyleSettings>,
): DividerStyleSettings {
	const saved = isRecord(value) ? value : {};

	return {
		enabled: readBoolean(saved.enabled, fallback.enabled),
		width: readNumber(saved.width, fallback.width, 5, 100),
		thickness: readNumber(saved.thickness, fallback.thickness, 0.5, 6),
		opacity: readNumber(saved.opacity, fallback.opacity, 0.1, 1),
		marginTop: readNumber(saved.marginTop, fallback.marginTop, 0, 5),
		marginBottom: readNumber(
			saved.marginBottom,
			fallback.marginBottom,
			0,
			5,
		),
		lineStyle: isLineStyle(saved.lineStyle)
			? saved.lineStyle
			: fallback.lineStyle,
	};
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readBoolean(value: unknown, fallback: boolean): boolean {
	return typeof value === 'boolean' ? value : fallback;
}

function readNumber(
	value: unknown,
	fallback: number,
	minimum: number,
	maximum: number,
): number {
	if (typeof value !== 'number' || !Number.isFinite(value)) {
		return fallback;
	}
	return Math.min(maximum, Math.max(minimum, value));
}

function isLineStyle(value: unknown): value is DividerLineStyle {
	return LINE_STYLES.some((lineStyle) => lineStyle === value);
}
