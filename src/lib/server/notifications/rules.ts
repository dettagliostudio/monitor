import type { MonitorStatus } from '$lib/types/monitor';
import type { Incident } from '$lib/types/status';
import type { NotificationChannel } from '$lib/types/notification';

export type SubscribedChannel = NotificationChannel & {
	notify_on: string;
	downtime_threshold_s: number;
};

// "up" is only a recovery signal: it fires when a monitor comes back from "down",
// never on the first check or on a repeated "up".
export function shouldNotifyChannel(
	channel: SubscribedChannel,
	oldStatus: MonitorStatus | null,
	newStatus: MonitorStatus,
	incident: Incident | null,
	nowMs: number = Date.now()
): boolean {
	if (!channel.active) {
		return false;
	}

	if (newStatus === 'up' && oldStatus !== 'down') {
		return false;
	}

	const notifyOn = channel.notify_on.split(',').map((status) => status.trim());
	if (!notifyOn.includes(newStatus)) {
		return false;
	}

	if (newStatus === 'down' && channel.downtime_threshold_s > 0 && incident) {
		const downtimeSeconds = Math.floor((nowMs - new Date(incident.created_at).getTime()) / 1000);
		if (downtimeSeconds < channel.downtime_threshold_s) {
			return false;
		}
	}

	return true;
}
