/**
 * Service for fetching GitHub status from the API
 */

import axios from 'axios';
import { GitHubSummaryResponse } from './types';
import { GITHUB_STATUS_API_URL, API_TIMEOUT_MS, RETRY_MAX_ATTEMPTS, RETRY_BASE_DELAY_MS, RETRY_MAX_DELAY_MS } from './constants';

/**
 * Determines if an error is retryable
 * @param error - The error to check
 * @returns True if the error should be retried
 */
function isRetryableError(error: unknown): boolean {
	if (axios.isAxiosError(error)) {
		// Retry on timeout
		if (error.code === 'ECONNABORTED') {
			return true;
		}
		// Retry on network errors
		if (!error.response) {
			return true;
		}
		// Retry on 5xx errors
		const status = error.response.status;
		if (status >= 500 && status < 600) {
			return true;
		}
	}
	return false;
}

/**
 * Calculates exponential backoff delay
 * @param attempt - The attempt number (0-indexed)
 * @returns Delay in milliseconds
 */
function calculateBackoffDelay(attempt: number): number {
	const exponentialDelay = RETRY_BASE_DELAY_MS * Math.pow(2, attempt);
	return Math.min(exponentialDelay, RETRY_MAX_DELAY_MS);
}

/**
 * Fetches the current GitHub status from the API with retry logic
 * @returns Promise with the GitHub status summary
 * @throws Error if the request fails after all retries
 */
export async function fetchGitHubStatus(): Promise<GitHubSummaryResponse> {
	let lastError: unknown;

	for (let attempt = 0; attempt < RETRY_MAX_ATTEMPTS; attempt++) {
		try {
			const response = await axios.get<GitHubSummaryResponse>(
				GITHUB_STATUS_API_URL,
				{
					timeout: API_TIMEOUT_MS,
					headers: {
						'Accept': 'application/json'
					}
				}
			);

			if (!response.data || !response.data.status || !response.data.components) {
				throw new Error('Invalid response format from GitHub Status API');
			}

			return response.data;
		} catch (error) {
			lastError = error;

			if (!isRetryableError(error)) {
				throw error;
			}

			if (attempt < RETRY_MAX_ATTEMPTS - 1) {
				const delayMs = calculateBackoffDelay(attempt);
				console.log(`Request failed, retrying in ${delayMs}ms (attempt ${attempt + 1}/${RETRY_MAX_ATTEMPTS})`);
				await new Promise(resolve => setTimeout(resolve, delayMs));
			}
		}
	}

	throw lastError;
}

/**
 * Generates a user-friendly error message from an error object
 * @param error - The error that occurred
 * @returns A descriptive error message
 */
export function getErrorMessage(error: unknown): string {
	if (axios.isAxiosError(error)) {
		if (error.code === 'ECONNABORTED') {
			return 'Request timeout - GitHub Status API not responding';
		} else if (error.response) {
			return `GitHub Status API error (${error.response.status})`;
		} else if (error.request) {
			return 'Network error - Unable to reach GitHub Status API';
		}
	} else if (error instanceof Error) {
		return `Error: ${error.message}`;
	}
	
	return 'Failed to fetch GitHub status';
}
