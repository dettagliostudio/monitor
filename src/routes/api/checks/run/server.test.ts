import { describe, it, expect, mock } from 'bun:test';

const runAllActiveChecks = mock(async () => ({ message: 'Checks completed', checked: 1 }));

mock.module('$lib/server/checks/run-all', () => ({ runAllActiveChecks }));

const { POST } = await import('./+server');

type Event = Parameters<typeof POST>[0];

function buildEvent(overrides: Partial<Event>): Event {
	return { platform: undefined, locals: { user: null }, ...overrides } as unknown as Event;
}

describe('POST /api/checks/run', () => {
	it('should return 401 when there is no session', async () => {
		const response = await POST(buildEvent({ platform: { env: { DB: {} } } as never }));
		expect(response.status).toBe(401);
	});

	it('should return 500 when the database binding is missing', async () => {
		const response = await POST(
			buildEvent({ platform: { env: {} } as never, locals: { user: { id: 'u1' } } as never })
		);
		expect(response.status).toBe(500);
	});

	it('should run checks for an authenticated user', async () => {
		const db = {};
		const response = await POST(
			buildEvent({
				platform: { env: { DB: db, TG_SECRET: 'tg-secret' } } as never,
				locals: { user: { id: 'u1' } } as never
			})
		);
		expect(response.status).toBe(200);
		expect(runAllActiveChecks).toHaveBeenCalledWith(db, 'tg-secret');
	});
});
