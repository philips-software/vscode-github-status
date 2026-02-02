// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from 'vscode';
import { GitHubSummaryResponse, GitHubStatus, GitHubComponent } from './types';
import { 
	COMMANDS, 
	VIEW_IDS, 
	GITHUB_STATUS_PAGE_URL, 
	STATUS_MESSAGE_DURATION_MS 
} from './constants';
import { fetchGitHubStatus, getErrorMessage } from './statusService';
import { GitHubStatusTreeDataProvider } from './treeProvider';
import * as settings from './settings';
import { formatTimestamp } from './timeUtils';

let statusBarItem: vscode.StatusBarItem;
let statusCheckInterval: NodeJS.Timeout | undefined;
let cachedSummary: GitHubSummaryResponse | undefined;
let treeDataProvider: GitHubStatusTreeDataProvider;
let previousStatusIndicator: string | undefined;

// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed
export function activate(context: vscode.ExtensionContext) {

	// Use the console to output diagnostic information (console.log) and errors (console.error)
	// This line of code will only be executed once when your extension is activated
	console.log('GitHub Status extension is now active!');

	// Create tree data provider
	treeDataProvider = new GitHubStatusTreeDataProvider(
		() => cachedSummary,
		() => settings.isRelativeTimeEnabled(),
		(component: GitHubComponent) => showComponentDetails(component)
	);
	const treeView = vscode.window.createTreeView(VIEW_IDS.SERVICES_VIEW, {
		treeDataProvider: treeDataProvider
	});
	context.subscriptions.push(treeView);

	// Create and configure status bar item
	statusBarItem = createGitHubStatusBarItem();
	context.subscriptions.push(statusBarItem);

	// Register all extension commands
	const commands = registerExtensionCommands(context);
	context.subscriptions.push(...commands);

	// Watch for configuration changes
	const configChangeListener = settings.onConfigurationChange(() => {
		console.log('GitHub Status settings changed, updating interval...');
		if (statusCheckInterval) {
			clearInterval(statusCheckInterval);
		}
		setupAutoRefresh();
	});
	context.subscriptions.push(configChangeListener);

	// Initial status check
	checkGitHubStatus();

	// Setup auto-refresh with configured interval
	setupAutoRefresh();
}

/**
 * Initializes and configures the GitHub Status status bar item
 * @returns The configured status bar item
 */
function createGitHubStatusBarItem(): vscode.StatusBarItem {
	const item = vscode.window.createStatusBarItem(
		'github-status',
		vscode.StatusBarAlignment.Left,
		100
	);
	item.command = COMMANDS.SHOW_DETAILS;
	item.name = 'GitHub Status';
	item.text = '$(github) GitHub Status';
	item.tooltip = 'Click to show GitHub Status view';
	item.show();
	return item;
}

/**
 * Registers all GitHub Status extension commands
 * @returns Array of command subscriptions
 */
function registerExtensionCommands(context: vscode.ExtensionContext): vscode.Disposable[] {
	const commands: vscode.Disposable[] = [];

	const checkStatusCommand = vscode.commands.registerCommand(COMMANDS.CHECK_STATUS, async () => {
		vscode.window.setStatusBarMessage('$(sync~spin) Refreshing GitHub Status...', STATUS_MESSAGE_DURATION_MS);
		await checkGitHubStatus();
		vscode.window.setStatusBarMessage('$(check) GitHub Status refreshed', STATUS_MESSAGE_DURATION_MS);
	});
	commands.push(checkStatusCommand);

	const showDetailsCommand = vscode.commands.registerCommand(COMMANDS.SHOW_DETAILS, async () => {
		vscode.commands.executeCommand(COMMANDS.FOCUS_VIEW);
	});
	commands.push(showDetailsCommand);

	const openStatusPageCommand = vscode.commands.registerCommand(COMMANDS.OPEN_STATUS_PAGE, () => {
		vscode.env.openExternal(vscode.Uri.parse(GITHUB_STATUS_PAGE_URL));
	});
	commands.push(openStatusPageCommand);

	const showComponentDetailsCommand = vscode.commands.registerCommand(
		COMMANDS.SHOW_COMPONENT_DETAILS,
		(component: GitHubComponent) => {
			showComponentDetails(component);
		}
	);
	commands.push(showComponentDetailsCommand);

	return commands;
}

