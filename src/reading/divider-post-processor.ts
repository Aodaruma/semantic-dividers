import type { MarkdownPostProcessor } from 'obsidian';
import { scanDividerCandidates } from '../parser/divider-parser';
import type { DividerKind, SemanticDividersSettings } from '../settings';

const DIVIDER_CLASSES: readonly string[] = [
	'semantic-divider-major',
	'semantic-divider-medium',
	'semantic-divider-minor',
];

export function createDividerPostProcessor(
	getSettings: () => SemanticDividersSettings,
): MarkdownPostProcessor {
	return (element, context): void => {
		const horizontalRules = getMarkdownHorizontalRules(element);
		if (horizontalRules.length === 0) {
			return;
		}

		const section = context.getSectionInfo(element);
		if (section === null) {
			return;
		}

		const candidates = scanDividerCandidates(section.text, {
			documentLineStart: section.lineStart,
			supportSpacedSyntax: getSettings().supportSpacedSyntax,
		});

		if (candidates.length !== horizontalRules.length) {
			return;
		}

		for (const [index, horizontalRule] of horizontalRules.entries()) {
			const candidate = candidates[index];
			if (candidate !== undefined) {
				decorateHorizontalRule(horizontalRule, candidate.kind);
			}
		}
	};
}

function getMarkdownHorizontalRules(element: HTMLElement): HTMLHRElement[] {
	const nestedRules = Array.from(element.querySelectorAll<HTMLHRElement>('hr'));
	const rules = element.instanceOf(HTMLHRElement)
		? [element, ...nestedRules]
		: nestedRules;

	return rules.filter(
		(horizontalRule) =>
			!horizontalRule.classList.contains('footnotes-sep') &&
			horizontalRule.closest('.footnotes') === null,
	);
}

function decorateHorizontalRule(
	horizontalRule: HTMLHRElement,
	kind: DividerKind,
): void {
	horizontalRule.classList.remove(...DIVIDER_CLASSES);
	horizontalRule.classList.add('semantic-divider', `semantic-divider-${kind}`);
	horizontalRule.dataset.semanticDivider = kind;
}
