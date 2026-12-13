<script lang="ts">
	import { onMount } from 'svelte';
	import type { MonitorWithStatus } from '$lib/types/monitor';
	import type { MonitorGroup } from '$lib/types/group';
	import type { PageData } from './$types';
	import { AppShell, Container, PageHeader } from '$lib/components/layout';
	import { Card, Button, Spinner, Alert, Badge, IconButton } from '$lib/components/ui';
	import MonitorCard from '$lib/components/MonitorCard.svelte';
	import { groupMonitorsByGroup, getDisplayUrl, getFirstStepUrl } from '$lib/utils/monitor-view';
	import { formatTime, formatResponseTime, formatUptime } from '$lib/utils/format';

	let { data }: { data: PageData } = $props();

	type ViewMode = 'cards' | 'table';
	const VIEW_STORAGE_KEY = 'dashboard-view';

	let monitors = $state<MonitorWithStatus[]>([]);
	let groups = $state<MonitorGroup[]>([]);
	let view = $state<ViewMode>('cards');
	let loading = $state(true);
	let error = $state('');
	let runningChecks = $state(false);
	let refreshInterval: ReturnType<typeof setInterval> | null = null;

	let sections = $derived(groupMonitorsByGroup(monitors, groups));

	onMount(() => {
		const stored = localStorage.getItem(VIEW_STORAGE_KEY);
		if (stored === 'cards' || stored === 'table') {
			view = stored;
		}
	});

	function setView(mode: ViewMode) {
		view = mode;
		localStorage.setItem(VIEW_STORAGE_KEY, mode);
	}

	async function loadMonitors() {
		try {
			const [monitorsResponse, groupsResponse] = await Promise.all([
				fetch('/api/monitors'),
				fetch('/api/groups')
			]);
			if (!monitorsResponse.ok) throw new Error('Failed to load monitors');
			monitors = await monitorsResponse.json();
			if (groupsResponse.ok) {
				groups = await groupsResponse.json();
			}
			error = '';
		} catch (err) {
			error = err instanceof Error ? err.message : 'Failed to load monitors';
		} finally {
			loading = false;
		}
	}

	async function handleDelete(id: string) {
		if (!confirm('Are you sure you want to delete this monitor?')) return;
		try {
			const response = await fetch(`/api/monitors/${id}`, { method: 'DELETE' });
			if (!response.ok) throw new Error('Failed to delete monitor');
			await loadMonitors();
		} catch (err) {
			error = err instanceof Error ? err.message : 'Failed to delete monitor';
		}
	}

	async function runChecksNow() {
		runningChecks = true;
		try {
			const response = await fetch('/api/checks/run', { method: 'POST' });
			if (!response.ok) throw new Error('Failed to run checks');
			await loadMonitors();
		} catch (err) {
			error = err instanceof Error ? err.message : 'Failed to run checks';
		} finally {
			runningChecks = false;
		}
	}

	$effect(() => {
		loadMonitors();
		refreshInterval = setInterval(loadMonitors, 30000);
		return () => {
			if (refreshInterval) clearInterval(refreshInterval);
		};
	});

	let upCount = $derived(monitors.filter((m) => m.current_status === 'up').length);
	let downCount = $derived(monitors.filter((m) => m.current_status === 'down').length);
</script>

