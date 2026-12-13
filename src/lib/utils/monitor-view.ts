import type { MonitorWithStatus } from '$lib/types/monitor';
import type { MonitorGroup } from '$lib/types/group';
import type { ScriptDSL } from '$lib/types/script';

export interface MonitorSection {
	groupId: string | null;
	name: string;
	monitors: MonitorWithStatus[];
}

export const UNGROUPED_SECTION_NAME = 'Ungrouped';

// Groups keep their display order and empty groups are skipped.
// Monitors without a known group are collected in a trailing section.
export function groupMonitorsByGroup(
	monitors: MonitorWithStatus[],
	groups: MonitorGroup[]
): MonitorSection[] {
	const knownGroupIds = new Set(groups.map((group) => group.id));
	const sortedGroups = [...groups].sort((a, b) => a.display_order - b.display_order);

	const sections: MonitorSection[] = [];
	for (const group of sortedGroups) {
		const groupMonitors = monitors.filter((monitor) => monitor.group_id === group.id);
		if (groupMonitors.length > 0) {
			sections.push({ groupId: group.id, name: group.name, monitors: groupMonitors });
		}
	}

	const ungroupedMonitors = monitors.filter(
		(monitor) => monitor.group_id === null || !knownGroupIds.has(monitor.group_id)
	);
	if (ungroupedMonitors.length > 0) {
		sections.push({
			groupId: null,
			name: UNGROUPED_SECTION_NAME,
			monitors: ungroupedMonitors
		});
	}

	return sections;
}

export function getFirstStepUrl(script: string): string {
	try {
		const parsed = JSON.parse(script) as ScriptDSL;
		return parsed.steps?.[0]?.request?.url ?? '';
	} catch {
		return '';
	}
}

export function getDisplayUrl(url: string): string {
	if (!url) return 'No URL';
	try {
		const parsed = new URL(url);
		return parsed.host + (parsed.pathname !== '/' ? parsed.pathname : '');
	} catch {
		return url.length > 40 ? url.slice(0, 40) + '...' : url;
	}
}
