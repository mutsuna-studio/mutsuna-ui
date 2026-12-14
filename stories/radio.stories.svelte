<script module lang="ts">
import { defineMeta } from "@storybook/addon-svelte-csf";
import { Radio } from "@mutsuna/ui/radio";
import { Button } from "@mutsuna/ui/button";

const { Story } = defineMeta({
  title: "Components/Inputs/Radio",
  component: Radio,
  tags: ["autodocs"],
});
</script>

<script lang="ts">
let format = $state<string>();
let submitted = $state("");
</script>

<Story name="Form" asChild>
  <form class="mx-auto grid max-w-sm gap-4 py-4 text-sm"
    onreset={() => submitted = ""}
    onsubmit={event => {
      event.preventDefault();
      submitted = String(new FormData(event.currentTarget).get("format"));
    }}>
    <fieldset>
      <legend class="mb-1 font-semibold">出力形式（必須）</legend>
      {#each ["CSV", "PDF"] as value (value)}
        <Radio name="format" {value} label={value} required bind:group={format} />
      {/each}
    </fieldset>
    <div class="flex gap-2">
      <Button type="submit">形式を確定</Button>
      <Button type="reset" variant="outline">リセット</Button>
    </div>
    <output>{submitted ? "確定した形式は " + submitted + " です。" : ""}</output>
  </form>
</Story>
