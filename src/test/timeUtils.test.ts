import * as assert from 'assert';
import { formatRelativeTime, formatTimestamp } from '../timeUtils';

suite('TimeUtils Tests', () => {
	test('formatRelativeTime shows "just now" for recent times', () => {
		const now = new Date();
		const result = formatRelativeTime(now);
		assert.strictEqual(result, 'just now');
	});

	test('formatRelativeTime shows minutes ago', () => {
		const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
		const result = formatRelativeTime(fiveMinutesAgo);
		assert.strictEqual(result, '5 minutes ago');
	});

	test('formatRelativeTime shows singular minute', () => {
		const oneMinuteAgo = new Date(Date.now() - 60 * 1000);
		const result = formatRelativeTime(oneMinuteAgo);
		assert.strictEqual(result, '1 minute ago');
	});

	test('formatRelativeTime shows hours ago', () => {
		const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
		const result = formatRelativeTime(twoHoursAgo);
		assert.strictEqual(result, '2 hours ago');
	});

	test('formatRelativeTime shows singular hour', () => {
		const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
		const result = formatRelativeTime(oneHourAgo);
		assert.strictEqual(result, '1 hour ago');
	});

	test('formatRelativeTime shows days ago', () => {
		const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
		const result = formatRelativeTime(threeDaysAgo);
		assert.strictEqual(result, '3 days ago');
	});

	test('formatRelativeTime shows absolute time for old dates', () => {
		const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
		const result = formatRelativeTime(tenDaysAgo);
		// Should be localized time string, not relative
		assert.ok(!result.includes('ago'));
	});

	test('formatTimestamp uses relative time when enabled', () => {
		const fiveMinutesAgoISO = new Date(Date.now() - 5 * 60 * 1000).toISOString();
		const result = formatTimestamp(fiveMinutesAgoISO, true);
		assert.strictEqual(result, '5 minutes ago');
	});

	test('formatTimestamp uses absolute time when disabled', () => {
		const fiveMinutesAgoISO = new Date(Date.now() - 5 * 60 * 1000).toISOString();
		const result = formatTimestamp(fiveMinutesAgoISO, false);
		// Should be localized time string, not relative
		assert.ok(!result.includes('ago'));
	});
});
