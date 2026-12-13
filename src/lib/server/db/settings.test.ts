import { describe, it, expect } from 'bun:test';
import {
	parseCheckIntervalSeconds,
	parseTelegramThreadId,
	isValidTelegramChatId,
	normalizeTelegramChatId
} from './settings';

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

describe('parseTelegramThreadId', () => {
	it('should accept a known topic id', () => {
		expect(parseTelegramThreadId(21511)).toBe(21511);
	});

	it('should accept a known topic id sent as a string', () => {
		expect(parseTelegramThreadId('19324')).toBe(19324);
	});

	it('should reject an unknown topic id', () => {
		expect(parseTelegramThreadId(12345)).toBeNull();
	});

	it('should reject non-numeric input', () => {
		expect(parseTelegramThreadId('abc')).toBeNull();
	});
});

describe('isValidTelegramChatId', () => {
	it('should accept a negative group chat id', () => {
		expect(isValidTelegramChatId('-1001234567890')).toBe(true);
	});

	it('should accept a positive user chat id', () => {
		expect(isValidTelegramChatId('123456')).toBe(true);
	});

	it('should reject a chat id with letters', () => {
		expect(isValidTelegramChatId('-100abc')).toBe(false);
	});

	it('should reject a chat id with leading zeros', () => {
		expect(isValidTelegramChatId('0123')).toBe(false);
	});
});

describe('normalizeTelegramChatId', () => {
	it('should return null for empty input to mean the default chat', () => {
		expect(normalizeTelegramChatId('   ')).toBeNull();
	});

	it('should trim surrounding whitespace', () => {
		expect(normalizeTelegramChatId(' -1001234567890 ')).toBe('-1001234567890');
	});
});
