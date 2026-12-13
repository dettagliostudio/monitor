import { describe, it, expect, mock } from 'bun:test';
import {
	buildMessage,
	buildRelayUrl,
	sendTelegramNotification,
	TELEGRAM_RELAY_URL
} from './telegram';
import type { NotificationPayload } from '$lib/types/notification';

const target = { threadId: 19324, chatId: null };

const downPayload: NotificationPayload = {
	monitorId: 'm1',
	monitorName: 'Homepage',
	status: 'down',
	previousStatus: 'up',
	url: 'https://example.com',
	responseTimeMs: null,
	errorMessage: 'timeout',
	timestamp: '2026-01-01T10:00:00.000Z',
	incidentDuration: null
};

const recoveryPayload: NotificationPayload = {
	...downPayload,
	status: 'up',
	previousStatus: 'down',
	errorMessage: null,
	incidentDuration: 120
};

function okFetch() {
	return mock(async () => new Response('ok', { status: 200 }));
}

describe('sendTelegramNotification', () => {
	it('should fail without calling the relay when the secret is missing', async () => {
		const fetchMock = okFetch();
		const result = await sendTelegramNotification(undefined, target, downPayload, fetchMock);
		expect(result.error).toBe('TG_SECRET not configured');
	});

	it('should not call the relay when the secret is missing', async () => {
		const fetchMock = okFetch();
		await sendTelegramNotification(undefined, target, downPayload, fetchMock);
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it('should post to the relay URL', async () => {
		const fetchMock = okFetch();
		await sendTelegramNotification(
			's3cret',
			{ threadId: 21511, chatId: null },
			downPayload,
			fetchMock
		);
		expect(fetchMock.mock.calls[0][0]).toBe(buildRelayUrl({ threadId: 21511, chatId: null }));
	});

	it('should send the secret as a bearer token', async () => {
		const fetchMock = okFetch();
		await sendTelegramNotification('s3cret', target, downPayload, fetchMock);
		expect(fetchMock.mock.calls[0][1]?.headers).toMatchObject({
			Authorization: 'Bearer s3cret'
		});
	});

	it('should send the message as plain text', async () => {
		const fetchMock = okFetch();
		await sendTelegramNotification('s3cret', target, downPayload, fetchMock);
		expect(fetchMock.mock.calls[0][1]?.body).toBe(buildMessage(downPayload));
	});

	it('should report success when the relay responds 200', async () => {
		const result = await sendTelegramNotification('s3cret', target, downPayload, okFetch());
		expect(result).toEqual({ success: true });
	});

	it('should report the relay status when it rejects the request', async () => {
		const fetchMock = mock(async () => new Response('unauthorized', { status: 401 }));
		const result = await sendTelegramNotification('wrong', target, downPayload, fetchMock);
		expect(result.error).toBe('Telegram relay failed: 401 unauthorized');
	});

	it('should report network errors without throwing', async () => {
		const fetchMock = mock(async () => {
			throw new Error('network down');
		});
		const result = await sendTelegramNotification('s3cret', target, downPayload, fetchMock);
		expect(result.error).toBe('Telegram relay error: network down');
	});
});

describe('buildRelayUrl', () => {
	it('should append the topic as the thread query param', () => {
		expect(buildRelayUrl({ threadId: 21511, chatId: null })).toBe(
			`${TELEGRAM_RELAY_URL}?thread=21511`
		);
	});

	it('should append the chat as the chat query param when set', () => {
		expect(buildRelayUrl({ threadId: 19324, chatId: '-1001234567890' })).toBe(
			`${TELEGRAM_RELAY_URL}?thread=19324&chat=-1001234567890`
		);
	});
});

describe('buildMessage', () => {
	it('should title a down monitor with its status', () => {
		expect(buildMessage(downPayload).split('\n')[0]).toBe('❌ Monitor DOWN: Homepage');
	});

	it('should title a recovered monitor as recovered', () => {
		expect(buildMessage(recoveryPayload).split('\n')[0]).toBe('✅ Monitor recovered: Homepage');
	});

	it('should include the error for a down monitor', () => {
		expect(buildMessage(downPayload)).toContain('Error: timeout');
	});

	it('should include the downtime for a recovered monitor', () => {
		expect(buildMessage(recoveryPayload)).toContain('Downtime: 120s');
	});

	it('should omit the downtime line when the monitor is still down', () => {
		expect(buildMessage(downPayload)).not.toContain('Downtime');
	});
});
