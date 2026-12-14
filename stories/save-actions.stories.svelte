<script module lang="ts">
import { defineMeta } from "@storybook/addon-svelte-csf";
import { FormActions, SaveBar, SaveStatus } from "@mutsuna/ui/save-actions";
import SaveDemo from "./save-demo.svelte";

const { Story } = defineMeta({
  title: "Components/Forms/Save Actions",
  component: SaveBar,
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
