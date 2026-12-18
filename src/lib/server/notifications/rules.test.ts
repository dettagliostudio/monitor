import { describe, it, expect } from 'bun:test';
import { confirmedStatus, shouldNotifyChannel, type SubscribedChannel } from './rules';
import type { Incident } from '$lib/types/status';

function channel(overrides: Partial<SubscribedChannel> = {}): SubscribedChannel {
	return {
		id: 'c1',
		type: 'webhook',
		name: 'Telegram',
		config: '{}',
		active: 1,
		created_at: '',
		notify_on: 'down,up',
		downtime_threshold_s: 0,
		...overrides
	};
}

const NOW = Date.parse('2026-01-01T10:10:00Z');

describe('shouldNotifyChannel', () => {
	it('should notify a recovery after a down', () => {
		expect(shouldNotifyChannel(channel(), 'down', 'up', null, NOW)).toBe(true);
	});

	it('should not notify an up on the first check', () => {
		expect(shouldNotifyChannel(channel(), null, 'up', null, NOW)).toBe(false);
	});

	it('should not notify an up when the monitor was already up', () => {
		expect(shouldNotifyChannel(channel(), 'up', 'up', null, NOW)).toBe(false);
	});

	it('should notify a down when subscribed to down', () => {
		expect(shouldNotifyChannel(channel(), 'up', 'down', null, NOW)).toBe(true);
	});

	it('should not notify when the channel is inactive', () => {
		expect(shouldNotifyChannel(channel({ active: 0 }), 'up', 'down', null, NOW)).toBe(false);
	});

	it('should not notify a status the channel is not subscribed to', () => {
		expect(shouldNotifyChannel(channel({ notify_on: 'down' }), 'down', 'up', null, NOW)).toBe(
			false
		);
	});

	it('should hold a down until the downtime threshold is reached', () => {
		const incident = { created_at: '2026-01-01T10:08:00Z' } as Incident;
		const withThreshold = channel({ downtime_threshold_s: 300 });
		expect(shouldNotifyChannel(withThreshold, 'up', 'down', incident, NOW)).toBe(false);
	});
});

describe('confirmedStatus', () => {
	it('should report down after three consecutive failures', () => {
		expect(confirmedStatus(['down', 'down', 'down', 'up'])).toBe('down');
	});

	it('should keep the previous status during a shorter run of failures', () => {
		expect(confirmedStatus(['down', 'down', 'up'])).toBe('up');
	});

	it('should recover on the first successful check', () => {
		expect(confirmedStatus(['up', 'down', 'down', 'down'])).toBe('up');
	});

	it('should be unknown when only a few failures exist', () => {
		expect(confirmedStatus(['down', 'down'])).toBeNull();
	});
});
