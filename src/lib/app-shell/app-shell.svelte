<script module lang="ts">
import type { Component, ComponentProps, Snippet } from "svelte";
import type { ScrollbarGutter } from "../scrollbar/types.js";
import type { ScrollFade } from "./scroll-fade.js";
import type { SidebarUserMenu, SidebarWorkspaceSwitcher } from "../sidebar-identity/index.js";

export type AppShellItem = {
  id: string;
  label: string;
  icon: Component;
  active?: boolean;
} & ({ href: string; onSelect?: never; disabled?: never } |
  { href?: never; onSelect: () => void; disabled?: boolean });

export interface AppShellGroup {
  id: string;
  label?: string;
  items: readonly AppShellItem[];
}

export interface AppShellProps {
  children?: Snippet;
  workspace: ComponentProps<typeof SidebarWorkspaceSwitcher>;
  groups: readonly AppShellGroup[];
  account?: ComponentProps<typeof SidebarUserMenu>;
  headerActions?: Snippet;
  footer?: Snippet;
  breadcrumb?: Snippet;
  pageTitle: string;
  parentPageTitle?: string | null;
  parentPageHref?: string | null;
  contentClass?: string;
  /** Fade scrollable edges of the child workspace. Defaults to both. */
  scrollFade?: ScrollFade;
  /** Adapt the bottom edge on mobile when the workspace reaches the screen edge. */
  mobileFrame?: "adaptive" | "fixed";
  /** Defaults to auto; scrolling belongs to the child workspace. */
  contentGutter?: ScrollbarGutter;
  /** Defaults to none, preserving a single outer frame. */
  contentPadding?: "default" | "none";
  insetClass?: string;
  headerClass?: string;
  sidebarOpen?: boolean;
  onSidebarOpenChange?: (open: boolean) => void;
}
</script>
<script lang="ts">
import AppSidebar from "../internal/app-shell/app-sidebar.svelte";
import { MediaQuery } from "svelte/reactivity";
import { prefersReducedMotion } from "svelte/motion";
import { createMobileFrame } from "../internal/app-shell/mobile-frame.js";
import { observeScrollEdges, type ScrollEdge } from "./scroll-fade.js";
import * as Breadcrumb from "../breadcrumb/index.js";
import ScrollbarArea from "../scrollbar/scrollbar-area.svelte";
import Separator from "../separator/separator.svelte";
import * as Sidebar from "../sidebar/index.js";
import { cn } from "../utils.js";

let {
  children,
  workspace,
  groups,
  account,
  headerActions,
  footer,
  breadcrumb,
  pageTitle,
  parentPageTitle = null,
  parentPageHref = null,
  contentClass,
  scrollFade = "both",
  mobileFrame = "adaptive",
  contentGutter = "auto",
  contentPadding = "none",
  insetClass,
  headerClass,
  sidebarOpen = $bindable(true),
  onSidebarOpenChange = () => undefined,
}: AppShellProps = $props();

let content = $state<HTMLDivElement | null>(null);
let edges = $state.raw<ScrollEdge[]>([]);
const mobile = new MediaQuery("(width < 40rem)");
const adapt = $derived(mobileFrame === "adaptive" && !footer && mobile.current && !prefersReducedMotion.current);
$effect(() => {
  const root = content;
  const fade = scrollFade !== "none";
  const adaptive = adapt;
  if (!root || (!fade && !adaptive)) {
    edges = [];
    return;
  }
  const frame = adaptive ? createMobileFrame(root) : null;
  const stop = observeScrollEdges(root, next => {
    frame?.update(next);
    edges = fade ? next : [];
  });
  return () => {
    stop();
    frame?.destroy();
  };
});

let footerHeight = $state(0);

function measureFooter(node: HTMLElement) {
  const update = () => { footerHeight = node.offsetHeight; };
  update();
  const observer = new ResizeObserver(update);
  observer.observe(node);
  return { destroy() { observer.disconnect(); footerHeight = 0; } };
}

function handleSidebarOpenChange(open: boolean): void {
  sidebarOpen = open;
  onSidebarOpenChange(open);
}
</script>

<Sidebar.Provider
  open={sidebarOpen}
  onOpenChange={handleSidebarOpenChange}
  style={`--admin-shell-footer-height: ${footerHeight}px;`}
  class={footer ? "[&_[data-slot=sidebar-footer]]:min-h-[calc(var(--admin-shell-footer-height)+8px)] [&_[data-slot=sidebar-footer]]:py-0 [&_[data-slot=sidebar-footer]]:justify-center" : undefined}
