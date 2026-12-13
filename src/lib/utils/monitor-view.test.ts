import { describe, it, expect } from 'bun:test';
import { groupMonitorsByGroup, getDisplayUrl, getFirstStepUrl } from './monitor-view';
import type { MonitorWithStatus } from '$lib/types/monitor';
import type { MonitorGroup } from '$lib/types/group';

function monitor(id: string, groupId: string | null): MonitorWithStatus {
	return {
		id,
		name: `Monitor ${id}`,
		script: '{"steps":[]}',
		interval_seconds: 60,
		timeout_ms: 30000,
		active: 1,
		group_id: groupId,
		created_at: '',
		updated_at: '',
		current_status: null,
		last_check: null,
		uptime_24h: null
	};
}

function group(id: string, displayOrder: number): MonitorGroup {
	return {
		id,
		name: `Group ${id}`,
		slug: null,
		description: null,
		is_public: 0,
		display_order: displayOrder,
		created_at: ''
	};
}

describe('groupMonitorsByGroup', () => {
	it('should order sections by group display order', () => {
		const sections = groupMonitorsByGroup(
			[monitor('a', 'g1'), monitor('b', 'g2')],
			[group('g2', 1), group('g1', 2)]
		);
		expect(sections.map((s) => s.groupId)).toEqual(['g2', 'g1']);
	});

	it('should skip groups without monitors', () => {
		const sections = groupMonitorsByGroup([monitor('a', 'g1')], [group('g1', 1), group('g2', 2)]);
		expect(sections.map((s) => s.groupId)).toEqual(['g1']);
	});

	it('should place monitors without a group in a trailing section', () => {
		const sections = groupMonitorsByGroup(
			[monitor('a', null), monitor('b', 'g1')],
			[group('g1', 1)]
		);
		expect(sections.at(-1)?.groupId).toBeNull();
	});

	it('should treat monitors with an unknown group as ungrouped', () => {
		const sections = groupMonitorsByGroup([monitor('a', 'missing')], [group('g1', 1)]);
		expect(sections[0].monitors.map((m) => m.id)).toEqual(['a']);
	});

	it('should return no sections when there are no monitors', () => {
		expect(groupMonitorsByGroup([], [group('g1', 1)])).toEqual([]);
	});
});

describe('getFirstStepUrl', () => {
	it('should return the URL of the first step', () => {
		const script = JSON.stringify({
			steps: [{ name: 's', request: { method: 'GET', url: 'https://a.it/x' } }]
		});
		expect(getFirstStepUrl(script)).toBe('https://a.it/x');
	});

	it('should return an empty string for an invalid script', () => {
		expect(getFirstStepUrl('not json')).toBe('');
	});
});

describe('getDisplayUrl', () => {
	it('should show host and path without the origin', () => {
		expect(getDisplayUrl('https://a.it/contatti')).toBe('a.it/contatti');
	});

	it('should show only the host for the root path', () => {
		expect(getDisplayUrl('https://a.it/')).toBe('a.it');
	});

	it('should return a placeholder for an empty URL', () => {
		expect(getDisplayUrl('')).toBe('No URL');
	});
});
