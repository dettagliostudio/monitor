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

const DEFAULT_NOTIFICATION_CHANNEL_KEY = 'default_notification_channel_id';

// Channel linked to every new monitor unless the request says otherwise.
export async function getDefaultNotificationChannelId(db: D1Database): Promise<string | null> {
	const row = await db
		.prepare('SELECT value FROM app_settings WHERE key = ?')
		.bind(DEFAULT_NOTIFICATION_CHANNEL_KEY)
		.first<{ value: string }>();

	return row?.value ? row.value : null;
}
