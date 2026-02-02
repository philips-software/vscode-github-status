import * as assert from 'assert';
import * as sinon from 'sinon';
import axios from 'axios';
import { fetchGitHubStatus, getErrorMessage } from '../statusService';
import { GitHubSummaryResponse } from '../types';

suite('StatusService Tests', () => {
	let stub: sinon.SinonStub;

	teardown(() => {
		if (stub) {
			stub.restore();
		}
	});

	test('fetchGitHubStatus returns valid response', async () => {
		const mockResponse: GitHubSummaryResponse = {
			status: {
				indicator: 'none',
				description: 'All Systems Operational'
			},
			components: [
				{
					id: '1',
					name: 'API',
					status: 'operational',
					description: null
				}
			],
			page: {
				updated_at: new Date().toISOString()
			}
		};

		stub = sinon.stub(axios, 'get').resolves({ data: mockResponse });

		const result = await fetchGitHubStatus();

		assert.deepStrictEqual(result.status.indicator, 'none');
		assert.deepStrictEqual(result.components.length, 1);
		assert.strictEqual(stub.calledOnce, true);
	});

	test('fetchGitHubStatus throws on invalid response', async () => {
		stub = sinon.stub(axios, 'get').resolves({ data: null });

		try {
			await fetchGitHubStatus();
			assert.fail('Should have thrown an error');
		} catch (error) {
			assert.ok(error instanceof Error);
		}
	});

	test('fetchGitHubStatus retries on timeout', async () => {
		const mockResponse: GitHubSummaryResponse = {
			status: { indicator: 'none', description: 'All Systems Operational' },
			components: [],
			page: { updated_at: new Date().toISOString() }
		};

		const timeoutError = new Error('Timeout');
		(timeoutError as any).code = 'ECONNABORTED';

		stub = sinon.stub(axios, 'get')
			.onFirstCall().rejects(timeoutError)
			.onSecondCall().resolves({ data: mockResponse });

		const result = await fetchGitHubStatus();

		assert.deepStrictEqual(result.status.indicator, 'none');
		assert.strictEqual(stub.calledTwice, true);
	});

	test('fetchGitHubStatus throws on non-retryable error', async () => {
		const notFoundError = new Error('Not Found');
		(notFoundError as any).response = { status: 404 };
		(notFoundError as any).isAxiosError = true;

		stub = sinon.stub(axios, 'get').rejects(notFoundError);

		try {
			await fetchGitHubStatus();
			assert.fail('Should have thrown an error');
		} catch (error) {
			assert.ok(error instanceof Error);
		}
	});

	test('getErrorMessage handles timeout', () => {
		const timeoutError = new Error('Timeout');
		(timeoutError as any).code = 'ECONNABORTED';
		(timeoutError as any).isAxiosError = true;

		const message = getErrorMessage(timeoutError);
		assert.strictEqual(message, 'Request timeout - GitHub Status API not responding');
	});

	test('getErrorMessage handles network errors', () => {
		const networkError = new Error('Network Error');
		(networkError as any).request = {};
		(networkError as any).isAxiosError = true;

		const message = getErrorMessage(networkError);
		assert.strictEqual(message, 'Network error - Unable to reach GitHub Status API');
	});

	test('getErrorMessage handles 5xx errors', () => {
		const serverError = new Error('Server Error');
		(serverError as any).response = { status: 500 };
		(serverError as any).isAxiosError = true;

		const message = getErrorMessage(serverError);
		assert.ok(message.includes('500'));
	});

	test('getErrorMessage handles generic errors', () => {
		const error = new Error('Generic Error');
		const message = getErrorMessage(error);
		assert.ok(message.includes('Generic Error'));
	});
});
