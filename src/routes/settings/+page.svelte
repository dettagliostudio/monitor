<script lang="ts">
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import type { PageData } from './$types';
	import { AppShell, Container, PageHeader } from '$lib/components/layout';
	import { Card, Input, Select, Button, Alert } from '$lib/components/ui';

	let { data }: { data: PageData } = $props();

	// Profile form
	let name = $state('');
	let nameInitialized = $state(false);
	let profileError = $state('');
	let profileSuccess = $state('');
	let savingProfile = $state(false);

	// Sync name with user data when it becomes available
	$effect(() => {
		if (data.user?.name && !nameInitialized) {
			name = data.user.name;
			nameInitialized = true;
		}
	});

	// Password form
	let currentPassword = $state('');
	let newPassword = $state('');
	let confirmPassword = $state('');
	let passwordError = $state('');
	let passwordSuccess = $state('');
	let savingPassword = $state(false);

	// Monitoring form
	let checkInterval = $state('60');
	let checkIntervalError = $state('');
	let checkIntervalSuccess = $state('');
	let savingCheckInterval = $state(false);

	async function loadCheckInterval() {
		const response = await fetch('/api/settings/check-interval');
		if (!response.ok) return;

		const result = (await response.json()) as { interval_seconds: number };
		checkInterval = result.interval_seconds.toString();
	}

	onMount(loadCheckInterval);

	// Telegram topic form
	let telegramThreadId = $state('');
	let telegramChatId = $state('');
	let telegramTopicOptions = $state<{ value: string; label: string }[]>([]);
	let telegramError = $state('');
	let telegramSuccess = $state('');
	let savingTelegram = $state(false);

	async function loadTelegramThread() {
		const response = await fetch('/api/settings/telegram-thread');
		if (!response.ok) return;

		const result = (await response.json()) as {
			thread_id: number;
			chat_id: string | null;
			topics: { id: number; label: string }[];
		};
		telegramThreadId = result.thread_id.toString();
		telegramChatId = result.chat_id ?? '';
		telegramTopicOptions = result.topics.map((topic) => ({
			value: topic.id.toString(),
			label: topic.label
		}));
	}

	onMount(loadTelegramThread);

	async function handleTelegramSubmit(e: Event) {
		e.preventDefault();
		telegramError = '';
		telegramSuccess = '';
		savingTelegram = true;

		try {
			const response = await fetch('/api/settings/telegram-thread', {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					thread_id: Number(telegramThreadId),
					chat_id: telegramChatId.trim() || null
				})
			});

			const result = (await response.json()) as { error?: string };

			if (!response.ok) {
				telegramError = result.error || 'Failed to save Telegram topic';
				return;
			}

			telegramSuccess = 'Telegram topic saved';
		} catch {
			telegramError = 'An error occurred. Please try again.';
		} finally {
			savingTelegram = false;
		}
	}

	async function handleCheckIntervalSubmit(e: Event) {
		e.preventDefault();
		checkIntervalError = '';
		checkIntervalSuccess = '';
		savingCheckInterval = true;

		try {
			const response = await fetch('/api/settings/check-interval', {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ interval_seconds: Number(checkInterval) })
			});

			const result = (await response.json()) as { error?: string };

			if (!response.ok) {
				checkIntervalError = result.error || 'Failed to save check interval';
				return;
			}

			checkIntervalSuccess = 'Default check interval saved';
		} catch {
			checkIntervalError = 'An error occurred. Please try again.';
		} finally {
			savingCheckInterval = false;
		}
	}

	async function handleProfileSubmit(e: Event) {
		e.preventDefault();
		profileError = '';
		profileSuccess = '';

		if (!name || name.length < 2) {
			profileError = 'Name must be at least 2 characters';
			return;
		}

		savingProfile = true;

		try {
			const response = await fetch('/api/auth/profile', {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ name })
			});

			const result = (await response.json()) as { error?: string; success?: boolean };

			if (!response.ok) {
				profileError = result.error || 'Failed to update profile';
				return;
			}

			profileSuccess = 'Profile updated successfully';
		} catch {
			profileError = 'An error occurred. Please try again.';
		} finally {
			savingProfile = false;
		}
	}

	async function handlePasswordSubmit(e: Event) {
		e.preventDefault();
		passwordError = '';
		passwordSuccess = '';

		if (!currentPassword || !newPassword || !confirmPassword) {
			passwordError = 'All password fields are required';
			return;
		}

		if (newPassword.length < 8) {
			passwordError = 'New password must be at least 8 characters';
			return;
		}

		if (newPassword !== confirmPassword) {
			passwordError = 'New passwords do not match';
			return;
		}

		savingPassword = true;

		try {
			const response = await fetch('/api/auth/password', {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ currentPassword, newPassword })
			});

			const result = (await response.json()) as { error?: string; success?: boolean };

			if (!response.ok) {
				passwordError = result.error || 'Failed to update password';
				return;
			}

			passwordSuccess = 'Password updated successfully';
			currentPassword = '';
			newPassword = '';
			confirmPassword = '';
		} catch {
			passwordError = 'An error occurred. Please try again.';
		} finally {
			savingPassword = false;
		}
	}

	async function handleLogout() {
		await fetch('/api/auth/logout', { method: 'POST' });
		await goto('/login');
	}
</script>

<svelte:head>
	<title>Settings - Pingflare</title>
</svelte:head>