<AppShell user={data.user}>
	<Container size="xl">
		<PageHeader title="Dashboard" subtitle="Monitor your services in real-time">
			{#snippet actions()}
				<Button variant="secondary" onclick={runChecksNow} loading={runningChecks}>
					<svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							stroke-width="2"
							d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
						/>
					</svg>
					<span class="hidden sm:inline">Run Checks</span>
				</Button>
				<Button href="/monitors/new">
					<svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							stroke-width="2"
							d="M12 4v16m8-8H4"
						/>
					</svg>
					<span class="hidden sm:inline">Add Monitor</span>
				</Button>
			{/snippet}
		</PageHeader>

		{#if error}
			<div class="mb-6">
				<Alert variant="error" dismissible ondismiss={() => (error = '')}>{error}</Alert>
			</div>
		{/if}

		<!-- Stats Grid -->
		<div class="mb-6 grid grid-cols-3 gap-3 sm:gap-4">
			<Card padding="sm" class="text-center sm:text-left">
				<p class="text-xs text-gray-500 sm:text-sm">Total</p>
				<p class="text-xl font-bold text-gray-900 sm:text-2xl">{monitors.length}</p>
			</Card>
			<Card padding="sm" class="text-center sm:text-left">
				<p class="text-xs text-gray-500 sm:text-sm">Up</p>
				<p class="text-xl font-bold text-green-600 sm:text-2xl">{upCount}</p>
			</Card>
			<Card padding="sm" class="text-center sm:text-left">
				<p class="text-xs text-gray-500 sm:text-sm">Down</p>
				<p class="text-xl font-bold text-red-600 sm:text-2xl">{downCount}</p>
			</Card>
		</div>

		<!-- Monitor List -->
		{#if loading}
			<div class="flex items-center justify-center py-12">
				<Spinner size="lg" />
			</div>
		{:else if monitors.length === 0}
			<Card class="py-12 text-center">
				<svg
					class="mx-auto h-12 w-12 text-gray-400"
					fill="none"
					stroke="currentColor"
					viewBox="0 0 24 24"
				>
					<path
						stroke-linecap="round"
						stroke-linejoin="round"
						stroke-width="2"
						d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
					/>
				</svg>
				<h3 class="mt-4 text-lg font-medium text-gray-900">No monitors yet</h3>
				<p class="mt-2 text-gray-500">Get started by adding your first monitor.</p>
				<div class="mt-4">
					<Button href="/monitors/new">Add Monitor</Button>
				</div>
			</Card>
		{:else}
			<div class="mb-4 flex justify-end">
				<div class="inline-flex rounded-lg border border-gray-200 bg-white p-0.5 text-sm">
					<button
						type="button"
						onclick={() => setView('cards')}
						aria-pressed={view === 'cards'}
						class="rounded-md px-3 py-1.5 font-medium transition-colors {view === 'cards'
							? 'bg-gray-100 text-gray-900'
							: 'text-gray-600 hover:text-gray-900'}"
					>
						Cards
					</button>
					<button
						type="button"
						onclick={() => setView('table')}
						aria-pressed={view === 'table'}
						class="rounded-md px-3 py-1.5 font-medium transition-colors {view === 'table'
							? 'bg-gray-100 text-gray-900'
							: 'text-gray-600 hover:text-gray-900'}"
					>
						Table
					</button>
				</div>
			</div>

			{#if view === 'cards'}
				<div class="space-y-8">
					{#each sections as section (section.groupId ?? 'ungrouped')}
						<section>
							<div class="mb-3 flex items-center justify-between">
								<h2 class="text-base font-semibold text-gray-900">{section.name}</h2>
								<span class="text-sm text-gray-500">{section.monitors.length} monitors</span>
							</div>
							<div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
								{#each section.monitors as monitor (monitor.id)}
									<MonitorCard {monitor} onDelete={handleDelete} />
								{/each}
							</div>
						</section>
					{/each}
				</div>
			{:else}
				<div class="space-y-8">
					{#each sections as section (section.groupId ?? 'ungrouped')}
						<Card padding="none" class="overflow-hidden">
							<div class="flex items-center justify-between border-b border-gray-200 px-4 py-3">
								<h2 class="text-base font-semibold text-gray-900">{section.name}</h2>
								<span class="text-sm text-gray-500">{section.monitors.length} monitors</span>
							</div>
							<div class="overflow-x-auto">
								<table class="min-w-full divide-y divide-gray-200 text-sm">
									<thead class="bg-gray-50">
										<tr>
											<th
												scope="col"
												class="px-4 py-2 text-left text-xs font-medium tracking-wide text-gray-500 uppercase"
												>Name</th
											>
											<th
												scope="col"
												class="px-4 py-2 text-left text-xs font-medium tracking-wide text-gray-500 uppercase"
												>URL</th
											>
											<th
												scope="col"
												class="px-4 py-2 text-left text-xs font-medium tracking-wide text-gray-500 uppercase"
												>Status</th
											>
											<th
												scope="col"
												class="px-4 py-2 text-right text-xs font-medium tracking-wide text-gray-500 uppercase"
												>Uptime 24h</th
											>
											<th
												scope="col"
												class="px-4 py-2 text-right text-xs font-medium tracking-wide text-gray-500 uppercase"
												>Response</th
											>
											<th
												scope="col"
												class="px-4 py-2 text-left text-xs font-medium tracking-wide text-gray-500 uppercase"
												>Last check</th
											>
											<th scope="col" class="px-4 py-2"><span class="sr-only">Actions</span></th>
										</tr>
									</thead>
									<tbody class="divide-y divide-gray-100 bg-white">
										{#each section.monitors as monitor (monitor.id)}
											<tr class="hover:bg-gray-50">
												<td class="px-4 py-3 font-medium whitespace-nowrap text-gray-900"
													>{monitor.name}</td
												>
												<td class="px-4 py-3 text-gray-500"
													>{getDisplayUrl(getFirstStepUrl(monitor.script))}</td
												>
												<td class="px-4 py-3"><Badge status={monitor.current_status} /></td>
												<td class="px-4 py-3 text-right whitespace-nowrap text-gray-900"
													>{formatUptime(monitor.uptime_24h)}</td
												>
												<td class="px-4 py-3 text-right whitespace-nowrap text-gray-900"
													>{formatResponseTime(monitor.last_check?.response_time_ms ?? null)}</td
												>
												<td class="px-4 py-3 whitespace-nowrap text-gray-500"
													>{formatTime(monitor.last_check?.checked_at ?? null)}</td
												>
												<td class="px-4 py-3">
													<div class="flex items-center justify-end gap-1">
														<IconButton
															icon="edit"
															href={`/monitors/${monitor.id}/edit`}
															label="Edit monitor"
														/>
														<IconButton
															icon="delete"
															onclick={() => handleDelete(monitor.id)}
															label="Delete monitor"
														/>
													</div>
												</td>
											</tr>
										{/each}
									</tbody>
								</table>
							</div>
						</Card>
					{/each}
				</div>
			{/if}
		{/if}
	</Container>
</AppShell>
