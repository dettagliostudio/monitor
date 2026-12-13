import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { runAllActiveChecks } from '$lib/server/checks/run-all';

// KV caching disabled to stay within free tier limits (1000 puts/day)
// D1 queries are fast enough for small-scale monitoring

export const GET: RequestHandler = async ({ platform, request }) => {
	// Validate cron secret - must match CRON_SECRET environment variable
	const cronSecret = platform?.env?.CRON_SECRET;
	const providedSecret = request.headers.get('X-Cron-Secret');

	if (!cronSecret || providedSecret !== cronSecret) {
		return json({ error: 'Forbidden' }, { status: 403 });
	}

	if (!platform?.env?.DB) {
		return json({ error: 'Database not available' }, { status: 500 });
	}

	return json(await runAllActiveChecks(platform.env.DB, platform.env.TG_SECRET));
};
