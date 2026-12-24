<script lang="ts">
import type { AppShellProps } from "../../app-shell/index.js";
import * as Sidebar from "../../sidebar/index.js";
import { SidebarWorkspaceSwitcher, SidebarUserMenu } from "../../sidebar-identity/index.js";

let { workspace, groups, account }: Pick<AppShellProps, "workspace" | "groups" | "account"> = $props();
const sidebar = Sidebar.useSidebar();
function closeMobile() {
  if (sidebar.isMobile) sidebar.setOpenMobile(false);
}
</script>

<Sidebar.Root collapsible="icon" hideHeaderSeam>
  <Sidebar.Header>
    <SidebarWorkspaceSwitcher {...workspace} />
  </Sidebar.Header>
  <Sidebar.Content>
    <nav aria-label="メインメニュー">
      {#each groups as group (group.id)}
        {#if group.items.length}
          <Sidebar.Group>
            {#if group.label}<Sidebar.GroupLabel>{group.label}</Sidebar.GroupLabel>{/if}
            <Sidebar.GroupContent>
              <Sidebar.Menu>
                {#each group.items as item (item.id)}
                  {#snippet label()}
                      <item.icon aria-hidden="true" />
                      <span class="truncate">{item.label}</span>
                  {/snippet}
                  <Sidebar.MenuItem>
                    {#if item.href !== undefined}
                      <Sidebar.MenuButton isActive={item.active} tooltipContent={item.label} class="max-md:min-h-11 [@media(pointer:coarse)]:min-h-11">
                        {#snippet child({ props })}
                          <a {...props} href={item.href} aria-label={item.label} aria-current={item.active ? "page" : undefined} onclick={closeMobile}>
                            {@render label()}
                          </a>
                        {/snippet}
                      </Sidebar.MenuButton>
                    {:else}
                      <Sidebar.MenuButton isActive={item.active} tooltipContent={item.label} class="max-md:min-h-11 [@media(pointer:coarse)]:min-h-11">
                        {#snippet child({ props })}
                          <button {...props} type="button" aria-label={item.label} aria-pressed={item.active} disabled={item.disabled}
                            onclick={() => { closeMobile(); item.onSelect?.(); }}>
                            {@render label()}
                          </button>
                        {/snippet}
                      </Sidebar.MenuButton>
                    {/if}
                  </Sidebar.MenuItem>
                {/each}
              </Sidebar.Menu>
            </Sidebar.GroupContent>
          </Sidebar.Group>
        {/if}
      {/each}
    </nav>
  </Sidebar.Content>
  {#if account}
    <Sidebar.Footer><SidebarUserMenu {...account} /></Sidebar.Footer>
  {/if}
  <Sidebar.Rail hideHeaderSeam aria-label="Toggle sidebar from edge" />
</Sidebar.Root>
