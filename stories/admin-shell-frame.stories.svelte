<script module lang="ts">
import { expect, userEvent, within } from "storybook/test";
import { defineMeta } from "@storybook/addon-svelte-csf";
import BadgeCheckIcon from "@lucide/svelte/icons/badge-check";
import BellIcon from "@lucide/svelte/icons/bell";
import BlocksIcon from "@lucide/svelte/icons/blocks";
import BookOpenIcon from "@lucide/svelte/icons/book-open";
import CircleHelpIcon from "@lucide/svelte/icons/circle-help";
import LogOutIcon from "@lucide/svelte/icons/log-out";
import PaletteIcon from "@lucide/svelte/icons/palette";
import PanelsTopLeftIcon from "@lucide/svelte/icons/panels-top-left";
import { AdminShellFrame } from "@mutsuna/ui/admin-shell-frame";
import { SidebarUserMenu, SidebarWorkspaceSwitcher } from "@mutsuna/ui/sidebar-identity";

const { Story } = defineMeta({
  title: "Patterns/App Shell",
  component: AdminShellFrame,
  tags: ["autodocs"],
});
</script>

<script lang="ts">
import { prefersReducedMotion } from "svelte/motion";
import { MediaQuery } from "svelte/reactivity";
import { Switch } from "@mutsuna/ui/switch";
import ShellScrollPreview from "./shell-scroll-preview.svelte";
import Button from "@mutsuna/ui/button/button.svelte";
import * as Sidebar from "@mutsuna/ui/sidebar";

let sidebarOpen = $state(true);
let adaptive = $state(true);
const mobile = new MediaQuery("(width < 40rem)");

const libraries = [
  { id: "ui", name: "@mutsuna/ui", description: "UIコンポーネント" },
];
const userPrimaryItems = [
  { id: "profile", label: "プロフィール", icon: BadgeCheckIcon },
  { id: "docs", label: "ドキュメント", icon: BookOpenIcon },
];
const userSecondaryItems = [{ id: "logout", label: "ログアウト", icon: LogOutIcon }];
const components = [
  { name: "Button", category: "入力", status: "公開中" },
  { name: "Input", category: "入力", status: "公開中" },
  { name: "Textarea", category: "入力", status: "公開中" },
  { name: "Select", category: "入力", status: "公開中" },
  { name: "Checkbox", category: "入力", status: "公開中" },
  { name: "Switch", category: "入力", status: "公開中" },
  { name: "Slider", category: "入力", status: "公開中" },
  { name: "Calendar", category: "日時", status: "公開中" },
  { name: "TimePicker", category: "日時", status: "公開中" },
  { name: "Dialog", category: "オーバーレイ", status: "公開中" },
  { name: "Sheet", category: "オーバーレイ", status: "公開中" },
  { name: "Popover", category: "オーバーレイ", status: "公開中" },
  { name: "Tooltip", category: "フィードバック", status: "公開中" },
  { name: "Toast", category: "フィードバック", status: "公開中" },
  { name: "Table", category: "データ表示", status: "公開中" },
  { name: "DataTable", category: "データ表示", status: "公開中" },
  { name: "Sidebar", category: "レイアウト", status: "公開中" },
  { name: "AdminShellFrame", category: "レイアウト", status: "公開中" },
];
</script>

