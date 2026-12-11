<script lang="ts">
	import { settings, type ColorMode } from '$lib/state/settings.svelte';
	import { Button, DropdownMenu } from '@repo/ui';
	import MonitorIcon from '~icons/lucide/monitor';
	import MoonIcon from '~icons/lucide/moon';
	import SunIcon from '~icons/lucide/sun';
	import { mode } from 'mode-watcher';

	const options: { value: ColorMode; label: string }[] = [
		{ value: 'light', label: 'Light' },
		{ value: 'dark', label: 'Dark' },
		{ value: 'system', label: 'System' }
	];
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<Button.Root {...props} variant="ghost" size="icon" aria-label="Toggle color mode">
				{#if mode.current === 'dark'}
					<MoonIcon class="size-4" />
				{:else}
					<SunIcon class="size-4" />
				{/if}
			</Button.Root>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end">
		<DropdownMenu.RadioGroup
			value={settings.prefs.colorMode}
			onValueChange={(value) => settings.setColorMode(value as ColorMode)}
		>
			{#each options as option (option.value)}
				<DropdownMenu.RadioItem value={option.value}>
					{#if option.value === 'light'}
						<SunIcon />
					{:else if option.value === 'dark'}
						<MoonIcon />
					{:else}
						<MonitorIcon />
					{/if}
					{option.label}
				</DropdownMenu.RadioItem>
			{/each}
		</DropdownMenu.RadioGroup>
	</DropdownMenu.Content>
</DropdownMenu.Root>
