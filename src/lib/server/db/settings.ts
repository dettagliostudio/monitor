export const MIN_CHECK_INTERVAL_SECONDS = 10;
export const MAX_CHECK_INTERVAL_SECONDS = 86400;
export const DEFAULT_CHECK_INTERVAL_SECONDS = 60;

const CHECK_INTERVAL_KEY = 'default_check_interval_seconds';

// Accepts a number or a numeric string from a form; anything else is rejected.
export function parseCheckIntervalSeconds(value: unknown): number | null {
	const parsed = typeof value === 'string' ? Number(value) : value;

	if (typeof parsed !== 'number' || !Number.isInteger(parsed)) {
		return null;
	}

	if (parsed < MIN_CHECK_INTERVAL_SECONDS || parsed > MAX_CHECK_INTERVAL_SECONDS) {
		return null;
	}

	return parsed;
}

export async function getDefaultCheckIntervalSeconds(db: D1Database): Promise<number> {
	const row = await db
		.prepare('SELECT value FROM app_settings WHERE key = ?')
		.bind(CHECK_INTERVAL_KEY)
		.first<{ value: string }>();

	return parseCheckIntervalSeconds(row?.value) ?? DEFAULT_CHECK_INTERVAL_SECONDS;
}

export async function setDefaultCheckIntervalSeconds(
	db: D1Database,
	intervalSeconds: number
): Promise<void> {
	await db
		.prepare(
			`INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
		)
		.bind(CHECK_INTERVAL_KEY, String(intervalSeconds), new Date().toISOString())
		.run();
}

// Topics of the Telegram group, as accepted by the relay's `thread` query param
export const TELEGRAM_TOPICS = [
	{ id: 19324, label: 'Notifications' },
	{ id: 21511, label: 'Steam Deck' }
] as const;

export const DEFAULT_TELEGRAM_THREAD_ID = TELEGRAM_TOPICS[0].id;

const TELEGRAM_THREAD_KEY = 'telegram_thread_id';

export function parseTelegramThreadId(value: unknown): number | null {
	const parsed = typeof value === 'string' ? Number(value) : value;
	const topic = TELEGRAM_TOPICS.find((candidate) => candidate.id === parsed);
	return topic?.id ?? null;
}

export async function getTelegramThreadId(db: D1Database): Promise<number> {
	const row = await db
		.prepare('SELECT value FROM app_settings WHERE key = ?')
		.bind(TELEGRAM_THREAD_KEY)
		.first<{ value: string }>();

	return parseTelegramThreadId(row?.value) ?? DEFAULT_TELEGRAM_THREAD_ID;
}

export async function setTelegramThreadId(db: D1Database, threadId: number): Promise<void> {
	await db
		.prepare(
			`INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
		)
		.bind(TELEGRAM_THREAD_KEY, String(threadId), new Date().toISOString())
		.run();
}

const TELEGRAM_CHAT_KEY = 'telegram_chat_id';

// Telegram chat ids are signed integers (groups and supergroups are negative).
const TELEGRAM_CHAT_ID_PATTERN = /^-?[1-9]\d*$/;

export function isValidTelegramChatId(value: string): boolean {
	return TELEGRAM_CHAT_ID_PATTERN.test(value);
}

// An empty value means "use the relay's default chat".
export function normalizeTelegramChatId(value: unknown): string | null {
	const trimmed = String(value ?? '').trim();
	return trimmed === '' ? null : trimmed;
}

export async function getTelegramChatId(db: D1Database): Promise<string | null> {
	const row = await db
		.prepare('SELECT value FROM app_settings WHERE key = ?')
		.bind(TELEGRAM_CHAT_KEY)
		.first<{ value: string }>();

	const stored = normalizeTelegramChatId(row?.value);
	return stored !== null && isValidTelegramChatId(stored) ? stored : null;
}

export async function setTelegramChatId(db: D1Database, chatId: string | null): Promise<void> {
	await db
		.prepare(
			`INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
		)
		.bind(TELEGRAM_CHAT_KEY, chatId ?? '', new Date().toISOString())
		.run();
}
