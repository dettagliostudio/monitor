import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import {
	getDefaultCheckIntervalSeconds,
	parseCheckIntervalSeconds,
	setDefaultCheckIntervalSeconds,
	MIN_CHECK_INTERVAL_SECONDS,
	MAX_CHECK_INTERVAL_SECONDS
} from '$lib/server/db/settings';

export const GET: RequestHandler = async ({ platform, locals }) => {
	if (!locals.user) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	if (!platform?.env?.DB) {
		return json({ error: 'Database not available' }, { status: 500 });
	}

	const intervalSeconds = await getDefaultCheckIntervalSeconds(platform.env.DB);
	return json({ interval_seconds: intervalSeconds });
};

export const PUT: RequestHandler = async ({ request, platform, locals }) => {
	if (!locals.user) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	if (!platform?.env?.DB) {
		return json({ error: 'Database not available' }, { status: 500 });
	}

	let body: { interval_seconds?: unknown };
	try {
		body = await request.json();
	} catch {
		return json({ error: 'Invalid JSON body' }, { status: 400 });
	}

	const intervalSeconds = parseCheckIntervalSeconds(body.interval_seconds);
	if (intervalSeconds === null) {
		return json(
			{
				error: `Check interval must be a whole number between ${MIN_CHECK_INTERVAL_SECONDS} and ${MAX_CHECK_INTERVAL_SECONDS} seconds`
			},
			{ status: 400 }
		);
	}

	try {
		await setDefaultCheckIntervalSeconds(platform.env.DB, intervalSeconds);
		return json({ interval_seconds: intervalSeconds });
	} catch (err) {
		console.error('Failed to save default check interval:', err);
		return json({ error: 'Failed to save check interval' }, { status: 500 });
	}
};
