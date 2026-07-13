import { describe, expect, it } from 'vitest';
import { planDividerInsertion } from '../src/commands/insert-divider';

function applyPlan(
	documentText: string,
	selectionStart: number,
	selectionEnd: number,
	marker = '***',
): { text: string; cursorOffset: number } {
	const plan = planDividerInsertion(
		documentText,
		selectionStart,
		selectionEnd,
		marker,
	);
	const from = Math.min(selectionStart, selectionEnd);
	const to = Math.max(selectionStart, selectionEnd);

	return {
		text:
			documentText.slice(0, from) +
			plan.insertText +
			documentText.slice(to),
		cursorOffset: plan.cursorOffset,
	};
}

describe('planDividerInsertion', () => {
	it('separates an inline insertion from both paragraphs', () => {
		const result = applyPlan('AB', 1, 1);

		expect(result.text).toBe('A\n\n***\n\nB');
		expect(result.cursorOffset).toBe(result.text.indexOf('B'));
	});

	it('reuses existing blank lines', () => {
		const documentText = 'A\n\nB';
		const result = applyPlan(documentText, documentText.indexOf('B'), documentText.indexOf('B'));

		expect(result.text).toBe('A\n\n***\n\nB');
		expect(result.cursorOffset).toBe(result.text.indexOf('B'));
	});

	it('fills in one missing newline on each side', () => {
		const result = applyPlan('A\n\nB', 2, 2);

		expect(result.text).toBe('A\n\n***\n\nB');
		expect(result.cursorOffset).toBe(result.text.indexOf('B'));
	});

	it('replaces a selection and accepts reversed offsets', () => {
		const result = applyPlan('A replace me B', 13, 1, '___');

		expect(result.text).toBe('A\n\n___\n\nB');
		expect(result.cursorOffset).toBe(result.text.indexOf('B'));
	});

	it('does not add blank lines at document boundaries', () => {
		expect(applyPlan('', 0, 0, '---')).toEqual({
			text: '---',
			cursorOffset: 3,
		});
		expect(applyPlan('A\n\n', 3, 3, '___')).toEqual({
			text: 'A\n\n___',
			cursorOffset: 6,
		});
	});
});
