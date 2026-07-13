import type { DividerKind } from '../settings';

export interface DividerCandidate {
	kind: DividerKind;
	lineNumber: number;
	source: string;
}

export interface DividerScanOptions {
	documentLineStart?: number;
	supportSpacedSyntax?: boolean;
}

interface BlockquoteLine {
	content: string;
	depth: number;
}

interface FenceState {
	character: '`' | '~';
	length: number;
}

const KIND_BY_MARKER: Readonly<Record<string, DividerKind>> = {
	'-': 'major',
	'*': 'medium',
	_: 'minor',
};

const HTML_BLOCK_TAGS =
	/address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|frame|frameset|h1|h2|h3|h4|h5|h6|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|nav|noframes|ol|optgroup|option|p|param|search|section|summary|table|tbody|td|tfoot|th|thead|title|tr|track|ul/;
const HTML_BLOCK_START = new RegExp(
	`^ {0,3}</?(?:${HTML_BLOCK_TAGS.source})(?:\\s|/?>|$)`,
	'i',
);
const RAW_HTML_START = /^ {0,3}<(pre|script|style|textarea)(?:\s|>|$)/i;

export function classifyDividerSource(
	source: string,
	supportSpacedSyntax = true,
): DividerKind | null {
	const { content } = unwrapBlockquoteLine(source);

	if (/^(?: {4,}|\t)/.test(content)) {
		return null;
	}

	const candidate = content.trim();
	if (candidate.length < 3) {
		return null;
	}
	if (!supportSpacedSyntax && /\s/.test(candidate)) {
		return null;
	}

	const compact = candidate.replace(/[ \t]/g, '');
	if (compact.length < 3) {
		return null;
	}

	const marker = compact[0];
	if (marker === undefined || !(marker in KIND_BY_MARKER)) {
		return null;
	}
	if ([...compact].some((character) => character !== marker)) {
		return null;
	}
	if ([...candidate].some((character) => character !== marker && !/[ \t]/.test(character))) {
		return null;
	}

	return KIND_BY_MARKER[marker] ?? null;
}

export function scanDividerCandidates(
	source: string,
	options: DividerScanOptions = {},
): DividerCandidate[] {
	const lines = source.split(/\r?\n/);
	const documentLineStart = options.documentLineStart ?? 0;
	const supportSpacedSyntax = options.supportSpacedSyntax ?? true;
	const candidates: DividerCandidate[] = [];
	let fence: FenceState | null = null;
	const frontmatterEnd = findFrontmatterEnd(lines, documentLineStart);
	let inHtmlComment = false;
	let inHtmlBlockUntilBlank = false;
	let rawHtmlClosingTag: string | null = null;
	let inMathBlock = false;
	let previousLineCanBeSetext = false;
	let previousQuoteDepth = 0;

	for (let index = 0; index < lines.length; index += 1) {
		const sourceLine = lines[index] ?? '';
		const { content, depth } = unwrapBlockquoteLine(sourceLine);
		const trimmed = content.trim();

		if (frontmatterEnd !== null && index <= frontmatterEnd) {
			previousLineCanBeSetext = false;
			continue;
		}

		if (fence !== null) {
			if (isClosingFence(content, fence)) {
				fence = null;
			}
			previousLineCanBeSetext = false;
			continue;
		}

		if (inHtmlComment) {
			if (content.includes('-->')) {
				inHtmlComment = false;
			}
			previousLineCanBeSetext = false;
			continue;
		}

		if (rawHtmlClosingTag !== null) {
			if (
				new RegExp(`</${escapeRegExp(rawHtmlClosingTag)}\\s*>`, 'i').test(
					content,
				)
			) {
				rawHtmlClosingTag = null;
			}
			previousLineCanBeSetext = false;
			continue;
		}

		if (inMathBlock) {
			if (trimmed.endsWith('$$')) {
				inMathBlock = false;
			}
			previousLineCanBeSetext = false;
			continue;
		}

		if (trimmed.length === 0) {
			inHtmlBlockUntilBlank = false;
			previousLineCanBeSetext = false;
			continue;
		}

		if (inHtmlBlockUntilBlank) {
			previousLineCanBeSetext = false;
			continue;
		}

		if (content.includes('<!--')) {
			inHtmlComment = !content.includes('-->');
			previousLineCanBeSetext = false;
			continue;
		}

		const rawHtmlMatch = content.match(RAW_HTML_START);
		if (rawHtmlMatch !== null) {
			const tag = rawHtmlMatch[1]?.toLowerCase();
			if (tag !== undefined && !new RegExp(`</${tag}\\s*>`, 'i').test(content)) {
				rawHtmlClosingTag = tag;
			}
			previousLineCanBeSetext = false;
			continue;
		}

		if (HTML_BLOCK_START.test(content)) {
			inHtmlBlockUntilBlank = true;
			previousLineCanBeSetext = false;
			continue;
		}

		const openingFence = readOpeningFence(content);
		if (openingFence !== null) {
			fence = openingFence;
			previousLineCanBeSetext = false;
			continue;
		}

		if (trimmed.startsWith('$$')) {
			inMathBlock = !hasClosingMathDelimiter(trimmed);
			previousLineCanBeSetext = false;
			continue;
		}

		const kind = classifyDividerSource(content, supportSpacedSyntax);
		const isSetextUnderline =
			kind === 'major' &&
			previousLineCanBeSetext &&
			previousQuoteDepth === depth;

		if (kind !== null && !isSetextUnderline) {
			candidates.push({
				kind,
				lineNumber: documentLineStart + index,
				source: sourceLine,
			});
			previousLineCanBeSetext = false;
			continue;
		}
		if (isSetextUnderline) {
			previousLineCanBeSetext = false;
			continue;
		}

		previousLineCanBeSetext = isPotentialParagraphLine(content);
		previousQuoteDepth = depth;
	}

	return candidates;
}

