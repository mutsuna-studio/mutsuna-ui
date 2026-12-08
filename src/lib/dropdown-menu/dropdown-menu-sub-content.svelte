<script lang="ts">
import { DropdownMenu as DropdownMenuPrimitive } from "bits-ui";
import { cn } from "../utils.js";
import DropdownMenuPortal from "./dropdown-menu-portal.svelte";
import { getMenuPortal, setMenuPortal, type MenuPortalProps } from "../internal/dropdown-menu/portal-context.js";

let { ref = $bindable(null), class: className, portalProps, ...restProps }:
  DropdownMenuPrimitive.SubContentProps & { portalProps?: MenuPortalProps } = $props();

const parentPortal = getMenuPortal();
const resolvedPortalProps = $derived(portalProps ?? parentPortal?.());
setMenuPortal(() => resolvedPortalProps);
</script>

<DropdownMenuPortal {...resolvedPortalProps}>
  <DropdownMenuPrimitive.SubContent
    bind:ref
    data-slot="dropdown-menu-sub-content"
    class={cn("data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0 data-closed:zoom-out-95 data-open:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 ring-foreground/10 bg-popover text-popover-foreground z-50 w-auto min-w-24 max-h-(--bits-dropdown-menu-content-available-height) origin-(--bits-dropdown-menu-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-lg p-1 shadow-lg ring-1 duration-100", className)}
    {...restProps}
  />
</DropdownMenuPortal>
