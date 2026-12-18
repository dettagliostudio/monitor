import {
	getActiveMonitors,
	insertCheck,
	getRecentChecks,
	cleanupOldChecks
} from '$lib/server/db/monitors';
import { runCheck } from '$lib/server/checkers';
import { sendNotifications } from '$lib/server/notifications';
import { confirmedStatus, DOWN_CONFIRMATION_CHECKS } from '$lib/server/notifications/rules';
import { aggregateDailyStatus, cleanupOldDailyStatus } from '$lib/server/db/status';

export type RunAllChecksResult =
	| { message: string; checked: 0 }
	| {
			message: string;
			checked: number;
			successful: number;
			failed: number;
			results: unknown[];
	  };

export async function runAllActiveChecks(db: D1Database): Promise<RunAllChecksResult> {
	const monitors = await getActiveMonitors(db);

	if (monitors.length === 0) {
		return { message: 'No active monitors', checked: 0 };
	}

	const results = await Promise.allSettled(
		monitors.map(async (monitor) => {
			const recentChecks = await getRecentChecks(db, monitor.id, DOWN_CONFIRMATION_CHECKS);
			const history = recentChecks.map((check) => check.status);

			const result = await runCheck(monitor);
			await insertCheck(
				db,
				monitor.id,
				result.status,
				result.responseTimeMs,
				result.statusCode,
				result.errorMessage,
				null // checked_from - could add colo info later
			);

			const previousStatus = confirmedStatus(history);
			const status = confirmedStatus([result.status, ...history]);

			// Send notifications on confirmed status change
			if (status && previousStatus !== status) {
				try {
					await sendNotifications(
						db,
						monitor,
						previousStatus,
						status,
						null, // incident tracking to be implemented
						result,
						'mailto:admin@pingflare.app'
					);
				} catch (err) {
					console.error(`Failed to send notifications for ${monitor.name}:`, err);
				}
			}

			return {
				monitorId: monitor.id,
				name: monitor.name,
				...result
			};
		})
	);

	const successful = results.filter((r) => r.status === 'fulfilled').length;
	const failed = results.filter((r) => r.status === 'rejected').length;

	const checkResults = results.map((r) => {
		if (r.status === 'fulfilled') {
			return r.value;
		}
		return { error: r.reason?.message || 'Unknown error' };
	});

	// Run daily aggregation and cleanup at midnight (hour 0, minute 0-5)
	const now = new Date();
	if (now.getHours() === 0 && now.getMinutes() <= 5) {
		try {
			await aggregateDailyStatus(db);
			// Clean up old raw checks (keep 7 days) and old daily status (keep 365 days)
			await cleanupOldChecks(db, 7);
			await cleanupOldDailyStatus(db, 365);
		} catch (err) {
			console.error('Failed to run aggregation/cleanup:', err);
		}
	}

	return {
		message: 'Checks completed',
		checked: monitors.length,
		successful,
		failed,
		results: checkResults
	};
}
