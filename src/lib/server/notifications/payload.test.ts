import { describe, expect, test } from 'bun:test';
import type { Monitor } from '$lib/types/monitor';
import { buildPayload } from './payload';

const monitor = {
	id: 'm-1',
	name: 'API',
	script: JSON.stringify({
		steps: [{ name: 'health', request: { method: 'GET', url: 'https://example.com' } }]
	})
} as Monitor;

const check = { responseTimeMs: 30000, errorMessage: 'The operation was aborted' };

describe('buildPayload', () => {
	test('takes the url from the first step request', () => {
		expect(buildPayload(monitor, 'up', 'down', null, check).url).toBe('https://example.com');
	});

	test('carries the check error message', () => {
		expect(buildPayload(monitor, 'up', 'down', null, check).errorMessage).toBe(check.errorMessage);
	});
});