/**
 * Sets up the auto-refresh interval with the configured refresh rate
 */
function setupAutoRefresh(): void {
	const interval = settings.getRefreshInterval();
	statusCheckInterval = setInterval(() => {
		checkGitHubStatus();
	}, interval);
	console.log(`GitHub Status auto-refresh set to ${Math.round(interval / 1000)} seconds`);
}

/**
 * Fetches the current GitHub status from the API and updates the UI
 */
async function checkGitHubStatus(): Promise<void> {
	try {
		console.log('Fetching GitHub status...');
		const response = await fetchGitHubStatus();

		console.log('Response received:', {
			statusIndicator: response.status.indicator,
			componentCount: response.components?.length || 0
		});

		const newStatus = response.status;
		
		// Check if status changed
		if (previousStatusIndicator && previousStatusIndicator !== newStatus.indicator) {
			notifyStatusChange(previousStatusIndicator, newStatus);
		}
		previousStatusIndicator = newStatus.indicator;

		cachedSummary = response;
		updateStatusBar(newStatus);
		treeDataProvider.refresh();
	} catch (error) {
		handleFetchError(error);
	}
}

/**
 * Updates the status bar to show an error state
 * @param errorMessage - The error message to display
 */
function updateStatusBarWithError(errorMessage: string): void {
	statusBarItem.text = '$(alert) GitHub Status';
	statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.errorBackground');
	statusBarItem.tooltip = `${errorMessage}\nClick to view details.`;
	statusBarItem.show();
}

/**
 * Handles errors that occur when fetching GitHub status
 * @param error - The error that occurred
 */
function handleFetchError(error: unknown): void {
	console.error('Failed to fetch GitHub status:', error);
	
	const errorMessage = getErrorMessage(error);
	updateStatusBarWithError(errorMessage);
	treeDataProvider.refresh();
}

/**
 * Updates the status bar item with current GitHub status
 * @param status - The current GitHub status
 */
function updateStatusBar(status: GitHubStatus): void {
	const icon = getStatusBarIcon(status.indicator);
	const backgroundColor = getStatusBarColor(status.indicator);

	statusBarItem.text = `${icon} GitHub Status`;
	statusBarItem.backgroundColor = backgroundColor;
	const timeDisplay = formatTimestamp(cachedSummary?.page.updated_at || new Date().toISOString(), settings.isRelativeTimeEnabled());
	statusBarItem.tooltip = `GitHub Status: ${status.description}\nUpdated: ${timeDisplay}\nClick to view all services`;
	statusBarItem.show();
}

/**
 * Determines the appropriate notification message and severity for a status change
 * @param previousIndicator - The previous status indicator
 * @param newStatus - The new GitHub status
 * @returns An object containing the message and severity level
 */
function buildStatusChangeNotification(previousIndicator: string, newStatus: GitHubStatus): { message: string; severity: 'info' | 'warning' | 'error' } {
	if (newStatus.indicator === 'none') {
		return {
			message: `✓ GitHub Status Recovered: ${newStatus.description}`,
			severity: 'info'
		};
	} else if (previousIndicator === 'none') {
		return {
			message: `⚠ GitHub Status Degraded: ${newStatus.description}`,
			severity: 'warning'
		};
	} else if (newStatus.indicator === 'critical' || newStatus.indicator === 'major') {
		return {
			message: `✖ GitHub Status Critical: ${newStatus.description}`,
			severity: 'error'
		};
	} else {
		return {
			message: `GitHub Status Changed: ${newStatus.description}`,
			severity: 'warning'
		};
	}
}

/**
 * Notifies the user when GitHub status changes
 * @param previousIndicator - The previous status indicator
 * @param newStatus - The new GitHub status
 */
function notifyStatusChange(previousIndicator: string, newStatus: GitHubStatus): void {
	// Skip notification if disabled in settings
	if (!settings.isNotificationsEnabled()) {
		return;
	}

	const notification = buildStatusChangeNotification(previousIndicator, newStatus);
	showNotificationWithAction(notification.message, notification.severity);

	// Auto-expand view if enabled
	if (settings.isAutoExpandEnabled()) {
		vscode.commands.executeCommand(COMMANDS.FOCUS_VIEW);
	}
}

