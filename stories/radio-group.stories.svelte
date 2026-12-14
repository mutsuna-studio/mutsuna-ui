<script module lang="ts">
import { defineMeta } from "@storybook/addon-svelte-csf";
import * as RadioGroup from "@mutsuna/ui/radio-group";

const { Story } = defineMeta({
  title: "Components/Inputs/Radio Group",
  component: RadioGroup.Root,
  tags: ["autodocs"],
});
</script>

<script lang="ts">
let density = $state("standard");
let delivery = $state("daily");
const options = [
  { value: "instant", title: "すぐに通知", description: "更新があるたびにメールを受け取ります。" },
  { value: "daily", title: "1日分をまとめて通知", description: "前日の更新を毎朝9時に受け取ります。" },
  { value: "off", title: "通知しない", description: "更新内容はアプリ内で確認できます。" },
];
</script>

<Story name="States" asChild>
  <div class="mx-auto grid max-w-lg gap-6 py-3 text-sm">
    <RadioGroup.Root name="density" orientation="horizontal" bind:value={density}>
      <legend class="mb-2 font-semibold">一覧の表示間隔</legend>
      {#each [["compact", "狭い"], ["standard", "標準"], ["wide", "広い"]] as option (option[0])}
        <RadioGroup.Item value={option[0]} label={option[1]} />
      {/each}
    </RadioGroup.Root>
    <RadioGroup.Root name="delivery" bind:value={delivery} class="gap-2">
      <legend class="mb-3 font-semibold">メール通知</legend>
      {#each options as option (option.value)}
        <label class="flex cursor-pointer items-start gap-3 rounded-xl border p-4 hover:bg-muted/50 has-checked:border-primary has-checked:bg-primary/5">
          <RadioGroup.Item value={option.value} class="mt-0.5" />
          <span class="grid min-w-0 gap-1">
            <span class="font-medium">{option.title}</span>
            <span class="text-xs leading-5 text-muted-foreground">{option.description}</span>
          </span>
        </label>
      {/each}
    </RadioGroup.Root>
    <div>
      <RadioGroup.Root name="access" value="read" orientation="horizontal" disabled>
        <legend class="font-semibold">編集権限</legend>
        <RadioGroup.Item value="read" label="閲覧のみ" />
        <RadioGroup.Item value="write" label="編集可" />
      </RadioGroup.Root>
      <p class="text-xs text-muted-foreground">変更できるのは管理者のみです。</p>
    </div>
  </div>
</Story>
