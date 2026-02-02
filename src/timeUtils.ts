/**
 * Utility functions for time formatting and display
 */

/**
 * Formats a date as a relative time string (e.g., "5 minutes ago")
 * @param date - The date to format
 * @returns Relative time string or absolute time if difference is too large
 */
export function formatRelativeTime(date: Date): string {
	const now = new Date();
	const diffMs = now.getTime() - date.getTime();
	const diffSeconds = Math.floor(diffMs / 1000);
	const diffMinutes = Math.floor(diffSeconds / 60);
	const diffHours = Math.floor(diffMinutes / 60);
	const diffDays = Math.floor(diffHours / 24);

	if (diffSeconds < 60) {
		return 'just now';
	} else if (diffMinutes < 60) {
		return `${diffMinutes} minute${diffMinutes > 1 ? 's' : ''} ago`;
	} else if (diffHours < 24) {
		return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
	} else if (diffDays < 7) {
		return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
	} else {
		// For older times, show absolute time
		return date.toLocaleTimeString();
	}
}

/**
 * Formats an ISO date string as relative or absolute time
 * @param isoDateString - ISO format date string
 * @param useRelative - Whether to use relative time formatting
 * @returns Formatted time string
 */
export function formatTimestamp(isoDateString: string, useRelative: boolean): string {
	const date = new Date(isoDateString);
	
	if (useRelative) {
		return formatRelativeTime(date);
	} else {
		return date.toLocaleTimeString();
	}
}
