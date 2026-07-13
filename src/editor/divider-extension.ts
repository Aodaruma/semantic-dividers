import { syntaxTree } from '@codemirror/language';
import type { Extension, Range } from '@codemirror/state';
import {
	Decoration,
	type DecorationSet,
	EditorView,
	ViewPlugin,
	type ViewUpdate,
} from '@codemirror/view';
import { editorLivePreviewField } from 'obsidian';
import { classifyDividerSource } from '../parser/divider-parser';
import type { DividerKind, SemanticDividersSettings } from '../settings';

export function createDividerEditorExtension(
	getSettings: () => SemanticDividersSettings,
): Extension {
	class DividerViewPlugin {
		decorations: DecorationSet;

		constructor(view: EditorView) {
			this.decorations = buildDecorations(view, getSettings());
		}

		update(update: ViewUpdate): void {
			if (
				update.docChanged ||
				update.viewportChanged ||
				update.selectionSet ||
				livePreviewChanged(update)
			) {
				this.decorations = buildDecorations(update.view, getSettings());
			}
		}
	}

	return ViewPlugin.fromClass(DividerViewPlugin, {
		decorations: (plugin) => plugin.decorations,
	});
}

function buildDecorations(
	view: EditorView,
	settings: SemanticDividersSettings,
): DecorationSet {
	if (!isLivePreview(view)) {
		return Decoration.none;
	}

	const ranges: Range<Decoration>[] = [];
	const decoratedLines = new Set<number>();

	for (const visibleRange of view.visibleRanges) {
		syntaxTree(view.state).iterate({
			from: visibleRange.from,
			to: visibleRange.to,
			enter: (node) => {
				if (node.name !== 'HorizontalRule') {
					return;
				}

				const line = view.state.doc.lineAt(node.from);
				if (decoratedLines.has(line.from)) {
					return;
				}

				const nodeSource = view.state.sliceDoc(node.from, node.to);
				const kind =
					classifyDividerSource(
						nodeSource,
						settings.supportSpacedSyntax,
					) ??
					classifyDividerSource(line.text, settings.supportSpacedSyntax);
				if (kind === null) {
					return;
				}

				decoratedLines.add(line.from);
				ranges.push(createLineDecoration(view, line.from, kind, settings));
			},
		});
	}

	return Decoration.set(ranges, true);
}

function createLineDecoration(
	view: EditorView,
	lineFrom: number,
	kind: DividerKind,
	settings: SemanticDividersSettings,
): Range<Decoration> {
	const classes = [
		'semantic-divider-line',
		'semantic-divider',
		`semantic-divider-${kind}`,
	];

	if (settings.showSourceOnActiveLine && selectionTouchesLine(view, lineFrom)) {
		classes.push('semantic-divider-source-visible');
	}

	return Decoration.line({
		attributes: {
			class: classes.join(' '),
			'data-semantic-divider': kind,
		},
	}).range(lineFrom);
}

function selectionTouchesLine(view: EditorView, lineFrom: number): boolean {
	return view.state.selection.ranges.some(
		(range) => view.state.doc.lineAt(range.head).from === lineFrom,
	);
}

function isLivePreview(view: EditorView): boolean {
	return view.state.field(editorLivePreviewField, false) ?? false;
}

function livePreviewChanged(update: ViewUpdate): boolean {
	return isLivePreviewState(update.startState) !== isLivePreviewState(update.state);
}

function isLivePreviewState(state: ViewUpdate['state']): boolean {
	return state.field(editorLivePreviewField, false) ?? false;
}