<AppShell user={data.user}>
	<Container size="md">
		<PageHeader title="Settings" subtitle="Manage your account" />

		<div class="space-y-6">
			<!-- Profile Section -->
			<Card>
				{#snippet header()}
					<h2 class="text-lg font-semibold text-gray-900">Profile</h2>
				{/snippet}

				{#if profileError}
					<div class="mb-4">
						<Alert variant="error" dismissible ondismiss={() => (profileError = '')}
							>{profileError}</Alert
						>
					</div>
				{/if}

				{#if profileSuccess}
					<div class="mb-4">
						<Alert variant="success" dismissible ondismiss={() => (profileSuccess = '')}
							>{profileSuccess}</Alert
						>
					</div>
				{/if}

				<form onsubmit={handleProfileSubmit} class="space-y-4">
					<Input type="text" name="name" label="Name" bind:value={name} required />

					<Input
						type="email"
						name="email"
						label="Email"
						value={data.user?.email ?? ''}
						disabled
						helper="Email cannot be changed"
					/>

					<Button type="submit" loading={savingProfile}>
						{savingProfile ? 'Saving...' : 'Save Profile'}
					</Button>
				</form>
			</Card>

			<!-- Password Section -->
			<Card>
				{#snippet header()}
					<h2 class="text-lg font-semibold text-gray-900">Change Password</h2>
				{/snippet}

				{#if passwordError}
					<div class="mb-4">
						<Alert variant="error" dismissible ondismiss={() => (passwordError = '')}
							>{passwordError}</Alert
						>
					</div>
				{/if}

				{#if passwordSuccess}
					<div class="mb-4">
						<Alert variant="success" dismissible ondismiss={() => (passwordSuccess = '')}
							>{passwordSuccess}</Alert
						>
					</div>
				{/if}

				<form onsubmit={handlePasswordSubmit} class="space-y-4">
					<Input
						type="password"
						name="currentPassword"
						label="Current Password"
						bind:value={currentPassword}
						autocomplete="current-password"
					/>

					<Input
						type="password"
						name="newPassword"
						label="New Password"
						placeholder="Minimum 8 characters"
						bind:value={newPassword}
						autocomplete="new-password"
					/>

					<Input
						type="password"
						name="confirmPassword"
						label="Confirm New Password"
						bind:value={confirmPassword}
						autocomplete="new-password"
					/>

					<Button type="submit" loading={savingPassword}>
						{savingPassword ? 'Updating...' : 'Update Password'}
					</Button>
				</form>
			</Card>

			<!-- Monitoring Section -->
			<Card>
				{#snippet header()}
					<h2 class="text-lg font-semibold text-gray-900">Monitoring</h2>
				{/snippet}

				{#if checkIntervalError}
					<div class="mb-4">
						<Alert variant="error" dismissible ondismiss={() => (checkIntervalError = '')}
							>{checkIntervalError}</Alert
						>
					</div>
				{/if}

				{#if checkIntervalSuccess}
					<div class="mb-4">
						<Alert variant="success" dismissible ondismiss={() => (checkIntervalSuccess = '')}
							>{checkIntervalSuccess}</Alert
						>
					</div>
				{/if}

				<form onsubmit={handleCheckIntervalSubmit} class="space-y-4">
					<Input
						type="number"
						name="checkInterval"
						label="Default Check Interval (seconds)"
						helper="Pre-filled when adding a new monitor. Existing monitors are not changed."
						min={10}
						max={86400}
						step={1}
						required
						bind:value={checkInterval}
					/>

					<Button type="submit" loading={savingCheckInterval}>
						{savingCheckInterval ? 'Saving...' : 'Save Interval'}
					</Button>
				</form>
			</Card>

			<!-- Telegram Section -->
			<Card>
				{#snippet header()}
					<h2 class="text-lg font-semibold text-gray-900">Telegram</h2>
				{/snippet}

				{#if telegramError}
					<div class="mb-4">
						<Alert variant="error" dismissible ondismiss={() => (telegramError = '')}
							>{telegramError}</Alert
						>
					</div>
				{/if}

				{#if telegramSuccess}
					<div class="mb-4">
						<Alert variant="success" dismissible ondismiss={() => (telegramSuccess = '')}
							>{telegramSuccess}</Alert
						>
					</div>
				{/if}

				<form onsubmit={handleTelegramSubmit} class="space-y-4">
					<Input
						type="text"
						name="telegramChatId"
						label="Chat ID"
						placeholder="-1001234567890"
						helper="Leave empty to use the relay's default chat. The topic applies only to the default chat."
						bind:value={telegramChatId}
					/>

					<div>
						<Select
							name="telegramThreadId"
							label="Group topic"
							options={telegramTopicOptions}
							bind:value={telegramThreadId}
						/>
						<p class="mt-1 text-xs text-gray-500">
							Topic of the Telegram group where Telegram channels post.
						</p>
					</div>

					<Button type="submit" loading={savingTelegram}>
						{savingTelegram ? 'Saving...' : 'Save Topic'}
					</Button>
				</form>
			</Card>

			<!-- Account Section -->
			<Card>
				{#snippet header()}
					<h2 class="text-lg font-semibold text-gray-900">Account</h2>
				{/snippet}

				<p class="mb-4 text-sm text-gray-600">
					Role: <span class="font-medium capitalize">{data.user?.role}</span>
				</p>
				<Button variant="danger" onclick={handleLogout}>Sign Out</Button>
			</Card>
		</div>
	</Container>
</AppShell>
