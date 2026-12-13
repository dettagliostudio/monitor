import type { PageServerLoad } from './$types';
import { getAllGroups } from '$lib/server/db/groups';
import {
	getDefaultCheckIntervalSeconds,
	getDefaultNotificationChannelId,
	DEFAULT_CHECK_INTERVAL_SECONDS
} from '$lib/server/db/settings';
import type { MonitorGroup } from '$lib/types/group';

export const load: PageServerLoad = async ({ platform, locals }) => {
	if (!platform?.env?.DB) {
		return {
			groups: [] as MonitorGroup[],
			defaultIntervalSeconds: DEFAULT_CHECK_INTERVAL_SECONDS,
			defaultNotificationChannelId: null as string | null,
			user: locals.user
		};
	}

	const [groups, defaultIntervalSeconds, defaultNotificationChannelId] = await Promise.all([
		getAllGroups(platform.env.DB),
		getDefaultCheckIntervalSeconds(platform.env.DB),
		getDefaultNotificationChannelId(platform.env.DB)
	]);

	return {
		groups,
		defaultIntervalSeconds,
		defaultNotificationChannelId,
		user: locals.user
	};
};
