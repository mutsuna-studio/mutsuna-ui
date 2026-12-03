<script module lang="ts">
  import { defineMeta } from "@storybook/addon-svelte-csf";
  import { Progress, type ProgressProps } from "@mutsuna/ui/progress";

  const { Story } = defineMeta({
    title: "Components/Feedback/Progress",
    component: Progress,
    tags: ["autodocs"],
    parameters: { controls: { include: ["value", "max"] } },
    args: { value: 65, max: 100 },
    argTypes: {
      value: { control: { type: "number", min: 0 }, description: "未指定または null のときは進捗不明" },
      max: { control: { type: "number", min: 1 } },
    },
    render: template,
  });
</script>

{#snippet template({ value, max = 100 }: ProgressProps)}
  {@const upload = "ファイルをアップロード"}
  {@const trackMax = max > 0 && Number.isFinite(max) ? max : 100}
  {@const percent = value != null && Number.isFinite(value)
    ? Math.round((Math.min(trackMax, Math.max(0, value)) / trackMax) * 100)
    : null}
  <section class="grid max-w-xl gap-4" aria-label="プログレスバー">
    <div class="grid gap-1">
      <h2 class="text-lg font-semibold">プログレスバー</h2>
      <p class="text-muted-foreground text-sm">処理がどこまで進んだかを、バーの長さで伝えます。</p>
    </div>
    <div class="bg-card text-card-foreground grid gap-5 rounded-xl border p-4 sm:p-5">
      <div class="grid gap-2">
        <div class="flex items-baseline justify-between gap-3 text-sm">
          <span class="font-medium">{upload}</span>
          <span class="text-muted-foreground shrink-0 tabular-nums">{percent === null ? "準備中" : `${percent}%`}</span>
        </div>
        <Progress aria-label={upload} {value} {max} />
      </div>
      <div class="border-border grid gap-4 border-t pt-4">
        {#each [
          { label: "開始直後", status: "0%", value: 0 },
          { label: "完了", status: "100%", value: 100 },
          { label: "進捗不明", status: "準備中", value: null },
          { label: "太め（12px）", status: "65%", value: 65, class: "h-3" },
        ] as example (example.label)}
          <div class="grid gap-2">
            <div class="flex items-baseline justify-between gap-3 text-sm">
              <span>{example.label}</span>
              <span class="text-muted-foreground shrink-0 tabular-nums">{example.status}</span>
            </div>
            <Progress aria-label={example.label} value={example.value} class={example.class} />
          </div>
        {/each}
      </div>
    </div>
  </section>
{/snippet}

<Story name="States" />
