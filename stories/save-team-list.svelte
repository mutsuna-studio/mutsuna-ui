<script lang="ts">
import { tick } from "svelte";
import Briefcase from "@lucide/svelte/icons/briefcase-business";
import Headset from "@lucide/svelte/icons/headset";
import Code from "@lucide/svelte/icons/code-xml";
import Chart from "@lucide/svelte/icons/chart-no-axes-combined";
import Pencil from "@lucide/svelte/icons/pencil";
import X from "@lucide/svelte/icons/x";
import { Button } from "@mutsuna/ui/button";
import { Input } from "@mutsuna/ui/input";
import { FormActions, SaveStatus } from "@mutsuna/ui/save-actions";

const id = $props.id();
const teams = $state([
  { id: "TM-012", name: "法人営業", count: 12, icon: Briefcase, tone: "bg-sky-500/10 text-sky-700 dark:text-sky-300" },
  { id: "TM-018", name: "カスタマーサポート", count: 8, icon: Headset, tone: "bg-teal-500/10 text-teal-700 dark:text-teal-300" },
  { id: "TM-023", name: "プロダクト開発", count: 16, icon: Code, tone: "bg-violet-500/10 text-violet-700 dark:text-violet-300" },
  { id: "TM-031", name: "経営企画", count: 4, icon: Chart, tone: "bg-amber-500/10 text-amber-700 dark:text-amber-300" },
].map(team => ({ ...team, draft: team.name, editing: false, saving: false, saved: false })));
type Team = typeof teams[number];

async function edit(team: Team, editing: boolean, focus = true) {
  team.draft = team.name;
  team.editing = editing;
  await tick();
  if (focus) document.getElementById(id + team.id + (editing ? "-input" : "-edit"))?.focus({ preventScroll: true });
}

async function save(event: SubmitEvent, team: Team) {
  event.preventDefault();
  const form = event.currentTarget as HTMLFormElement;
  const name = team.draft.trim();
  if (team.saving || !name || name === team.name) return;
  team.saving = true;
  await new Promise(resolve => setTimeout(resolve, 750));
  team.name = name;
  team.saved = true;
  team.saving = false;
  await edit(team, false, form.contains(document.activeElement) || document.activeElement === document.body);
}
</script>

<section class="mx-auto max-w-3xl py-4 text-sm">
  <header class="mb-5 flex items-center gap-3">
    <h1 class="text-xl font-semibold tracking-tight">チーム管理</h1>
    <span class="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">{teams.length}</span>
  </header>
  <div class="overflow-hidden rounded-xl border bg-card text-card-foreground">
    <div class="hidden grid-cols-[1fr_7rem_4rem] items-center border-b bg-muted/50 px-5 py-2.5 text-xs font-medium text-muted-foreground sm:grid">
      <span>チーム名</span><span>メンバー</span><span class="sr-only">操作</span>
    </div>
    <ul class="divide-y">
      {#each teams as team (team.id)}
        {@const name = team.draft.trim()}
        {@const changed = name !== "" && name !== team.name}
        {@const field = id + team.id}
        <li class={["px-3 py-4 sm:px-5", team.editing && "bg-muted/30"]}>
          <div class="grid grid-cols-[1fr_auto] items-center sm:grid-cols-[1fr_7rem_4rem]">
            <div class="flex min-w-0 items-center gap-3">
              <span class={["grid size-9 shrink-0 place-items-center rounded-lg", team.tone]}>
                <team.icon class="size-5" aria-hidden="true" />
              </span>
              <div class="min-w-0">
                <h2 class="font-semibold [overflow-wrap:anywhere]">{team.name}</h2>
                <div class="mt-0.5 text-xs tabular-nums text-muted-foreground">
                  {team.id}<span class="sm:hidden"> · {team.count}名</span>
                </div>
              </div>
            </div>
            <span class="hidden tabular-nums sm:block">{team.count}名</span>
            <div class="flex items-center justify-end gap-2">
              {#if team.editing}
                {#if !changed}
                  <Button type="button" size="icon-sm" variant="ghost" icon={X}
                    aria-label="キャンセル" title="キャンセル" onclick={() => edit(team, false)} />
                {/if}
              {:else}
                {#if team.saved}<SaveStatus state="saved" />{/if}
                <Button id={field + "-edit"} type="button" size="icon-sm" variant="ghost" icon={Pencil}
                  class="text-muted-foreground" aria-label={team.name + "を編集"} title="チーム名を編集"
                  onclick={() => edit(team, true)} />
              {/if}
            </div>
          </div>
          {#if team.editing}
            <form class="mt-4 grid gap-3 sm:ms-12" aria-label={team.name + "を編集"}
              onsubmit={event => save(event, team)}>
              <div class="grid gap-1.5">
                <label class="text-xs font-medium text-muted-foreground" for={field + "-input"}>新しいチーム名</label>
                <Input id={field + "-input"} class="h-9 bg-background focus-visible:bg-background"
                  bind:value={team.draft} required readonly={team.saving}
                  aria-invalid={!name} aria-describedby={!name ? field + "-error" : undefined}
                  onkeydown={event => {
                    if (event.key === "Escape" && !event.isComposing && !team.saving) edit(team, false);
                  }} />
                {#if !name}
                  <span id={field + "-error"} class="text-xs text-destructive">チーム名を入力してください</span>
                {/if}
              </div>
              {#if changed}
                <FormActions state={team.saving ? "saving" : "idle"}
                  discardLabel="キャンセル" ondiscard={() => edit(team, false)} />
              {/if}
            </form>
          {/if}
        </li>
      {/each}
    </ul>
  </div>
</section>
