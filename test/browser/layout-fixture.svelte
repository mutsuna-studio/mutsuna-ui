<script lang="ts">
  import { AppShell } from "@mutsuna/ui/app-shell";
  import { Button } from "@mutsuna/ui/button";
  let { padding = "default", gutter = "stable", breadcrumb = false }: {
    padding?: "default" | "none"; gutter?: "stable" | "auto"; breadcrumb?: boolean;
  } = $props();
</script>
<AppShell pageTitle="コンポーネント一覧" contentPadding={padding} contentGutter={gutter} breadcrumb={breadcrumb ? crumbs : undefined}
    workspace={{activeWorkspaceId:"ui",workspaces:[{id:"ui",name:"UIライブラリ"}]}} groups={[]}>
  {#snippet headerActions()}<Button aria-label="ヘルプ" size="icon">?</Button>{/snippet}
  {#snippet children()}<div data-test-content style="height:100%;width:100%;overflow:auto"><div style="height:1400px">スクロールする本文</div></div>{/snippet}
</AppShell>
{#snippet crumbs()}<nav aria-label="パンくず">カタログ</nav>{/snippet}
