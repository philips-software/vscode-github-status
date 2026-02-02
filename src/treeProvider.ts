/**
 * Tree view provider for displaying GitHub service status
 */

import * as vscode from 'vscode';
import { GitHubSummaryResponse, GitHubComponent } from './types';
import { formatTimestamp } from './timeUtils';

/**
 * Tree item representing a GitHub service or overall status
 */
export class GitHubStatusItem extends vscode.TreeItem {
	constructor(
		public readonly label: string,
		public readonly description: string,
		public readonly collapsibleState: vscode.TreeItemCollapsibleState,
		public readonly type: 'overall' | 'component',
		public readonly componentData?: GitHubComponent
	) {
		super(label, collapsibleState);
		this.description = description;
	}
}

/**
 * Tree view provider for displaying GitHub service status in the sidebar
 */
export class GitHubStatusTreeDataProvider implements vscode.TreeDataProvider<GitHubStatusItem> {
	private _onDidChangeTreeData: vscode.EventEmitter<GitHubStatusItem | undefined | null | void> = 
		new vscode.EventEmitter<GitHubStatusItem | undefined | null | void>();
	readonly onDidChangeTreeData: vscode.Event<GitHubStatusItem | undefined | null | void> = 
		this._onDidChangeTreeData.event;

	constructor(
		private getCachedSummary: () => GitHubSummaryResponse | undefined,
		private isRelativeTimeEnabled: () => boolean = () => false,
		private showComponentDetails?: (component: GitHubComponent) => void
	) {}

	refresh(): void {
		this._onDidChangeTreeData.fire();
	}

	getTreeItem(element: GitHubStatusItem): vscode.TreeItem {
		const item = element;
		
		// Add colors based on status
		if (element.type === 'overall') {
			item.iconPath = new vscode.ThemeIcon('github', new vscode.ThemeColor('charts.blue'));
		}
		
		return item;
	}

	async getChildren(element?: GitHubStatusItem): Promise<GitHubStatusItem[]> {
		const cachedSummary = this.getCachedSummary();
		
		if (!cachedSummary) {
			return [];
		}

		if (!element) {
			// Root level - show overall status and components
			const items: GitHubStatusItem[] = [];
			
			// Add overall status
			const overallIcon = this.getStatusIcon(cachedSummary.status.indicator);
			const timeDisplay = formatTimestamp(cachedSummary.page.updated_at, this.isRelativeTimeEnabled());
			const overallItem = new GitHubStatusItem(
				`${overallIcon} ${cachedSummary.status.description}`,
				`Updated: ${timeDisplay}`,
				vscode.TreeItemCollapsibleState.None,
				'overall'
			);
			items.push(overallItem);

			// Add components
			for (const component of cachedSummary.components) {
				const icon = this.getComponentStatusIcon(component.status);
				const themeColor = this.getStatusThemeColor(component.status);
				const statusDesc = this.getStatusDescription(component.status);
				const item = new GitHubStatusItem(
					component.name,
					statusDesc,
					vscode.TreeItemCollapsibleState.None,
					'component',
					component
				);
				item.iconPath = new vscode.ThemeIcon(icon, themeColor);
				if (component.description) {
					item.tooltip = component.description;
				}
				// Make component clickable to show details
				if (this.showComponentDetails) {
					item.command = {
						title: 'Show Component Details',
						command: 'github-status.showComponentDetails',
						arguments: [component]
					};
				}
				items.push(item);
			}

			return items;
		}

		return [];
	}

	private getStatusIcon(indicator: string): string {
		switch (indicator) {
			case 'none': return '✓';
			case 'minor': return '⚠';
			case 'major':
			case 'critical': return '✖';
			default: return '?';
		}
	}

	private getComponentStatusIcon(status: string): string {
		switch (status) {
			case 'operational': return 'pass';
			case 'degraded_performance': return 'warning';
			case 'partial_outage': return 'alert';
			case 'major_outage': return 'error';
			default: return 'question';
		}
	}

	private getStatusDescription(status: string): string {
		switch (status) {
			case 'operational': return 'Operational';
			case 'degraded_performance': return 'Degraded';
			case 'partial_outage': return 'Partial Outage';
			case 'major_outage': return 'Major Outage';
			default: return status;
		}
	}

	private getStatusThemeColor(status: string): vscode.ThemeColor {
		switch (status) {
			case 'operational':
				return new vscode.ThemeColor('charts.green');
			case 'degraded_performance':
				return new vscode.ThemeColor('charts.yellow');
			case 'partial_outage':
			case 'major_outage':
				return new vscode.ThemeColor('charts.red');
			default:
				return new vscode.ThemeColor('charts.gray');
		}
	}
}
