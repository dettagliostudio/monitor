import { afterEach, describe, expect, spyOn, test } from 'bun:test';
import type { NotificationPayload } from '$lib/types/notification';
import { sendWebhookNotification } from './webhook';

const fetchSpy = spyOn(globalThis, 'fetch');

afterEach(() => fetchSpy.mockReset());

describe('sendWebhookNotification', () => {
	test('keeps a JSON body template valid when the error has quotes', async () => {
		fetchSpy.mockResolvedValue(new Response('ok'));
		const errorMessage = 'Step "health_check" failed';

		await sendWebhookNotification(
			{ url: 'https://example.com', method: 'POST', bodyTemplate: '{"text":"{{error}}"}' },
			{
				monitorId: 'm-1',
				monitorName: 'API',
				status: 'down',
				timestamp: '2026-01-01T00:00:00Z',
				errorMessage
			} as NotificationPayload
		);

		const body = fetchSpy.mock.calls[0][1]?.body as string;
		expect(JSON.parse(body).text).toBe(errorMessage);
	});
});
