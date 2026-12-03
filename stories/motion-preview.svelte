<script lang="ts">
import { onMount } from "svelte";
import { Button } from "@mutsuna/ui/button";
import { motionTokens, motionPresets } from "@mutsuna/ui/motion";
import { createMotionController } from "../src/lib/internal/motion/controller.js";
import { animateContentHeight } from "../src/lib/internal/animate-content-height.js";
const motion = createMotionController();
let reduced = $state(false);
let expanded = $state(false);
let box: HTMLDivElement;
onMount(() => motion.mount(value => { reduced = value; }));
function play() {
  motion.cancel();
  motion.animate(box, [{ transform: `translateX(-${motionTokens.distance.navigation}px)`, opacity: 0 }, { transform: "translateX(0)", opacity: 1 }], "navigation");
}
function height(element: HTMLElement) { return { destroy: animateContentHeight(element) }; }
</script>

<section aria-label="共通アニメーション" class="grid max-w-2xl gap-6">
  <div class="grid gap-2">
    <h2 class="text-lg font-semibold">Motion</h2>
    <p class="text-sm text-muted-foreground">時間・加減速・移動量を共通トークンで管理します。端末の「視差効果を減らす」設定に追従します。</p>
    <p role="status" class="text-sm">端末の設定：{reduced ? "動きを減らす" : "通常の動き"}</p>
  </div>
  <div class="grid gap-3 rounded-xl border p-4">
    <div bind:this={box} class="flex min-h-16 items-center rounded-lg bg-muted px-4">ページ切り替えの動き</div>
    <Button variant="outline" class="w-fit" onclick={play}>移動を再生</Button>
  </div>
  <div class="grid gap-3 rounded-xl border p-4">
    <Button variant="outline" class="w-fit" aria-expanded={expanded} onclick={() => { expanded = !expanded; }}>内容の高さを変更</Button>
    <div use:height class="overflow-hidden rounded-lg bg-muted">
      <div class="grid gap-3 p-4">
        <p>内容に合わせて自然な高さへ変わります。</p>
        {#if expanded}<p class="text-sm text-muted-foreground">追加の説明です。途中で操作しても、最新の内容へ追従します。動きを減らす設定では即座に切り替わります。</p>{/if}
      </div>
    </div>
  </div>
  <dl class="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
    {#each Object.entries(motionPresets) as [name, preset]}
      <div class="rounded-lg border p-3"><dt class="font-medium">{name}</dt><dd class="mt-1 text-muted-foreground">{preset.duration}ms</dd></div>
    {/each}
  </dl>
</section>
