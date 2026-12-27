<script lang="ts">
import { Drawer as DrawerPrimitive } from "vaul-svelte";
import type { ComponentProps } from "svelte";
import { cn, type WithoutChildrenOrChild } from "../utils.js";
import DrawerHandle from "./drawer-handle.svelte";
import DrawerOverlay from "./drawer-overlay.svelte";
import DrawerPortal from "./drawer-portal.svelte";
import { animateContentHeight } from "../internal/animate-content-height.js";

let {
  ref = $bindable(null),
  class: className,
  portalProps,
  showHandle = true,
  handleProps,
  children,
  ...restProps
}: DrawerPrimitive.ContentProps & {
  portalProps?: WithoutChildrenOrChild<ComponentProps<typeof DrawerPortal>>;
  /** Reserve a strip along the free edge for the grip and its pointer target. */
  showHandle?: boolean;
  handleProps?: WithoutChildrenOrChild<ComponentProps<typeof DrawerHandle>>;
} = $props();

$effect(() => {
  if (ref) return animateContentHeight(ref);
});
</script>

<DrawerPortal {...portalProps}>
  <DrawerOverlay />
  <DrawerPrimitive.Content
    bind:ref
    data-slot="drawer-content"
    class={cn(
      // Vaul paints an inherited ::after past the anchored edge to fill rubber-band overshoot.
      "bg-popover text-popover-foreground group/drawer-content fixed z-50 flex h-auto flex-col overflow-visible bg-clip-padding text-sm shadow-lg outline-none [&::after]:pointer-events-none",
      "data-[vaul-drawer-direction=bottom]:inset-x-0 data-[vaul-drawer-direction=bottom]:bottom-0 data-[vaul-drawer-direction=bottom]:mt-24 data-[vaul-drawer-direction=bottom]:max-h-[80svh] data-[vaul-drawer-direction=bottom]:rounded-t-xl data-[vaul-drawer-direction=bottom]:border-t",
      "data-[vaul-drawer-direction=top]:inset-x-0 data-[vaul-drawer-direction=top]:top-0 data-[vaul-drawer-direction=top]:mb-24 data-[vaul-drawer-direction=top]:max-h-[80svh] data-[vaul-drawer-direction=top]:rounded-b-xl data-[vaul-drawer-direction=top]:border-b",
      "data-[vaul-drawer-direction=left]:inset-y-0 data-[vaul-drawer-direction=left]:left-0 data-[vaul-drawer-direction=left]:h-full data-[vaul-drawer-direction=left]:w-3/4 data-[vaul-drawer-direction=left]:rounded-r-xl data-[vaul-drawer-direction=left]:border-r data-[vaul-drawer-direction=left]:sm:max-w-sm",
      "data-[vaul-drawer-direction=right]:inset-y-0 data-[vaul-drawer-direction=right]:right-0 data-[vaul-drawer-direction=right]:h-full data-[vaul-drawer-direction=right]:w-3/4 data-[vaul-drawer-direction=right]:rounded-l-xl data-[vaul-drawer-direction=right]:border-l data-[vaul-drawer-direction=right]:sm:max-w-sm",
      className,
    )}
    {...restProps}
  >
    {#if showHandle}
      <DrawerHandle
        {...handleProps}
        class={cn(
          "!absolute !z-10 !m-0 !bg-muted !opacity-100",
          "group-data-[vaul-drawer-direction=bottom]/drawer-content:!top-2.5 group-data-[vaul-drawer-direction=bottom]/drawer-content:!left-1/2 group-data-[vaul-drawer-direction=bottom]/drawer-content:!h-1 group-data-[vaul-drawer-direction=bottom]/drawer-content:!w-24 group-data-[vaul-drawer-direction=bottom]/drawer-content:!-translate-x-1/2",
          "group-data-[vaul-drawer-direction=top]/drawer-content:!bottom-2.5 group-data-[vaul-drawer-direction=top]/drawer-content:!left-1/2 group-data-[vaul-drawer-direction=top]/drawer-content:!h-1 group-data-[vaul-drawer-direction=top]/drawer-content:!w-24 group-data-[vaul-drawer-direction=top]/drawer-content:!-translate-x-1/2",
          "group-data-[vaul-drawer-direction=left]/drawer-content:!top-1/2 group-data-[vaul-drawer-direction=left]/drawer-content:!right-2.5 group-data-[vaul-drawer-direction=left]/drawer-content:!h-24 group-data-[vaul-drawer-direction=left]/drawer-content:!w-1 group-data-[vaul-drawer-direction=left]/drawer-content:!-translate-y-1/2",
          "group-data-[vaul-drawer-direction=right]/drawer-content:!top-1/2 group-data-[vaul-drawer-direction=right]/drawer-content:!left-2.5 group-data-[vaul-drawer-direction=right]/drawer-content:!h-24 group-data-[vaul-drawer-direction=right]/drawer-content:!w-1 group-data-[vaul-drawer-direction=right]/drawer-content:!-translate-y-1/2",
          handleProps?.class,
        )}
      />
    {/if}
    <div data-slot="drawer-body" class="flex min-h-0 min-w-0 flex-auto overflow-hidden [align-items:inherit] [border-radius:inherit] [flex-flow:inherit] [gap:inherit] [justify-content:inherit]">
      {@render children?.()}
    </div>
  </DrawerPrimitive.Content>
</DrawerPortal>

<style>
  /* Keep the hit area out of the scrollable content, including on touch screens. */
  :global([data-vaul-drawer-direction="right"] > [data-slot="drawer-handle"]) + [data-slot="drawer-body"] { margin-left: 1.5rem; }
  :global([data-vaul-drawer-direction="left"] > [data-slot="drawer-handle"]) + [data-slot="drawer-body"] { margin-right: 1.5rem; }
  :global([data-vaul-drawer-direction="bottom"] > [data-slot="drawer-handle"]) + [data-slot="drawer-body"] { margin-top: 1.5rem; }
  :global([data-vaul-drawer-direction="top"] > [data-slot="drawer-handle"]) + [data-slot="drawer-body"] { margin-bottom: 1.5rem; }
  :global([data-slot="drawer-content"] > [data-slot="drawer-handle"] > [data-vaul-handle-hitarea]) {
    width: max(100%, 1.5rem);
    height: max(100%, 1.5rem);
  }
</style>
