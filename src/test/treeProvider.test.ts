import * as assert from 'assert';
import * as vscode from 'vscode';
import { GitHubStatusTreeDataProvider, GitHubStatusItem } from '../treeProvider';
import { GitHubSummaryResponse } from '../types';

suite('TreeProvider Tests', () => {
	const mockSummary: GitHubSummaryResponse = {
		status: {
			indicator: 'none',
			description: 'All Systems Operational'
		},
		components: [
			{
				id: '1',
				name: 'API',
				status: 'operational',
				description: 'GitHub API'
			},
			{
				id: '2',
				name: 'Web UI',
				status: 'degraded_performance',
				description: 'GitHub Web Interface'
			}
		],
		page: {
			updated_at: new Date().toISOString()
		}
	};

	test('GitHubStatusItem constructor sets properties', () => {
		const component = mockSummary.components[0];
		const item = new GitHubStatusItem(
			'Test',
			'Test Description',
			vscode.TreeItemCollapsibleState.None,
			'component',
			component
		);

		assert.strictEqual(item.label, 'Test');
		assert.strictEqual(item.description, 'Test Description');
		assert.strictEqual(item.type, 'component');
		assert.deepStrictEqual(item.componentData, component);
	});

	test('GitHubStatusTreeDataProvider returns empty array when no cached summary', async () => {
		const provider = new GitHubStatusTreeDataProvider(
			() => undefined,
			() => false
		);

		const items = await provider.getChildren();

		assert.deepStrictEqual(items.length, 0);
	});

	test('GitHubStatusTreeDataProvider returns status and components', async () => {
		const provider = new GitHubStatusTreeDataProvider(
			() => mockSummary,
			() => false
		);

		const items = await provider.getChildren();

		// Should have 1 overall status + 2 components = 3 items
		assert.strictEqual(items.length, 3);
		assert.strictEqual(items[0].type, 'overall');
		assert.strictEqual(items[1].type, 'component');
		assert.strictEqual(items[2].type, 'component');
	});

	test('GitHubStatusTreeDataProvider shows operational status', async () => {
		const provider = new GitHubStatusTreeDataProvider(
			() => mockSummary,
			() => false
		);

		const items = await provider.getChildren();
		const overallItem = items[0];

		// Should contain the checkmark icon and status description
		assert.ok(overallItem.label.includes('All Systems Operational'));
	});

	test('GitHubStatusTreeDataProvider returns tree item with status color', async () => {
		const provider = new GitHubStatusTreeDataProvider(
			() => mockSummary,
			() => false
		);

		const items = await provider.getChildren();
		const treeItem = provider.getTreeItem(items[1]); // API component

		// Tree item should have icon
		assert.ok(treeItem.iconPath);
	});

	test('GitHubStatusTreeDataProvider shows component descriptions as tooltips', async () => {
		const provider = new GitHubStatusTreeDataProvider(
			() => mockSummary,
			() => false
		);

		const items = await provider.getChildren();
		const apiItem = items[1];

		assert.strictEqual(apiItem.tooltip, 'GitHub API');
	});

	test('GitHubStatusTreeDataProvider refresh fires change event', (done) => {
		const provider = new GitHubStatusTreeDataProvider(
			() => mockSummary,
			() => false
		);

		provider.onDidChangeTreeData((e) => {
			done();
		});

		provider.refresh();
	});

	test('GitHubStatusTreeDataProvider component with null description has no tooltip', async () => {
		const summaryWithoutDesc: GitHubSummaryResponse = {
			...mockSummary,
			components: [
				{
					id: '1',
					name: 'API',
					status: 'operational',
					description: null
				}
			]
		};

		const provider = new GitHubStatusTreeDataProvider(
			() => summaryWithoutDesc,
			() => false
		);

		const items = await provider.getChildren();
		const apiItem = items[1];

		// Tooltip should not be set if description is null
		assert.ok(!apiItem.tooltip || apiItem.tooltip === '');
	});
});
