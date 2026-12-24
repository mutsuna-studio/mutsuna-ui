<script lang="ts">
  import { Switch } from "@mutsuna/ui/switch";
  import { Checkbox } from "@mutsuna/ui/checkbox";
  let saving = $state(false);
  let attempts = $state(0);
  function startSaving() {
    attempts++;
    saving = true;
  }
import RadioProbe from "./RadioProbe.svelte";
  import { SaveBar, UnsavedChangesDialog } from "@mutsuna/ui/save-actions";
  let showSave = $state(true);
  let discardOpen = $state(false);
  let result = $state("dirty" as "dirty" | "saved" | "idle");
  let saveProbe = $state<HTMLFormElement>();
import MotionProbe from "./MotionProbe.svelte";
import SortableListTouchProbe from "./SortableListTouchProbe.svelte";
  import RoundedScrollbarProbe from "./RoundedScrollbarProbe.svelte";
  import TopBarProbe from "./TopBarProbe.svelte";
import FloatingToolsProbe from "./FloatingToolsProbe.svelte";
  let stickyVisible = $state(true);
  import { StickyNote } from "@mutsuna/ui/sticky-note";
  import { EditableText } from "@mutsuna/ui/editable-text";
  let editableNote = $state("一行目\n二行目");
  import ChatMessageProbe from "./ChatMessageProbe.svelte";
  import { normalizeNumericInput } from "@mutsuna/ui/rolling-text/numeric-input.js";
  import { getCalendarDayColorClass } from "@mutsuna/ui/calendar/calendar-day-color.js";
  import MarkdownLifecycle from "./MarkdownLifecycle.svelte";
  import { SortableList } from "@mutsuna/ui/sortable-list";
  import SortableListInputProbe from "./SortableListInputProbe.svelte";
  let sortableItems = $state([{ id: "a" }, { id: "fixed", locked: true }, { id: "b" }, { id: "c" }]);
  import { Select } from "@mutsuna/ui/select";
  import { Calendar } from "@mutsuna/ui/calendar";
  import { MarkdownTextEditor } from "@mutsuna/ui/markdown";
  let selection = $state("");
  let freeSelection = $state("Original");
  let selectionChanges = $state(0);
  const options = [{ value: "a", label: "Alpha" }, { value: "b", label: "Blocked", disabled: true }, { value: "c", label: "Charlie" }];
  import { RangeCalendar } from "@mutsuna/ui/range-calendar";
  import { parseDate } from "@internationalized/date";
  import { FilterSelect } from "@mutsuna/ui/filter-select";
  import { Button } from "@mutsuna/ui/button";
  import { Input } from "@mutsuna/ui/input";
  import { Progress } from "@mutsuna/ui/progress";
  import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@mutsuna/ui/dialog";

  import { CodeEditor, CodeDiff, type CodeDiffMode, type CodeEditorLanguage } from "@mutsuna/ui/code-editor";
  let diffMode = $state<CodeDiffMode>("split");
  let baseline = $state("const before = 1;");
  let diffLanguage = $state<CodeEditorLanguage>("javascript");
  let modified = $state("after");
  let diffLocked = $state(false);
  let diffEdits = $state(0);
  let code = $state("initial");
  let edits = $state(0);
  let locked = $state(false);
  import * as ResponsiveDialog from "@mutsuna/ui/responsive-dialog";
  let dynamicDialogMounted = $state(false);
  let dynamicDialogOpen = $state(false);
  let count = $state(0);
  let name = $state("");
</script>
<span hidden data-legacy-contract data-numeric={normalizeNumericInput("２０２９", 4)} data-accent={Boolean(getCalendarDayColorClass(parseDate("2026-10-04")))}></span>

