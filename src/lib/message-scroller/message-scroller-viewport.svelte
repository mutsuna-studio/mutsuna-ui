<script lang="ts">
	import { MessageScroller as MessageScrollerPrimitive } from "@shadcn-svelte/primitives/message-scroller";
	import { createAttachmentKey, fromAction } from "svelte/attachments";
	import { scrollbarVisibility } from "../scrollbar/scrollbar.js";
	import { cn } from "../utils.js";

	let {
		class: className,
		ref = $bindable(null),
		...restProps
	}: MessageScrollerPrimitive.ViewportProps = $props();

	const scrollbarAttachment = { [createAttachmentKey()]: fromAction(scrollbarVisibility, () => undefined) };
</script>

<MessageScrollerPrimitive.Viewport
	bind:ref
	data-slot="message-scroller-viewport"
	class={cn(
		"mutsuna-scrollbar mutsuna-message-scroll-fade size-full min-h-0 min-w-0 overflow-y-auto overscroll-contain contain-content data-autoscrolling:scrollbar-thumb-transparent data-autoscrolling:scrollbar-track-transparent data-pending-scroll:invisible",
		className
	)}
	{...restProps}
	{...scrollbarAttachment}
/>
