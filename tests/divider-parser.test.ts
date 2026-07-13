import { describe, expect, it } from 'vitest';
import {
	classifyDividerSource,
	scanDividerCandidates,
} from '../src/parser/divider-parser';

describe('classifyDividerSource', () => {
	it.each([
		['---', 'major'],
		['-----', 'major'],
		['***', 'medium'],
		['*****', 'medium'],
		['___', 'minor'],
		['_____', 'minor'],
		['- - -', 'major'],
		['* * *', 'medium'],
		['_ _ _', 'minor'],
		['> ***', 'medium'],
		['> > ___', 'minor'],
	])('classifies %s as %s', (source, expected) => {
		expect(classifyDividerSource(source)).toBe(expected);
	});

	it.each([
		'--',
		'**',
		'__',
		'text ---',
		'--- text',
		'`---`',
		'-*-',
		'    ---',
		'\t***',
	])('rejects %s', (source) => {
		expect(classifyDividerSource(source)).toBeNull();
	});

	it('can disable spaced syntax', () => {
		expect(classifyDividerSource('* * *', false)).toBeNull();
		expect(classifyDividerSource('***', false)).toBe('medium');
	});
});

describe('scanDividerCandidates', () => {
	it('finds multiple dividers in source order', () => {
		const source = ['---', '', 'Text', '', '***', '', 'Text', '', '___'].join(
			'\n',
		);

		expect(scanDividerCandidates(source, { documentLineStart: 10 })).toEqual([
			{ kind: 'major', lineNumber: 10, source: '---' },
			{ kind: 'medium', lineNumber: 14, source: '***' },
			{ kind: 'minor', lineNumber: 18, source: '___' },
		]);
	});

	it('skips frontmatter at the beginning of a document', () => {
		const source = [
			'---',
			'title: Test',
			'---',
			'',
			'***',
			'',
			'___',
		].join('\n');

		expect(scanDividerCandidates(source)).toEqual([
			{ kind: 'medium', lineNumber: 4, source: '***' },
			{ kind: 'minor', lineNumber: 6, source: '___' },
		]);
	});

	it('treats an unpaired opening dash line as a divider', () => {
		expect(scanDividerCandidates('---\n\nText')).toEqual([
			{ kind: 'major', lineNumber: 0, source: '---' },
		]);
	});

	it('does not treat a Setext underline as a divider', () => {
		const source = ['Heading', '---', '', '---'].join('\n');

		expect(scanDividerCandidates(source)).toEqual([
			{ kind: 'major', lineNumber: 3, source: '---' },
		]);
	});

	it('skips fenced code, math, comments, and HTML blocks', () => {
		const source = [
			'```text',
			'***',
			'```',
			'',
			'$$',
			'___',
			'$$',
			'',
			'<!--',
			'---',
			'-->',
			'',
			'<div>',
			'***',
			'</div>',
			'',
			'___',
		].join('\n');

		expect(scanDividerCandidates(source)).toEqual([
			{ kind: 'minor', lineNumber: 16, source: '___' },
		]);
	});

	it('supports dividers and Setext headings inside blockquotes', () => {
		const source = ['> Heading', '> ---', '>', '> ***'].join('\n');

		expect(scanDividerCandidates(source)).toEqual([
			{ kind: 'medium', lineNumber: 3, source: '> ***' },
		]);
	});
});
