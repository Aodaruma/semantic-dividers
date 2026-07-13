import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, normalizeSettings } from '../src/settings';

describe('normalizeSettings', () => {
	it('deeply fills missing settings from defaults', () => {
		const settings = normalizeSettings({
			medium: { width: 40 },
			supportSpacedSyntax: false,
		});

		expect(settings.medium.width).toBe(40);
		expect(settings.medium.opacity).toBe(DEFAULT_SETTINGS.medium.opacity);
		expect(settings.major).toEqual(DEFAULT_SETTINGS.major);
		expect(settings.supportSpacedSyntax).toBe(false);
	});

	it('clamps numbers and rejects unsupported values', () => {
		const settings = normalizeSettings({
			minor: {
				width: -10,
				thickness: 100,
				opacity: Number.NaN,
				lineStyle: 'wavy',
			},
		});

		expect(settings.minor.width).toBe(5);
		expect(settings.minor.thickness).toBe(6);
		expect(settings.minor.opacity).toBe(DEFAULT_SETTINGS.minor.opacity);
		expect(settings.minor.lineStyle).toBe(DEFAULT_SETTINGS.minor.lineStyle);
	});
});
