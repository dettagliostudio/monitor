import type { Monitor, MonitorStatus } from '$lib/types/monitor';
import type { Incident } from '$lib/types/status';
import type { NotificationPayload } from '$lib/types/notification';

export interface CheckDetails {
	responseTimeMs: number | null;
	errorMessage: string | null;
}

export function buildPayload(
	monitor: Monitor,
	oldStatus: MonitorStatus | null,
	newStatus: MonitorStatus,
	incident: Incident | null,
	check: CheckDetails
): NotificationPayload {
	return {
		monitorId: monitor.id,
		monitorName: monitor.name,
		status: newStatus,
		previousStatus: oldStatus,
		url: firstStepUrl(monitor.script),
		responseTimeMs: check.responseTimeMs,
		errorMessage: check.errorMessage,
		timestamp: new Date().toISOString(),
		incidentDuration: incident?.resolved_at
			? Math.floor(
					(new Date(incident.resolved_at).getTime() - new Date(incident.created_at).getTime()) /
						1000
				)
			: null
	};
}

function firstStepUrl(script: string): string | null {
	try {
		return JSON.parse(script).steps?.[0]?.request?.url ?? null;
	} catch {
		return null;
	}
}
