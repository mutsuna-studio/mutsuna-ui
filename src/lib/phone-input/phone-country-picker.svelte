<script lang="ts">
import CheckIcon from "@lucide/svelte/icons/check";
import ChevronDownIcon from "@lucide/svelte/icons/chevron-down";
import SearchIcon from "@lucide/svelte/icons/search";
import { tick } from "svelte";
import { Input } from "../input/index.js";
import { Popover, PopoverContent, PopoverTrigger } from "../popover/index.js";
import { selectTriggerClass } from "../select/trigger-style.js";
import { cn } from "../utils.js";
import { filterPhoneCountries, type PhoneCountry, type PhoneCountryOption } from "./phone-number.js";
import CountryFlag from "./phone-country-flag.svelte";

let {
  options,
  selected,
  label,
  searchLabel,
  emptyLabel,
  floatingLabel = false,
  onSelect,
  onAdvance,
}: {
  options: readonly PhoneCountryOption[];
  selected?: PhoneCountryOption;
  label: string;
  searchLabel: string;
  emptyLabel: string;
  floatingLabel?: boolean;
  onSelect: (country: PhoneCountry) => void;
  onAdvance: () => void;
} = $props();

const uid = $props.id();
const listId = uid + "-countries";
const triggerLabel = $derived(selected ? label + " " + selected.name + " " + selected.code : label);
let open = $state(false);
let query = $state("");
let activeIndex = $state(-1);
let optionsList = $state<HTMLDivElement | null>(null);
let trigger = $state<HTMLButtonElement | null>(null);
let focusOnClose: "natural" | "next" | "trigger" | "outside" = "natural";

const results = $derived(filterPhoneCountries(options, query, selected?.country));
const highlighted = $derived(results[activeIndex]);

function resultId(country: PhoneCountry) {
  return uid + "-" + country;
}

function choose(country: PhoneCountry) {
  onSelect(country);
  open = false;
}

function updateQuery(event: Event & { currentTarget: HTMLInputElement }) {
  query = event.currentTarget.value;
  activeIndex = query.trim() && results.length ? 0 : -1;
  if (optionsList) optionsList.scrollTop = 0;
}

function setActive(index: number) {
  activeIndex = index;
  const option = results[index];
  if (option) {
    void tick().then(() => {
      const list = optionsList;
      const item = list?.ownerDocument.getElementById(resultId(option.country));
      if (!list || !item || !list.contains(item)) return;
      const listRect = list.getBoundingClientRect();
      const itemRect = item.getBoundingClientRect();
      if (itemRect.top < listRect.top) list.scrollTop += itemRect.top - listRect.top;
      else if (itemRect.bottom > listRect.bottom) list.scrollTop += itemRect.bottom - listRect.bottom;
    });
  }
}

function onSearchKeydown(event: KeyboardEvent) {
  if (event.isComposing || event.keyCode === 229) return;
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    if (!results.length) return;
    const forward = event.key === "ArrowDown";
    const next = activeIndex < 0 ? (forward ? 0 : results.length - 1) : activeIndex + (forward ? 1 : -1);
    setActive((next + results.length) % results.length);
  } else if (event.key === "Enter") {
    event.preventDefault();
    if (highlighted) choose(highlighted.country);
  } else if (event.key === "Tab") {
    event.preventDefault();
    focusOnClose = event.shiftKey ? "trigger" : "next";
    open = false;
  }
}
</script>

<Popover bind:open onOpenChange={(nextOpen) => {
  if (nextOpen) {
    query = "";
    activeIndex = -1;
    focusOnClose = "natural";
  }
}}>
  <PopoverTrigger bind:ref={trigger} data-slot="select-trigger" data-size="default" data-placeholder={selected ? undefined : ""}
    aria-label={triggerLabel}
    class={cn(selectTriggerClass, "w-[var(--phone-prefix-width)] shrink-0 gap-1 px-1.5 data-open:border-ring", floatingLabel && "data-[size=default]:h-10")}>
    {#if selected}
      <span class="flex min-w-0 items-center gap-1" aria-hidden="true">
        <CountryFlag country={selected.country} />
        <span class="tabular-nums" dir="ltr">{selected.code}</span>
      </span>
    {:else}
      <span class="min-w-0 truncate" aria-hidden="true">{label}</span>
    {/if}
    <ChevronDownIcon class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
  </PopoverTrigger>
  <PopoverContent align="start" collisionPadding={8} aria-label={label} trapFocus={false}
    class="max-h-[min(21rem,var(--bits-popover-content-available-height,100dvh))] w-72 max-w-[min(calc(100vw-1rem),var(--bits-popover-content-available-width,100vw))] gap-1 overflow-hidden p-1.5 motion-reduce:animate-none"
    onInteractOutside={(event) => {
      if (!(event.target instanceof Node) || !trigger?.contains(event.target)) focusOnClose = "outside";
    }}
    onCloseAutoFocus={(event) => {
      const restore = focusOnClose;
      focusOnClose = "natural";
      if (restore === "outside") {
        event.preventDefault();
      } else if (restore === "next" || restore === "trigger") {
        event.preventDefault();
        if (restore === "next") onAdvance();
        else trigger?.focus();
      }
    }}>
    <div class="relative shrink-0">
      <SearchIcon class="pointer-events-none absolute start-2.5 top-1/2 z-10 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <Input type="text" role="combobox" autocomplete="off" autocapitalize="none"
        spellcheck={false} aria-label={searchLabel} placeholder={searchLabel} aria-autocomplete="list"
        aria-controls={listId} aria-expanded={open}
        aria-activedescendant={highlighted ? resultId(highlighted.country) : undefined}
        value={query} oninput={updateQuery} onkeydown={onSearchKeydown} class="h-9 ps-8" />
    </div>
    <div bind:this={optionsList} id={listId} role="listbox" aria-label={label}
      class="min-h-0 overflow-y-auto overscroll-contain">
      {#each results as option, index (option.country)}
        <button type="button" role="option" id={resultId(option.country)} aria-selected={option.country === selected?.country}
          data-highlighted={index === activeIndex ? "" : undefined} tabindex="-1"
          class="flex min-h-9 w-full min-w-0 items-center gap-2 rounded-md px-2 py-1.5 text-start data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground hover:bg-accent hover:text-accent-foreground [@media(pointer:coarse)]:min-h-11"
          onpointerdown={(event) => { if (event.pointerType === "mouse") event.preventDefault(); }}
          onclick={() => choose(option.country)}>
          <CountryFlag country={option.country} lazy />
          <span class="min-w-0 flex-1">
            <span class="block break-words leading-tight">{option.name}</span>
            {#if option.englishName}
              <span class="block break-words text-xs leading-tight text-muted-foreground">{option.englishName}</span>
            {/if}
          </span>
          <span class="shrink-0 text-xs tabular-nums" dir="ltr">{option.code}</span>
          <span class="flex size-3.5 shrink-0 items-center justify-center" aria-hidden="true">
            {#if option.country === selected?.country}<CheckIcon class="size-3.5" />{/if}
          </span>
        </button>
      {/each}
    </div>
    <p class="text-muted-foreground px-2 py-2 empty:hidden" role="status">{results.length ? "" : emptyLabel}</p>
  </PopoverContent>
</Popover>
