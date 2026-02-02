/**
 * Constants used throughout the GitHub Status extension
 */

export const GITHUB_STATUS_API_URL = 'https://www.githubstatus.com/api/v2/summary.json';
export const GITHUB_STATUS_PAGE_URL = 'https://www.githubstatus.com';
export const STATUS_CHECK_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes
export const STATUS_MESSAGE_DURATION_MS = 2000;
export const API_TIMEOUT_MS = 10000; // 10 seconds

// Retry configuration for exponential backoff
export const RETRY_MAX_ATTEMPTS = 3;
export const RETRY_BASE_DELAY_MS = 1000; // 1 second
export const RETRY_MAX_DELAY_MS = 30000; // 30 seconds

export const COMMANDS = {
	CHECK_STATUS: 'github-status.checkStatus',
	SHOW_DETAILS: 'github-status.showDetails',
	SHOW_COMPONENT_DETAILS: 'github-status.showComponentDetails',
	OPEN_STATUS_PAGE: 'github-status.openStatusPage',
	FOCUS_VIEW: 'github-status.servicesView.focus'
} as const;

export const VIEW_IDS = {
	SERVICES_VIEW: 'github-status.servicesView'
} as const;
