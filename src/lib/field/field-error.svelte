<script lang="ts">
import { cn, type WithElementRef } from "../utils.js";
import type { HTMLAttributes } from "svelte/elements";
import type { Snippet } from "svelte";

let {
  ref = $bindable(null),
  class: className,
  children,
  errors,
  ...restProps
}: WithElementRef<HTMLAttributes<HTMLDivElement>> & {
  children?: Snippet;
  errors?: Array<{ message?: string } | undefined>;
} = $props();

const messages = $derived((errors ?? []).flatMap((error) => error?.message ? [error.message] : []));
</script>

{#if children || messages.length}
	<div
		bind:this={ref}
		role="alert"
		data-slot="field-error"
		class={cn("text-destructive text-sm font-normal", className)}
		{...restProps}
	>
		{#if children}
			{@render children()}
		{:else if messages.length === 1}
			{messages[0]}
		{:else}
			<ul class="ms-4 flex list-disc flex-col gap-1">
				{#each messages as message}
					<li>{message}</li>
				{/each}
			</ul>
		{/if}
	</div>
{/if}
