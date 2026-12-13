import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { runAllActiveChecks } from '$lib/server/checks/run-all';

// Manual trigger from the dashboard. Authenticated by the user session, so the
// browser never needs CRON_SECRET (that stays with the scheduler only).
export const POST: RequestHandler = async ({ platform, locals }) => {
	if (!locals.user) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	if (!platform?.env?.DB) {
		return json({ error: 'Database not available' }, { status: 500 });
	}

	return json(await runAllActiveChecks(platform.env.DB, platform.env.TG_SECRET));
};
