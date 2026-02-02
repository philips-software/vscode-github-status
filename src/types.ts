/**
 * Type definitions for GitHub Status extension
 */

/**
 * Represents the current status of GitHub services
 */
export interface GitHubStatus {
	indicator: 'none' | 'minor' | 'major' | 'critical';
	description: string;
}

/**
 * Represents an individual GitHub service component
 */
export interface GitHubComponent {
	id: string;
	name: string;
	status: 'operational' | 'degraded_performance' | 'partial_outage' | 'major_outage';
	description: string | null;
}

/**
 * Response from GitHub status API
 */
export interface GitHubStatusResponse {
	status: GitHubStatus;
	page: {
		updated_at: string;
	};
}

/**
 * Response from GitHub summary API with all components
 */
export interface GitHubSummaryResponse {
	status: GitHubStatus;
	components: GitHubComponent[];
	page: {
		updated_at: string;
	};
}