/**
 * Shows a notification message with an action button
 * @param message - The notification message
 * @param severity - The severity level of the notification
 */
function showNotificationWithAction(message: string, severity: 'info' | 'warning' | 'error'): void {
	const action = 'View Details';
	const handler = (selection: string | undefined) => {
		if (selection === action) {
			vscode.commands.executeCommand(COMMANDS.FOCUS_VIEW);
		}
	};

	switch (severity) {
		case 'error':
			vscode.window.showErrorMessage(message, action).then(handler);
			break;
		case 'warning':
			vscode.window.showWarningMessage(message, action).then(handler);
			break;
		case 'info':
			vscode.window.showInformationMessage(message, action).then(handler);
			break;
	}
}

/**
 * Gets the appropriate icon for a GitHub status indicator
 * @param indicator - The GitHub status indicator ('none', 'minor', 'major', 'critical')
 * @returns The icon string for VS Code to display
 */
function getStatusBarIcon(indicator: string): string {
	switch (indicator) {
		case 'none':
			return '$(check)';
		case 'minor':
			return '$(warning)';
		case 'major':
		case 'critical':
			return '$(alert)';
		default:
			return '$(question)';
	}
}

/**
 * Gets the appropriate VS Code theme color for a GitHub status indicator
 * Maps status indicators to visual colors for status bar representation
 * @param indicator - The GitHub status indicator ('none', 'minor', 'major', 'critical')
 * @returns The VS Code theme color or undefined for default
 */
function getStatusBarColor(indicator: string): vscode.ThemeColor | undefined {
	switch (indicator) {
		case 'minor':
			return new vscode.ThemeColor('statusBarItem.warningBackground');
		case 'major':
		case 'critical':
			return new vscode.ThemeColor('statusBarItem.errorBackground');
		default:
			return undefined;
	}
}

/**
 * Gets a human-readable status label for a GitHub status indicator
 * @param indicator - The GitHub status indicator
 * @returns A descriptive label for the status
 */
function getStatusLabel(indicator: string): string {
	switch (indicator) {
		case 'none': return 'All Systems Operational';
		case 'minor': return 'Minor Issues';
		case 'major': return 'Major Issues';
		case 'critical': return 'Critical Issues';
		default: return 'Unknown Status';
	}
}

/**
 * Gets the emoji for a component status
 * @param status - The component status
 * @returns The emoji character representing the status
 */
function getComponentStatusEmoji(status: string): string {
	const statusEmoji: Record<string, string> = {
		'operational': '✅',
		'degraded_performance': '⚠️',
		'partial_outage': '🔴',
		'major_outage': '❌'
	};
	return statusEmoji[status] || '❓';
}

/**
 * Gets the human-readable label for a component status
 * @param status - The component status
 * @returns The label describing the status
 */
function getComponentStatusLabel(status: string): string {
	const statusLabel: Record<string, string> = {
		'operational': 'Operational',
		'degraded_performance': 'Degraded Performance',
		'partial_outage': 'Partial Outage',
		'major_outage': 'Major Outage'
	};
	return statusLabel[status] || status;
}

/**
 * Formats a component's detailed information for display
 * @param component - The component to format
 * @param emoji - The emoji representing the component status
 * @param label - The human-readable status label
 * @returns The formatted component details as a string
 */
function formatComponentDetailsMessage(component: GitHubComponent, emoji: string, label: string): string {
	return [
		`${emoji} **${component.name}**`,
		``,
		`**Status:** ${label}`,
		component.description ? `**Description:** ${component.description}` : '',
		``,
		`Component ID: \`${component.id}\``
	].filter(line => line !== '').join('\n');
}

/**
 * Shows detailed information about a component
 * @param component - The component to display details for
 */
function showComponentDetails(component: GitHubComponent): void {
	const emoji = getComponentStatusEmoji(component.status);
	const label = getComponentStatusLabel(component.status);
	const details = formatComponentDetailsMessage(component, emoji, label);

	// Show details in an information message
	vscode.window.showInformationMessage(details, { modal: true, detail: '' });
}

// This method is called when your extension is deactivated
export function deactivate() {
	if (statusCheckInterval) {
		clearInterval(statusCheckInterval);
	}
}

