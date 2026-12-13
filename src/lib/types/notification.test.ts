import { describe, it, expect } from 'bun:test';
import { createDefaultNotifications } from './notification';

describe('createDefaultNotifications', () => {
	it('should return no subscriptions when no default channel is set', () => {
		expect(createDefaultNotifications(null)).toEqual([]);
	});

	it('should subscribe the default channel to down and up', () => {
		expect(createDefaultNotifications('ch-1')).toEqual([
			{ channelId: 'ch-1', notifyOn: ['down', 'up'], downtimeThresholdSeconds: 0 }
		]);
	});
});
