<script module lang="ts">
import { expect, waitFor } from "storybook/test";
import { defineMeta } from "@storybook/addon-svelte-csf";
import { FormActions, SaveBar, SaveStatus } from "@mutsuna/ui/save-actions";
import SaveDemo from "./save-demo.svelte";

// The a11y audit runs after component-level afterEach. Measure contrast after the entry transition.
async function waitForSaveBar({ canvasElement }: { canvasElement: HTMLElement }) {
  await waitFor(() => {
    const bar = canvasElement.querySelector('[data-slot="save-bar"]');
    expect(bar).toBeVisible();
    expect(getComputedStyle(bar!).opacity).toBe("1");
  });
}

const { Story } = defineMeta({
  title: "Components/Forms/Save Actions",
  component: SaveBar,
  afterEach: waitForSaveBar,
  tags: ["autodocs"],
});
</script>

<Story name="Edit and discard" asChild>
  <SaveDemo />
</Story>

<Story name="States" asChild>
  <div class="mx-auto grid max-w-xl gap-6">
    <section class="divide-y rounded-lg border text-sm">
      <div class="flex items-center justify-between gap-3 px-4 py-3">
        <span>下書き</span>
        <SaveStatus state="saved" />
      </div>
      <div class="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <span>表示設定</span>
        <FormActions state="saving" />
      </div>
      <FormActions class="px-4 py-3" state="conflict" />
    </section>
    <SaveDemo failFirst />
  </div>
</Story>
