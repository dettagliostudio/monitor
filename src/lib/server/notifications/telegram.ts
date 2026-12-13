import type { NotificationPayload } from '$lib/types/notification';

// Relay worker that forwards plain text to the fixed Telegram group chat
export const TELEGRAM_RELAY_URL = 'https://tgnot.sammosna.workers.dev/';

const STATUS_EMOJI: Record<string, string> = {
	up: '✅',
	down: '❌',
	degraded: '⚠️'
};

type SendResult = { success: boolean; error?: string };

export interface TelegramTarget {
	threadId: number;
	// null sends to the relay's default chat
	chatId: string | null;
}

export function buildRelayUrl(target: TelegramTarget): string {
	const params = new URLSearchParams({ thread: String(target.threadId) });
	if (target.chatId !== null) {
		params.set('chat', target.chatId);
	}
	return `${TELEGRAM_RELAY_URL}?${params.toString()}`;
}

export async function sendTelegramNotification(
	secret: string | undefined,
	target: TelegramTarget,
	payload: NotificationPayload,
	fetchImpl: typeof fetch = fetch
): Promise<SendResult> {
	if (!secret) {
		return { success: false, error: 'TG_SECRET not configured' };
	}

	try {
		const response = await fetchImpl(buildRelayUrl(target), {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${secret}`,
				'Content-Type': 'text/plain; charset=utf-8'
			},
			body: buildMessage(payload)
		});

		if (!response.ok) {
			const text = await response.text();
			return { success: false, error: `Telegram relay failed: ${response.status} ${text}` };
		}

		return { success: true };
	} catch (error) {
		return { success: false, error: `Telegram relay error: ${(error as Error).message}` };
	}
}

export function buildMessage(payload: NotificationPayload): string {
	const emoji = STATUS_EMOJI[payload.status] ?? '❔';
	const isRecovery =
		payload.previousStatus && payload.previousStatus !== 'up' && payload.status === 'up';
	const title = isRecovery
		? `${emoji} Monitor recovered: ${payload.monitorName}`
		: `${emoji} Monitor ${payload.status.toUpperCase()}: ${payload.monitorName}`;

	const lines = [title];
	if (payload.url) {
		lines.push(`URL: ${payload.url}`);
	}
	if (payload.errorMessage) {
		lines.push(`Error: ${payload.errorMessage}`);
	}
	if (payload.incidentDuration !== null && isRecovery) {
		lines.push(`Downtime: ${payload.incidentDuration}s`);
	}
	lines.push(`Time: ${new Date(payload.timestamp).toISOString()}`);

	return lines.join('\n');
}
