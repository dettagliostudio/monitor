import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import {
	getTelegramChatId,
	getTelegramThreadId,
	isValidTelegramChatId,
	normalizeTelegramChatId,
	parseTelegramThreadId,
	setTelegramChatId,
	setTelegramThreadId,
	TELEGRAM_TOPICS
} from '$lib/server/db/settings';

export const GET: RequestHandler = async ({ platform, locals }) => {
	if (!locals.user) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	if (!platform?.env?.DB) {
		return json({ error: 'Database not available' }, { status: 500 });
	}

	const threadId = await getTelegramThreadId(platform.env.DB);
	const chatId = await getTelegramChatId(platform.env.DB);
	return json({ thread_id: threadId, chat_id: chatId, topics: TELEGRAM_TOPICS });
};

export const PUT: RequestHandler = async ({ request, platform, locals }) => {
	if (!locals.user) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	if (!platform?.env?.DB) {
		return json({ error: 'Database not available' }, { status: 500 });
	}

	let body: { thread_id?: unknown; chat_id?: unknown };
	try {
		body = await request.json();
	} catch {
		return json({ error: 'Invalid JSON body' }, { status: 400 });
	}

	const threadId = parseTelegramThreadId(body.thread_id);
	if (threadId === null) {
		return json({ error: 'Unknown Telegram topic' }, { status: 400 });
	}

	const chatId = normalizeTelegramChatId(body.chat_id);
	if (chatId !== null && !isValidTelegramChatId(chatId)) {
		return json({ error: 'Chat ID must be a number, e.g. -1001234567890' }, { status: 400 });
	}

	try {
		await setTelegramThreadId(platform.env.DB, threadId);
		await setTelegramChatId(platform.env.DB, chatId);
		return json({ thread_id: threadId, chat_id: chatId });
	} catch (err) {
		console.error('Failed to save Telegram topic:', err);
		return json({ error: 'Failed to save Telegram topic' }, { status: 500 });
	}
};
