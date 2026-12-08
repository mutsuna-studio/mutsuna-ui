<script module lang="ts">
import { defineMeta } from "@storybook/addon-svelte-csf";
import { expect, userEvent, within } from "storybook/test";
import { ScrollbarArea } from "@mutsuna/ui/scrollbar";
import Preview from "./scrollbar-preview.svelte";

const { Story } = defineMeta({
  title: "Foundations/Scrollbar",
  component: ScrollbarArea,
  parameters: { controls: { disable: true }, options: { showPanel: false } },
  tags: ["autodocs"],
});
</script>

<Story name="States" asChild><Preview /></Story>
<Story name="Gutter" asChild><Preview mode="gutter" /></Story>

<Story name="Theme Defaults" asChild>
  <section class="grid max-w-2xl gap-4 sm:grid-cols-2" aria-label="スクロールバーの共通設定">
    {#snippet items()}
      <ul class="grid gap-2 p-3">
        {#each Array.from({ length: 14 }, (_, i) => i + 1) as item (item)}
          <li class="rounded-md border bg-card p-3 text-sm text-card-foreground">項目 {item}</li>
        {/each}
      </ul>
    {/snippet}
    <div class="grid gap-2">
      <h2 class="text-base font-semibold">テーマの既定値</h2>
      <p class="text-sm text-muted-foreground">通常の overflow-auto に適用され、隠す処理は追加しません。</p>
      <!-- svelte-ignore a11y_no_noninteractive_tabindex (the standalone scroll region needs keyboard access) -->
      <div role="region" aria-label="テーマ既定のスクロール" tabindex="0" class="mutsuna-scrollbar-inset h-56 overflow-auto rounded-lg border bg-background">
        {@render items()}
      </div>
    </div>
    <div class="grid gap-2">
      <h2 class="text-base font-semibold">自動で隠す場合</h2>
      <p class="text-sm text-muted-foreground">スクロール中だけ、同じ色と太さで表示します。</p>
      <ScrollbarArea role="region" aria-label="自動で隠れるスクロール" class="h-56 overflow-auto rounded-lg border bg-background">
        {@render items()}
      </ScrollbarArea>
    </div>
  </section>
</Story>

<Story name="Visibility Interaction Test" tags={["!dev", "!autodocs"]} asChild play={async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await expect(canvas.getByText("非表示", { exact: true })).toBeVisible();
  await userEvent.click(canvas.getByRole("button", { name: "スクロールして確認" }));
  await expect(await canvas.findByText("表示中", { exact: true })).toBeVisible();
  await expect(canvas.getByRole("region", { name: "スクロールのサンプル" }).scrollTop).toBeGreaterThan(0);
  await expect(await canvas.findByText("非表示", { exact: true }, { timeout: 2000 })).toBeVisible();
}}><Preview /></Story>

<Story name="Gutter Interaction Test" tags={["!dev", "!autodocs"]} asChild play={async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const sample = canvas.getByRole("region", { name: "スクロールのサンプル" });
  await expect(sample.scrollHeight).toBe(sample.clientHeight);
  await userEvent.click(canvas.getByRole("checkbox", { name: "内容を増やしてスクロールを発生させる" }));
  await expect(sample.scrollHeight).toBeGreaterThan(sample.clientHeight);
  await userEvent.click(canvas.getByRole("button", { name: /次の候補/ }));
  await expect(sample).toHaveClass("mutsuna-scrollbar--both-edges");
  await userEvent.click(canvas.getByRole("button", { name: /次の候補/ }));
  await expect(sample).toHaveClass("mutsuna-scrollbar--auto");
}}><Preview mode="gutter" /></Story>