{#if stickyVisible}<StickyNote title="汎用付箋" triggerLabel="汎用付箋を開く" value="Astroでも使える付箋" triggerPosition={{ x: 100, y: 300 }} />{/if}
<Button onclick={() => stickyVisible = false}>Unmount generic note</Button>

<TopBarProbe />
<FloatingToolsProbe />

<div id="editable-text-probe"><EditableText bind:value={editableNote} multiline class="text-xl leading-9 font-semibold px-3 py-2" aria-label="Editable note" /></div>

<div class="grid max-w-sm gap-4">
  <Button id="counter" onclick={() => count += 1}>Count: {count}</Button>
  <Progress aria-label="Astro upload progress" value={count === 0 ? null : count} max={4} />
  <Button disabled>Disabled</Button>
  <Input id="name" aria-label="Name" bind:value={name} />
  <output id="name-preview" aria-live="polite">Hello {name}</output>
  <Dialog>
    <DialogTrigger>
      {#snippet child({ props })}<Button {...props}>Open dialog</Button>{/snippet}
    </DialogTrigger>
    <DialogContent>
      <DialogHeader><DialogTitle>Astro dialog</DialogTitle></DialogHeader>
      <DialogBody><p>Hydrated Svelte island</p><Select searchable {options} ariaLabel="Dialog select" /></DialogBody>
    </DialogContent>
  </Dialog>
</div>

<CodeEditor bind:value={code} onchange={() => edits++} readonly={locked} aria-label="Code" language="javascript" />
<span id="code-edits">{edits}</span>
<span id="code-value">{code}</span>
<Button onclick={() => code = "external"}>Replace code</Button>
<Button onclick={() => locked = !locked}>Toggle readonly</Button>
<CodeEditor value="disabled" disabled aria-label="Disabled code" />

<CodeDiff language={diffLanguage} original={baseline} bind:value={modified} bind:mode={diffMode} readonly={diffLocked} onchange={() => diffEdits++} aria-label="Diff" originalLabel="Original" modifiedLabel="Modified" />
<span id="diff-mode">{diffMode}</span><span id="diff-value">{modified}</span><span id="diff-edits">{diffEdits}</span>
<Button onclick={() => diffMode = diffMode === "split" ? "unified" : "split"}>Switch diff</Button>
<Button onclick={() => diffLocked = !diffLocked}>Lock diff</Button>
<Button onclick={() => { baseline = "baseline"; modified = "replacement"; }}>Replace diff</Button>

<Button onclick={() => diffLanguage = diffLanguage === "text" ? "javascript" : "text"}>Toggle diff language</Button>

<FilterSelect searchable label="担当者" ariaLabel="Astro multi filter" options={[{ value: "alpha", label: "Alpha" }, { value: "beta", label: "Beta" }]} />

<RangeCalendar scrollable aria-label="Astro date range" placeholder={parseDate("2026-06-01")} />

<div id="select-container" style="width:300px"><Select searchable {options} ariaLabel="Astro select" class="w-full" bind:value={selection} /></div>
<Select searchable freeText {options} ariaLabel="Astro free text" bind:value={freeSelection} onValueChange={() => selectionChanges++} />
<span id="selection">{selection}</span>
<span id="free-selection">{freeSelection}</span>
<span id="selection-changes">{selectionChanges}</span>
<Calendar type="single" placeholder={parseDate("2026-06-01")} aria-label="Astro single calendar" />
<MarkdownTextEditor id="astro-markdown" label="Astro Markdown" value="Hello" />

<MarkdownLifecycle />
<SortableList animationDuration={0} bind:items={sortableItems} getKey={item => item.id} isLocked={item => Boolean(item.locked)}>
  {#snippet children(item, _index, controls)}
    <button type="button" {...controls.dragHandleProps} disabled={controls.locked}>drag {item.id}</button>
    <button type="button" disabled={!controls.canMoveDown} onclick={controls.moveDown}>{item.id} down</button>
  {/snippet}
</SortableList>

<SortableListInputProbe />
<SortableListTouchProbe />
<MotionProbe />

<Button id="open-dynamic-dialog" onclick={() => { dynamicDialogMounted = true; dynamicDialogOpen = true; }}>動的ダイアログを開く</Button>
{#if dynamicDialogMounted}
  <ResponsiveDialog.Root bind:open={dynamicDialogOpen}>
    <ResponsiveDialog.Content>
      <ResponsiveDialog.Header><ResponsiveDialog.Title>動的な予約作成</ResponsiveDialog.Title></ResponsiveDialog.Header>
      <ResponsiveDialog.Body><p>最初の表示から開いた状態でマウントします。</p></ResponsiveDialog.Body>
      <ResponsiveDialog.Footer><ResponsiveDialog.Close>閉じる</ResponsiveDialog.Close></ResponsiveDialog.Footer>
    </ResponsiveDialog.Content>
  </ResponsiveDialog.Root>
{/if}

<ChatMessageProbe />

<RoundedScrollbarProbe />

<form id="save-probe" bind:this={saveProbe} onsubmit={(event) => {
  event.preventDefault();
  result = "saved";
}}>
  {#if showSave}
    <SaveBar state={result} ondiscard={() => discardOpen = true} />
  {/if}
  <button type="button" id="toggle-save" onclick={() => showSave = !showSave}>Toggle save bar</button>
</form>
<UnsavedChangesDialog bind:open={discardOpen} ondiscard={() => result = "idle"}
  returnFocus={() => saveProbe?.querySelector("button") ?? null} />

<RadioProbe />

<div id="saving-controls" data-attempts={attempts}>
  <Switch aria-label="Save switch" loading={saving} onCheckedChange={startSaving} />
  <Checkbox aria-label="Save checkbox" loading={saving} onCheckedChange={startSaving} />
  <Button loading={saving} onclick={startSaving}>Save button</Button>
  <Button loading={saving} href="#saving-controls" onclick={startSaving}>Save link</Button>
  <button type="button" onclick={() => saving = false}>Finish saving</button>
</div>
