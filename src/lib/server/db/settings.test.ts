import { describe, it, expect } from 'bun:test';
import { parseCheckIntervalSeconds } from './settings';

describe('parseCheckIntervalSeconds', () => {
	it('should accept a whole number', () => {
		expect(parseCheckIntervalSeconds(60)).toBe(60);
	});

	it('should accept a numeric string from a form', () => {
		expect(parseCheckIntervalSeconds('120')).toBe(120);
	});

	it('should reject values below the minimum', () => {
		expect(parseCheckIntervalSeconds(9)).toBeNull();
	});

	it('should reject values above the maximum', () => {
		expect(parseCheckIntervalSeconds(86401)).toBeNull();
	});

	it('should reject fractional values', () => {
		expect(parseCheckIntervalSeconds(30.5)).toBeNull();
	});

	it('should reject non-numeric strings', () => {
		expect(parseCheckIntervalSeconds('abc')).toBeNull();
	});

	it('should reject empty input', () => {
		expect(parseCheckIntervalSeconds('')).toBeNull();
	});
});
