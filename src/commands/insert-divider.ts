import type { Editor, Plugin } from 'obsidian';
import {
	DIVIDER_KINDS,
	DIVIDER_MARKERS,
	type DividerKind,
} from '../settings';

export interface DividerInsertionPlan {
	insertText: string;
	cursorOffset: number;
}

export function registerInsertDividerCommands(plugin: Plugin): void {
	for (const kind of DIVIDER_KINDS) {
		plugin.addCommand({
			id: `insert-${kind}-divider`,
			name: `Insert ${kind} divider`,
			editorCallback: (editor) => insertDivider(editor, kind),
		});
	}
}

export function planDividerInsertion(
	documentText: string,
	selectionStart: number,
	selectionEnd: number,
	marker: string,
): DividerInsertionPlan {
	const from = clampOffset(
		Math.min(selectionStart, selectionEnd),
		documentText.length,
	);
	const to = clampOffset(
		Math.max(selectionStart, selectionEnd),
		documentText.length,
	);
	const before = documentText.slice(0, from);
	const after = documentText.slice(to);
	const leading = requiredLeadingNewlines(before);
	const trailing = requiredTrailingNewlines(after);
	const insertText = `${leading}${marker}${trailing.insert}`;

	return {
		insertText,
		cursorOffset: from + insertText.length + trailing.reused,
	};
}

function insertDivider(editor: Editor, kind: DividerKind): void {
	const from = editor.posToOffset(editor.getCursor('from'));
	const to = editor.posToOffset(editor.getCursor('to'));
	const plan = planDividerInsertion(
		editor.getValue(),
		from,
		to,
		DIVIDER_MARKERS[kind],
	);

	editor.replaceRange(
		plan.insertText,
		editor.offsetToPos(Math.min(from, to)),
		editor.offsetToPos(Math.max(from, to)),
	);
	editor.setCursor(editor.offsetToPos(plan.cursorOffset));
}

function requiredLeadingNewlines(before: string): string {
	if (before.length === 0 || before.endsWith('\n\n')) {
		return '';
	}
	return before.endsWith('\n') ? '\n' : '\n\n';
}

function requiredTrailingNewlines(after: string): {
	insert: string;
	reused: number;
} {
	if (after.length === 0) {
		return { insert: '', reused: 0 };
	}
	if (after.startsWith('\n\n')) {
		return { insert: '', reused: 2 };
	}
	if (after.startsWith('\n')) {
		return { insert: '\n', reused: 1 };
	}
	return { insert: '\n\n', reused: 0 };
}

function clampOffset(offset: number, documentLength: number): number {
	return Math.max(0, Math.min(offset, documentLength));
}