{#snippet shell(withFooter = false, withFragment = false, preview = false, compare = false)}
  <AdminShellFrame mobileFrame={compare && !adaptive ? "fixed" : undefined} pageTitle={preview ? "設定" : "コンポーネント一覧"} bind:sidebarOpen footer={withFooter ? footerLinks : undefined}>
    {#snippet sidebar()}
      <Sidebar.Root collapsible="icon" hideHeaderSeam>
        <Sidebar.Header>
          <SidebarWorkspaceSwitcher
            workspaces={libraries}
            activeWorkspaceId="ui"
            activeDescription="UIパッケージ"
            menuLabel="ライブラリ"
            managementAction={{ href: "#package", label: "パッケージ情報" }}
          />
        </Sidebar.Header>
        <Sidebar.Content>
          <Sidebar.Group>
            <Sidebar.GroupLabel>UIライブラリ</Sidebar.GroupLabel>
            <Sidebar.GroupContent>
              <Sidebar.Menu>
                <Sidebar.MenuItem>
                  <Sidebar.MenuButton isActive={!preview} tooltipContent="コンポーネント">
                    <BlocksIcon aria-hidden="true" />
                    <span>コンポーネント</span>
                  </Sidebar.MenuButton>
                </Sidebar.MenuItem>
                <Sidebar.MenuItem>
                  <Sidebar.MenuButton tooltipContent="パターン">
                    <PanelsTopLeftIcon aria-hidden="true" />
                    <span>パターン</span>
                  </Sidebar.MenuButton>
                </Sidebar.MenuItem>
                <Sidebar.MenuItem>
                  <Sidebar.MenuButton tooltipContent="テーマ">
                    <PaletteIcon aria-hidden="true" />
                    <span>テーマ</span>
                  </Sidebar.MenuButton>
                </Sidebar.MenuItem>
                {#if preview}
                  <Sidebar.MenuItem>
                    <Sidebar.MenuButton isActive tooltipContent="通知設定">
                      <BellIcon aria-hidden="true" />
                      <span>通知設定</span>
                    </Sidebar.MenuButton>
                  </Sidebar.MenuItem>
                {/if}
              </Sidebar.Menu>
            </Sidebar.GroupContent>
          </Sidebar.Group>
        </Sidebar.Content>
        <Sidebar.Footer>
          <SidebarUserMenu
            user={{ name: "UI Maintainer", email: "ui@example.com" }}
            primaryItems={userPrimaryItems}
            secondaryItems={userSecondaryItems}
          />
        </Sidebar.Footer>
        <Sidebar.Rail hideHeaderSeam />
      </Sidebar.Root>
    {/snippet}
    {#snippet headerActions()}
      {#if compare}
        {#if !mobile.current || prefersReducedMotion.current}
          <span class="text-xs text-muted-foreground">
            {!mobile.current ? "スマホ幅で比較できます" : "動きを減らす設定のため固定"}
          </span>
        {:else}
          <label class="flex min-h-11 items-center gap-2 text-sm">
            下端を自動調整
            <Switch bind:checked={adaptive} />
          </label>
        {/if}
      {:else}
        <Button size="icon-sm" variant="ghost" aria-label="通知"><BellIcon aria-hidden="true" /></Button>
        <Button size="icon-sm" variant="ghost" aria-label="ヘルプ"><CircleHelpIcon aria-hidden="true" /></Button>
      {/if}
    {/snippet}
    {#if preview}
      <ShellScrollPreview />
    {:else}
      <section data-slot="app-shell-workspace" class="grid h-full content-start gap-6 overflow-auto p-4">
        <p class="text-sm text-muted-foreground">@mutsuna/ui の再利用可能なコンポーネントとレイアウトパターンを確認できます。</p>
        {#if withFragment}
          <a href="#app-shell-package" class="text-sm text-primary underline">パッケージ情報へ移動</a>
        {/if}
        <div class="grid gap-3">
          <div class="flex items-center justify-between gap-3">
            <h2 class="text-base font-semibold">UIコンポーネント</h2>
            <Button size="sm">Storyを追加</Button>
          </div>
          <div class="divide-y border-y">
            {#each components as component (component.name)}
              <div class="grid grid-cols-[minmax(7rem,1fr)_7rem_auto] items-center gap-3 py-3 text-sm">
                <span class="min-w-0 truncate font-medium" title={component.name}>{component.name}</span>
                <span class="whitespace-nowrap">{component.category}</span>
                <span class="text-muted-foreground">{component.status}</span>
              </div>
            {/each}
          </div>
        </div>
        {#if withFragment}
          <section id="app-shell-package" class="min-h-48 scroll-mt-6 space-y-2" aria-labelledby="app-shell-package-heading">
            <h2 id="app-shell-package-heading" class="text-base font-semibold">パッケージ情報</h2>
            <p class="text-sm text-muted-foreground">本文だけがスクロールし、ヘッダーとフッターは表示されたままです。</p>
            <span class="sr-only">ライブラリについての補足情報</span>
          </section>
        {/if}
      </section>
    {/if}
  </AdminShellFrame>
{/snippet}

{#snippet footerLinks()}
  <div class="flex flex-wrap items-center justify-end gap-x-3 text-xs text-muted-foreground">
    <nav aria-label="補助リンク" class="flex items-center gap-3">
      <a href="https://example.com/support" class="inline-flex min-h-6 items-center rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-ring">サポート</a>
      <a href="https://example.com/terms" class="inline-flex min-h-6 items-center rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-ring">利用規約</a>
    </nav>
    <small class="text-xs">© 2026 Example</small>
  </div>
{/snippet}

<Story name="Default" asChild parameters={{ layout: "fullscreen" }}>
  {@render shell()}
</Story>

<Story name="Scroll Fade" asChild parameters={{ layout: "fullscreen" }}>
  {@render shell(true, false, true)}
</Story>

<Story name="Mobile Frame" asChild parameters={{ layout: "fullscreen" }}
  globals={{ viewport: { value: "mobile2", isRotated: false } }}>
  {@render shell(false, false, true, true)}
</Story>

<Story name="With Footer" asChild parameters={{ layout: "fullscreen" }}>
  {@render shell(true)}
</Story>

<Story name="With Fragment Navigation" asChild parameters={{ layout: "fullscreen" }}>
  {@render shell(true, true)}
</Story>

<Story name="Footer Interaction Test" tags={["!dev", "!autodocs"]} asChild parameters={{ layout: "fullscreen" }} play={async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const footer = canvasElement.querySelector<HTMLElement>('[data-slot="admin-shell-footer"]')!;
  const scrollArea = canvasElement.querySelector<HTMLElement>('[data-slot="app-shell-workspace"]')!;
  await expect(scrollArea.contains(footer)).toBe(false);
  const footerTop = footer.getBoundingClientRect().top;
  scrollArea.scrollTop = scrollArea.scrollHeight;
  await expect(scrollArea.scrollTop).toBeGreaterThan(0);
  await expect(footer.getBoundingClientRect().top).toBe(footerTop);
  await expect(scrollArea.getBoundingClientRect().bottom).toBeLessThanOrEqual(footerTop);
  await userEvent.click(canvasElement.querySelector<HTMLElement>('[data-slot="sidebar-trigger"]')!);
  await expect(footer).toBeVisible();
  const support = canvas.getByRole("link", { name: "サポート" });
  support.focus();
  await userEvent.tab();
  await expect(canvas.getByRole("link", { name: "利用規約" })).toHaveFocus();
}}>
  {@render shell(true)}
</Story>