>
  <AppSidebar {workspace} {groups} {account} />
  <!-- Only the workspace should scroll, including when the browser follows a fragment or moves focus. -->
  <Sidebar.Inset class={cn("bg-sidebar h-svh min-h-0 overflow-clip", insetClass)}>
    <header
      data-slot="admin-shell-header"
      class={cn(
        "bg-sidebar flex h-14 shrink-0 items-center justify-between gap-2 px-4 transition-[width,height] ease-linear",
        headerClass,
      )}
    >
      <div class="flex min-w-0 items-center gap-2">
        <Sidebar.Trigger class="-ms-1 size-11" />
        <Separator orientation="vertical" class="me-2 data-[orientation=vertical]:h-4" />
        {#if breadcrumb}
          <h1 class="sr-only">{pageTitle}</h1>
          {@render breadcrumb()}
        {:else}
          <Breadcrumb.Root>
            <Breadcrumb.List>
              {#if parentPageTitle}
                <Breadcrumb.Item class="hidden md:block">
                  <Breadcrumb.Link href={parentPageHref ?? "#"}>{parentPageTitle}</Breadcrumb.Link>
                </Breadcrumb.Item>
                <Breadcrumb.Separator class="hidden md:block" />
              {/if}
              <Breadcrumb.Item>
                <h1 class="text-foreground font-normal" aria-current="page">{pageTitle}</h1>
              </Breadcrumb.Item>
            </Breadcrumb.List>
          </Breadcrumb.Root>
        {/if}
      </div>
      {#if headerActions}
        <div
          class="flex shrink-0 items-center gap-2 [&_[data-slot=button]]:min-h-11 [&_[data-slot=button]]:min-w-11"
        >
          {@render headerActions()}
        </div>
      {/if}
    </header>
    <ScrollbarArea
      bind:ref={content}
      data-slot="admin-shell-content"
      data-scroll-fade={scrollFade}
      gutter={contentGutter}
      class={cn(
        "bg-background border-sidebar-border mb-2 min-h-0 min-w-0 flex-1 overflow-hidden rounded-[14px] border-y sm:me-2 sm:border",
        footer && "mb-0",
        contentPadding === "default" && "px-2 sm:p-4 sm:pt-0",
        contentClass,
      )}
    >
      {@render children?.()}
      {#each edges as edge (edge.target)}
        <div data-slot="admin-shell-fade" aria-hidden="true"
          style:left={edge.fadeLeft + "px"} style:top={edge.fadeTop + "px"}
          style:width={edge.width + "px"} style:height={edge.height + "px"}
          style:--admin-fade-start={scrollFade === "bottom" ? 0 : edge.start}
          style:--admin-fade-end={scrollFade === "top" ? 0 : edge.end}></div>
      {/each}
    </ScrollbarArea>
    {#if footer}
      <footer use:measureFooter data-slot="admin-shell-footer" class="min-w-0 shrink-0 px-2 py-1 sm:px-4">
        {@render footer()}
      </footer>
    {/if}
  </Sidebar.Inset>
</Sidebar.Provider>

<style>
  :global([data-slot="admin-shell-content"][data-mobile-frame]) {
    --corner: calc(14px * (1 - var(--admin-shell-open)));
    margin-bottom: calc(8px * (1 - var(--admin-shell-open)));
    border-bottom-left-radius: var(--corner);
    border-bottom-right-radius: var(--corner);
    border-bottom-color: color-mix(in srgb, var(--sidebar-border), transparent calc(100% * var(--admin-shell-open)));
  }
  /* The shell supplies the bottom edge in place of the message viewport's own mask. */
  :global([data-slot="admin-shell-content"]:is([data-scroll-fade="both"], [data-scroll-fade="bottom"]) .mutsuna-message-scroll-fade) {
    mask-image: none;
  }
  [data-slot="admin-shell-fade"] {
    position: absolute;
    pointer-events: none;
    z-index: 1;
  }
  [data-slot="admin-shell-fade"]::before,
  [data-slot="admin-shell-fade"]::after {
    content: "";
    position: absolute;
    inset-inline: 0;
    height: min(56px, 15%);
  }
  [data-slot="admin-shell-fade"]::before {
    top: 0;
    background: linear-gradient(var(--background), transparent);
    opacity: var(--admin-fade-start);
  }
  [data-slot="admin-shell-fade"]::after {
    bottom: 0;
    background: linear-gradient(transparent, var(--background));
    opacity: var(--admin-fade-end);
  }
  @media (forced-colors: active), print {
    [data-slot="admin-shell-fade"] { display: none; }
  }
</style>
