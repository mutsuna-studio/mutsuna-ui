import { getContext, setContext } from "svelte";
import type { ComponentProps } from "svelte";
import type { WithoutChildrenOrChild } from "../../utils.js";
import type DropdownMenuPortal from "../../dropdown-menu/dropdown-menu-portal.svelte";

export type MenuPortalProps = WithoutChildrenOrChild<ComponentProps<typeof DropdownMenuPortal>>;

const key = Symbol("dropdown-menu-portal");

export function setMenuPortal(getProps: () => MenuPortalProps | undefined) {
  setContext(key, getProps);
}

export function getMenuPortal() {
  return getContext<(() => MenuPortalProps | undefined) | undefined>(key);
}
