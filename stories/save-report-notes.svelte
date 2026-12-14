<script lang="ts">
import { onDestroy } from "svelte";
import FileText from "@lucide/svelte/icons/file-text";
import ChevronRight from "@lucide/svelte/icons/chevron-right";
import RotateCw from "@lucide/svelte/icons/rotate-cw";
import { Button } from "@mutsuna/ui/button";
import { Textarea } from "@mutsuna/ui/textarea";
import { SaveStatus, type SaveState } from "@mutsuna/ui/save-actions";

let { failFirst = false }: { failFirst?: boolean } = $props();
const initial = "初期設定の案内を見直し、次回の説明会で新しい手順を試す。\n来週は、導入後の問い合わせ件数を比較する。\n\n次回までに\n・初期設定ガイドに画面例を追加する\n・説明会の候補日をチームに共有する";
let note = $state(initial);
let saved = initial;
let saveState = $state<SaveState>("saved");
let savedAt = $state("");
let editor = $state<HTMLTextAreaElement | null>(null);
let timer: ReturnType<typeof setTimeout>;
let attempted = false;
let composing = false;

function save(value: string) {
  saveState = "saving";
  timer = setTimeout(() => {
    if (failFirst && !attempted) {
      attempted = true;
      saveState = "error";
      return;
    }
    saved = value;
    savedAt = new Date().toLocaleTimeString("ja-JP", {
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    });
    saveState = "saved";
  }, 800);
}

function update(value: string) {
  clearTimeout(timer);
  if (value === saved) {
    saveState = "saved";
    return;
  }
  if (saveState === "error") return;
  saveState = "dirty";
  if (!composing) timer = setTimeout(() => save(value), 800);
}

function retry() {
  editor?.focus({ preventScroll: true });
  save(note);
}

onDestroy(() => clearTimeout(timer));
</script>

<article class="mx-auto max-w-3xl py-2">
  <header class="flex min-h-10 flex-wrap items-center justify-between gap-2 border-b pb-3 text-sm text-muted-foreground">
    <div class="flex items-center gap-2">
      <FileText class="size-4" aria-hidden="true" />
      <span>導入支援</span>
      <ChevronRight class="size-3.5" aria-hidden="true" />
      <span class="font-medium text-foreground">共有メモ</span>
    </div>
    <div class="flex min-h-7 items-center justify-end gap-2">
      <SaveStatus state={saveState} class="text-xs tabular-nums [&>svg]:size-4"
        message={saveState === "dirty" ? "編集中" : undefined} />
      {#if saveState === "saved" && savedAt}
        <time class="text-xs tabular-nums" datetime={savedAt} title="最終保存時刻">{savedAt}</time>
      {:else if saveState === "error"}
        <Button size="sm" variant="outline" icon={RotateCw} onclick={retry}>再試行</Button>
      {/if}
    </div>
  </header>
  <div class="mx-auto max-w-2xl pt-7 sm:pt-10">
    <h1 class="px-3 text-2xl font-semibold tracking-tight">週次レビュー</h1>
    <Textarea aria-label="共有メモ" placeholder="メモを書く…" bind:ref={editor} bind:value={note}
      class="mt-3 min-h-64 resize-y rounded-md border-transparent px-3 py-2 leading-8 focus-visible:border-ring/50 focus-visible:bg-transparent md:text-base dark:bg-transparent"
      oncompositionstart={event => { composing = true; update(event.currentTarget.value); }}
      oncompositionend={event => { composing = false; update(event.currentTarget.value); }}
      oninput={event => update(event.currentTarget.value)} />
  </div>
</article>
