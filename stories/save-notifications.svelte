<script lang="ts">
import { Toaster, showSuccessToast } from "@mutsuna/ui/sonner";
import Bell from "@lucide/svelte/icons/bell";
import { Switch } from "@mutsuna/ui/switch";
import { SaveBar, SaveStatus, UnsavedChangesDialog } from "@mutsuna/ui/save-actions";

const groups = [
  { title: "タスク", items: ["担当に追加されたとき", "期限の前日", "タスクが完了したとき"] },
  { title: "メッセージ", items: ["自分へのメンション", "参加中のスレッドへの返信", "チームへのお知らせ"] },
  { title: "プロジェクト", items: ["参加メンバーの変更", "進捗ステータスの変更", "マイルストーンの達成"] },
  { title: "ファイル", items: ["共有フォルダへの追加", "ファイルへのコメント", "アクセス権のリクエスト"] },
  { title: "カレンダー", items: ["予定への招待", "予定の変更とキャンセル", "開始10分前のリマインダー"] },
  { title: "承認", items: ["新しい承認依頼", "申請の差し戻し", "承認の完了"] },
  { title: "レポート", items: ["毎朝の活動サマリー", "週次レポート", "月末の集計結果"] },
];
const channels = ["アプリ内", "メール"];
const initial = groups.flatMap(group => group.items.flatMap((_, i) => [true, i === 0]));
let saved = $state([...initial]);
let draft = $state([...initial]);
let changes = $derived(draft.filter((value, i) => value !== saved[i]).length);
let saving = $state(false);
let confirm = $state(false);
let region = $state<HTMLDivElement>();
let lastControl: HTMLElement | null = null;
function restoreFocus() {
  if (!lastControl || !region) return null;
  const rect = lastControl.getBoundingClientRect();
  if (rect.top >= 0 && rect.bottom < region.getBoundingClientRect().top) return lastControl;
  const top = region.getBoundingClientRect().top;
  return Array.from(region.parentElement?.querySelectorAll<HTMLElement>("[role=switch]") ?? [])
    .reverse().find(node => {
      const bounds = node.getBoundingClientRect();
      return bounds.top >= 0 && bounds.bottom < top;
    }) ?? lastControl;
}

function keepVisible(control: HTMLElement) {
  if (!region || !control.matches(":focus-visible")) return;
  if (control.getBoundingClientRect().bottom > region.getBoundingClientRect().top) {
    control.scrollIntoView({ block: "center", behavior: "instant" });
  }
}

async function save() {
  if (saving || !changes) return;
  saving = true;
  const values = [...draft];
  await new Promise(resolve => setTimeout(resolve, 850));
  saved = values;
  saving = false;
  if (!changes) {
    if (document.activeElement === document.body || region?.contains(document.activeElement)) {
      restoreFocus()?.focus({ preventScroll: true });
    }
    showSuccessToast("通知設定を保存しました");
  }
}
</script>

<Toaster position="top-right" />
<div class="mx-auto max-w-3xl pt-3 text-sm">
  <header class="mb-5 flex items-center gap-3">
    <Bell class="size-5" aria-hidden="true" />
    <h1 class="text-xl font-semibold">通知設定</h1>
    {#if !changes && !saving}<SaveStatus class="ms-auto" state="saved" />{/if}
  </header>
  <div class="divide-y rounded-xl border">
    {#each groups as group, g (group.title)}
      <section aria-label={group.title}>
        <div class="grid grid-cols-[1fr_4rem_4rem] items-center bg-muted/50 px-3 py-2 text-center text-xs sm:grid-cols-[1fr_6rem_6rem]">
          <h2 class="text-start text-sm font-semibold">{group.title}</h2>
          {#each channels as channel (channel)}<span class="text-muted-foreground">{channel}</span>{/each}
        </div>
        <div class="divide-y px-3">
          {#each group.items as item, row (item)}
            <div class="grid grid-cols-[1fr_4rem_4rem] items-center py-3 sm:grid-cols-[1fr_6rem_6rem]">
              <span>{item}</span>
              {#each channels as channel, col (channel)}
                <Switch class="scroll-mb-28 justify-self-center" onclick={event => lastControl = event.currentTarget}
                  onfocus={event => keepVisible(event.currentTarget)} aria-label={item + " " + channel}
                  bind:checked={draft[(g * 3 + row) * 2 + col]} />
              {/each}
            </div>
          {/each}
        </div>
      </section>
    {/each}
  </div>
  <div bind:this={region} class="dock" class:active={changes > 0 || saving}>
    {#if changes || saving}
      <SaveBar position="inline" class="w-full max-w-lg shadow-lg" discardLabel="破棄" state={saving ? "saving" : "dirty"}
        message={saving ? undefined : changes + "件の変更"} onsave={save} ondiscard={() => confirm = true} />
    {/if}
  </div>
</div>
<UnsavedChangesDialog bind:open={confirm} title="通知設定の変更を破棄しますか？"
  ondiscard={() => draft = [...saved]}
  returnFocus={() => changes ? region?.querySelector("button") ?? null : restoreFocus()} />

<style>
  .dock {
    position: sticky;
    bottom: max(1rem, env(safe-area-inset-bottom));
    z-index: 10;
    display: grid;
    place-items: center;
    min-height: 4rem;
    margin-top: 1rem;
    pointer-events: none;
  }
  .dock::before {
    content: "";
    position: absolute;
    inset: -2rem -0.75rem calc(-1 * max(1rem, env(safe-area-inset-bottom)));
    z-index: -1;
    background: linear-gradient(transparent, var(--background) 65%);
    opacity: 0;
  }
  .dock.active::before { opacity: 0.96; }
  .dock > :global(*) {
    grid-area: 1 / 1;
    pointer-events: auto;
  }
  @media (prefers-reduced-motion: no-preference) {
    .dock::before {
      transition: opacity var(--motion-duration-content, 200ms) var(--motion-easing-standard, ease);
    }
  }
</style>
