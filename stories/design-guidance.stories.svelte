<script module lang="ts">
import { defineMeta } from "@storybook/addon-svelte-csf";
import { CustomerAvatar } from "@mutsuna/ui/avatar";
import { Badge } from "@mutsuna/ui/badge";
import { Button } from "@mutsuna/ui/button";
import { Card } from "@mutsuna/ui/card";
import { Input } from "@mutsuna/ui/input";
import { Label } from "@mutsuna/ui/label";
import * as Table from "@mutsuna/ui/table";
import type { Snippet } from "svelte";

const { Story } = defineMeta({
  title: "Guides/Design Guidance",
  parameters: { controls: { disable: true } },
});

const people = [
  { id: "guide-aoi", name: "青木 葵", state: "有効", date: "12/04", iso: "2026-12-04" },
  { id: "guide-ren", name: "高橋 蓮", state: "確認中", date: "12/02", iso: "2026-12-02" },
  { id: "guide-nagi", name: "小川 凪", state: "未確認", date: "11/28", iso: "2026-11-28" },
];
const person = people[0]!;
const booking = {
  id: "BK-04128",
  status: "確定",
  guest: { id: "guide-haruka", name: "森川 遥" },
  room: "会議室 A",
  attendees: 4,
  email: "haruka@example.com",
};
const fields = [
  { name: "email", label: "メールアドレス", type: "email", value: "aoi@example.com", hint: "確認のお知らせに使います。" },
  { name: "tel", label: "電話番号", type: "tel", value: "000-0000-0000" },
  { name: "nickname", label: "表示名", type: "text", value: person.name },
] as const;
</script>

<script lang="ts">
const instanceId = $props.id();
let saved = $state<Record<string, boolean>>({});
let bookingActions = $state<Record<string, string>>({});
</script>

