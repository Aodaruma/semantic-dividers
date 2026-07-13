import {
	DIVIDER_KINDS,
	type DividerKind,
	type SemanticDividersSettings,
} from './settings';

const BODY_CLASS = 'semantic-dividers-enabled';

export function applyStyleSettings(
	document: Document,
	settings: SemanticDividersSettings,
): void {
	const { body } = document;
	body.classList.add(BODY_CLASS);

	for (const kind of DIVIDER_KINDS) {
		const style = settings[kind];
		body.classList.toggle(disabledClass(kind), !style.enabled);
		body.style.setProperty(variable(kind, 'width'), `${style.width}%`);
		body.style.setProperty(
			variable(kind, 'thickness'),
			`${style.thickness}px`,
		);
		body.style.setProperty(variable(kind, 'opacity'), String(style.opacity));
		body.style.setProperty(
			variable(kind, 'margin-top'),
			`${style.marginTop}em`,
		);
		body.style.setProperty(
			variable(kind, 'margin-bottom'),
			`${style.marginBottom}em`,
		);
		body.style.setProperty(variable(kind, 'line-style'), style.lineStyle);
	}
}

export function clearStyleSettings(document: Document): void {
	const { body } = document;
	body.classList.remove(BODY_CLASS);

	for (const kind of DIVIDER_KINDS) {
		body.classList.remove(disabledClass(kind));
		for (const property of [
			'width',
			'thickness',
			'opacity',
			'margin-top',
			'margin-bottom',
			'line-style',
		] as const) {
			body.style.removeProperty(variable(kind, property));
		}
	}
}

function disabledClass(kind: DividerKind): string {
	return `semantic-dividers-${kind}-disabled`;
}

function variable(kind: DividerKind, property: string): string {
	return `--semantic-divider-${kind}-${property}`;
}
