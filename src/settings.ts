/**
 * Service for managing extension configuration settings
 */

import * as vscode from 'vscode';

const CONFIG_SECTION = 'github-status';

/**
 * Gets the refresh interval from settings (in milliseconds)
 */
export function getRefreshInterval(): number {
	const seconds = vscode.workspace
		.getConfiguration(CONFIG_SECTION)
		.get<number>('refreshInterval', 300);
	return seconds * 1000;
}

/**
 * Checks if notifications are enabled
 */
export function isNotificationsEnabled(): boolean {
	return vscode.workspace
		.getConfiguration(CONFIG_SECTION)
		.get<boolean>('enableNotifications', true);
}

/**
 * Checks if auto-expand on status change is enabled
 */
export function isAutoExpandEnabled(): boolean {
	return vscode.workspace
		.getConfiguration(CONFIG_SECTION)
		.get<boolean>('autoExpandOnStatusChange', true);
}

/**
 * Checks if relative time display is enabled
 */
export function isRelativeTimeEnabled(): boolean {
	return vscode.workspace
		.getConfiguration(CONFIG_SECTION)
		.get<boolean>('showRelativeTime', true);
}

/**
 * Watches for configuration changes
 * @param callback - Function to call when settings change
 * @returns Disposable to unsubscribe
 */
export function onConfigurationChange(callback: () => void): vscode.Disposable {
	return vscode.workspace.onDidChangeConfiguration(event => {
		if (event.affectsConfiguration(CONFIG_SECTION)) {
			callback();
		}
	});
}