{#snippet comparison(number: string, title: string, intro: string, goodNote: string, badNote: string, example: Snippet<[boolean]>)}
  <article class="mx-auto max-w-6xl space-y-6 rounded-2xl bg-muted/45 p-4 text-foreground sm:p-7" data-design-comparison>
    <header class="space-y-2">
      <p class="text-xs font-semibold tracking-wider text-muted-foreground">Mutsuna UI デザインガイド / {number}</p>
      <h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
      <p class="max-w-prose text-sm leading-relaxed text-muted-foreground">{intro}</p>
    </header>
    <div class="grid items-start gap-5 [grid-template-columns:repeat(auto-fit,minmax(min(100%,24rem),1fr))]">
      {#each [true, false] as good (good)}
        <section class="grid min-w-0 gap-3" aria-label={good ? "良い例" : "避けたい例"}>
          <div class="space-y-2">
            <h2 class="text-base font-semibold">
              <Badge variant={good ? "default" : "outline"}>{good ? "良い例" : "避けたい例"}</Badge>
            </h2>
            <p class="text-sm leading-relaxed text-muted-foreground">{good ? goodNote : badNote}</p>
          </div>
          <Card class="min-w-0 gap-0 p-4 sm:p-5">
            {@render example(good)}
          </Card>
        </section>
      {/each}
    </div>
  </article>
{/snippet}

{#snippet bookingStatus()}
  <Badge variant="secondary"><span class="sr-only">予約状態：</span>{booking.status}</Badge>
{/snippet}

{#snippet detail(good: boolean)}
  {@const variant = good ? "recommended" : "avoid"}
  <div class="grid gap-4">
    <header class="grid justify-items-start gap-2" data-booking-header>
      {#if good}
        <Button type="button" size="sm" variant="ghost"
          onclick={() => { bookingActions[variant] = "「予約一覧へ戻る」を選択しました。"; }}>予約一覧へ戻る</Button>
      {/if}
      <h3 class="text-lg font-semibold">予約詳細</h3>
      <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
        <p class="text-xs text-muted-foreground">予約番号 <span class="font-medium text-foreground">{booking.id}</span></p>
        {#if good}{@render bookingStatus()}{/if}
      </div>
    </header>
    <dl class="grid grid-cols-2 gap-3 border-t pt-4">
      <div class="col-span-2 grid gap-1">
        <dt class="text-xs text-muted-foreground">予約日時</dt>
        <dd class="grid gap-0.5">
          <time datetime="2026-12-12T15:30:00" class="font-medium">2026年12月12日（土）</time>
          <span class="text-2xl font-semibold tabular-nums">15:30–16:30</span>
        </dd>
      </div>
      <div class="grid content-start gap-1">
        <dt class="text-xs text-muted-foreground">場所</dt>
        <dd class="font-medium" data-booking-room>{booking.room}</dd>
      </div>
      <div class="grid content-start gap-1">
        <dt class="text-xs text-muted-foreground">人数</dt>
        <dd class={good ? "font-medium tabular-nums" : "text-3xl leading-none font-semibold tabular-nums"} data-booking-attendees>
          {booking.attendees}<span class={good ? undefined : "ms-1 text-xs font-normal"}>名</span>
        </dd>
      </div>
    </dl>
    <div class="space-y-1.5 rounded-lg border-s-2 border-warning bg-muted/50 p-3">
      <h4 class="font-semibold">来店前の注意事項</h4>
      <p class="leading-relaxed">開始10分前に受付へ。車いすで来場される方が1名いるため、通路を確保してください。</p>
    </div>
    <div class="grid gap-2" data-booking-guest>
      <h4 class="text-xs font-medium text-muted-foreground">予約者・連絡先</h4>
      <div class="flex flex-wrap items-center gap-2">
        <CustomerAvatar id={booking.guest.id} name={booking.guest.name} size="sm" />
        <p class="font-medium">{booking.guest.name}</p>
        {#if !good}{@render bookingStatus()}{/if}
      </div>
      <p class="text-muted-foreground [overflow-wrap:anywhere]">{booking.email}</p>
    </div>
    <footer class="border-t pt-3">
      <div class="flex flex-wrap justify-end gap-2">
        {#if !good}
          <Button type="button" size="sm" variant="outline"
            onclick={() => { bookingActions[variant] = "「予約一覧へ戻る」を選択しました。"; }}>予約一覧へ戻る</Button>
        {/if}
        <Button type="button" size="sm"
          onclick={() => { bookingActions[variant] = "「予約内容を編集」を選択しました。"; }}>予約内容を編集</Button>
      </div>
      <p role="status" class="mt-2 min-h-4 text-end text-xs text-muted-foreground">{bookingActions[variant] ?? ""}</p>
    </footer>
  </div>
{/snippet}

{#snippet formField(field: (typeof fields)[number], prefix: string, good: boolean)}
  {@const id = `${prefix}-${field.name}`}
  {@const hint = "hint" in field ? field.hint : undefined}
  <div class={good ? "grid gap-1.5" : "grid gap-4 rounded-lg border-2 border-foreground/30 p-2.5"}>
    <Label for={id}>{field.label}</Label>
    <Input {id} name={field.name} type={field.type} defaultValue={field.value} autocomplete={field.name} aria-describedby={hint ? `${id}-hint` : undefined} class="min-h-12 text-base md:text-base" />
    {#if hint}<p id={`${id}-hint`} class="text-xs text-muted-foreground">{hint}</p>{/if}
  </div>
{/snippet}

{#snippet form(good: boolean)}
  {@const prefix = `${instanceId}-form-${good ? "good" : "bad"}`}
  <form aria-labelledby={`${prefix}-title`} class={good ? "grid gap-5" : "grid gap-2"}
    onsubmit={(event) => { event.preventDefault(); saved[prefix] = true; }}
    oninput={() => { saved[prefix] = false; }}
    onreset={() => { saved[prefix] = false; }}
  >
    <h3 id={`${prefix}-title`} class="text-base font-semibold">
      プロフィール設定<span class="sr-only">（{good ? "良い例" : "避けたい例"}）</span>
    </h3>
    <fieldset class="min-w-0">
      <legend class={good ? "mb-2 text-sm font-semibold" : "mb-2 text-sm font-medium"}>連絡先</legend>
      <div class={good ? "grid gap-4" : "grid gap-2"}>
        {@render formField(fields[0], prefix, good)}
        {@render formField(fields[1], prefix, good)}
      </div>
    </fieldset>
    <fieldset class={good ? "min-w-0 border-t" : "min-w-0"}>
      <legend class={good ? "mb-2 pe-2 text-sm font-semibold" : "mb-2 text-sm font-medium"}>表示設定</legend>
      {@render formField(fields[2], prefix, good)}
    </fieldset>
    <div>
      <div class={good ? "flex flex-wrap items-center justify-end gap-2 border-t pt-4" : "grid grid-cols-2 gap-2"}>
        <Button type="reset" variant={good ? "outline" : "default"} class="min-h-12">リセット</Button>
        <Button type="submit" class="min-h-12">設定を保存</Button>
      </div>
      <p role="status" class="mt-2 min-h-4 text-xs text-muted-foreground">{saved[prefix] ? "デモのため送信は行いません。" : ""}</p>
    </div>
  </form>
{/snippet}

{#snippet list(good: boolean)}
  <div class="min-w-0 space-y-3">
    <div class="flex items-baseline justify-between gap-2">
      <h3 class="text-base font-semibold">連絡先一覧</h3>
      <p class={good ? "text-xs text-muted-foreground" : "text-sm font-semibold"}>3件</p>
    </div>
    <Table.Root class={good ? "table-fixed" : "table-fixed outline outline-2 -outline-offset-2 outline-foreground/30"}>
      <Table.Caption class="sr-only">連絡先の名前、状態、更新日</Table.Caption>
      <Table.Header class={good ? "bg-muted/50" : "bg-muted"}>
        <Table.Row>
          <Table.Head scope="col" class="w-1/2 whitespace-normal">名前</Table.Head>
          <Table.Head scope="col" class="w-[26%] px-1">状態</Table.Head>
          <Table.Head scope="col" class={good ? "text-end" : "text-center"}>更新日</Table.Head>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {#each people as item, index (item.id)}
          <Table.Row class={good ? "" : "border-b-2 border-foreground/30"}>
            <Table.Head scope="row" class="h-auto whitespace-normal p-2">
              <div class={good ? "flex items-center gap-2" : index === 1 ? "grid justify-items-center gap-1 text-center" : "flex items-center gap-2 font-bold"}>
                <CustomerAvatar id={item.id} name={item.name} size="sm" />
                <span class="[overflow-wrap:anywhere]">{item.name}</span>
              </div>
            </Table.Head>
            <Table.Cell class={good ? "px-1" : index === 1 ? "px-1 text-end" : "px-1 text-center"}>
              <Badge class="px-1.5" variant={good ? item.state === "有効" ? "secondary" : "outline" : "default"}>{item.state}</Badge>
            </Table.Cell>
            <Table.Cell class={good ? "text-end text-muted-foreground tabular-nums" : index === 1 ? "text-end font-semibold" : "font-semibold"}>
              <time datetime={item.iso}>{item.date}</time>
            </Table.Cell>
          </Table.Row>
        {/each}
      </Table.Body>
    </Table.Root>
  </div>
{/snippet}

<Story name="Detail" asChild>
  {@render comparison("01", "予約詳細 — 状態と値を正しく結び付ける", "来店前に日時・人数・注意事項を確認する場面です。同じ予約を、初稿で見つかった問題と修正後の例で見比べます。",
    "確定は予約番号のそばへ。場所と人数を同じ階層にし、戻る操作は冒頭で見つかるようにします。",
    "確定が予約者の状態に見えます。人数だけが強く、戻るには末尾まで進む必要があります。", detail)}
</Story>

<Story name="Form" asChild>
  {@render comparison("02", "フォーム — 入力のまとまりと優先順位", "同じ入力欄を使い、ラベルとの距離、項目間の余白、ボタンの強さを比べます。",
    "項目を目的で分け、ラベル・入力・補足をひとまとまりにします。保存が主要操作です。",
    "枠と余白が一律で、保存もリセットも同じ強さです。次に取る操作が目立ちません。", form)}
</Story>

<Story name="List" asChild>
  {@render comparison("03", "一覧 — 同じ項目を同じ位置で読む", "同じ3件を並べ、列の整列、状態表示の強さ、罫線の違いを比べます。",
    "名前・状態・更新日を列ごとに揃えます。状態は控えめなバッジと文言で伝えます。",
    "行によって配置が変わり、すべての状態と罫線が強く、列を縦に追いにくくなります。", list)}
</Story>