function unwrapBlockquoteLine(source: string): BlockquoteLine {
	let content = source;
	let depth = 0;

	while (true) {
		const match = content.match(/^ {0,3}>[ \t]?/);
		if (match === null) {
			return { content, depth };
		}
		content = content.slice(match[0].length);
		depth += 1;
	}
}

function isFrontmatterDelimiter(source: string): boolean {
	return unwrapBlockquoteLine(source).depth === 0 && source.trim() === '---';
}

function isFrontmatterClosingDelimiter(source: string): boolean {
	const trimmed = source.trim();
	return trimmed === '---' || trimmed === '...';
}

function findFrontmatterEnd(
	lines: readonly string[],
	documentLineStart: number,
): number | null {
	if (
		documentLineStart !== 0 ||
		!isFrontmatterDelimiter(lines[0] ?? '')
	) {
		return null;
	}

	for (let index = 1; index < lines.length; index += 1) {
		if (isFrontmatterClosingDelimiter(lines[index] ?? '')) {
			return index;
		}
	}
	return null;
}

function readOpeningFence(source: string): FenceState | null {
	const match = source.match(/^ {0,3}(`{3,}|~{3,})/);
	const marker = match?.[1];
	if (marker === undefined) {
		return null;
	}

	return {
		character: marker[0] as '`' | '~',
		length: marker.length,
	};
}

function isClosingFence(source: string, fence: FenceState): boolean {
	const escaped = escapeRegExp(fence.character);
	return new RegExp(`^ {0,3}${escaped}{${fence.length},}[ \\t]*$`).test(source);
}

function hasClosingMathDelimiter(source: string): boolean {
	return source.length > 2 && source.slice(2).includes('$$');
}

function isPotentialParagraphLine(source: string): boolean {
	const trimmed = source.trim();
	if (trimmed.length === 0) {
		return false;
	}

	return !/^(?:#{1,6}(?:\s|$)|[-+*]\s|\d+[.)]\s|`{3,}|~{3,}|<|\$\$)/.test(
		trimmed,
	);
}

function escapeRegExp(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
