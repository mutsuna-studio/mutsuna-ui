<script lang="ts">
import ChevronDownIcon from "@lucide/svelte/icons/chevron-down";
import SearchIcon from "@lucide/svelte/icons/search";
import { onDestroy, onMount, tick, untrack } from "svelte";
import { Select } from "../select/index.js";
import type { HTMLInputAttributes } from "svelte/elements";
import { cn } from "../utils.js";
import { japanesePrefectures } from "./address-format-data.js";
import {
  addressCountryFromLocale, addressFields, applyPostalCandidate, getAddressCountries,
  getAddressLabels, getAddressPlaceholders, getAddressRows, groupAddressRows, normalizeCountryCode, normalizeJapanesePostalCode
} from "./address-format.js";
import type { AddressField, AddressInputProps, AddressSuggestion, AddressValue, PostalAddressCandidate } from "./types.js";

let {
  value = $bindable(), defaultValue, ref = $bindable(null), name, form, id,
  defaultCountry, fixedCountry, hideStaticCountry = false, floatingLabel = true,
  locale = "ja", label, labels, placeholders, required = false, readonly = false,
  disabled = false, errors, autocompleteSection, autocompletePurpose, onValueChange,
  lookupPostalCode, searchAddresses, resolveAddressSuggestion, searchMinLength = 3, searchDelay = 250,
  class: className, ...fieldsetProps
}: AddressInputProps = $props();

const uid = $props.id();
const groupId = $derived(id ?? uid);
const initial = untrack(() => ({ ...(defaultValue ?? value) }));
const address = $derived(value ?? defaultValue ?? initial);
const fixed = $derived(normalizeCountryCode(fixedCountry));
const country = $derived(fixed ?? normalizeCountryCode(address.country ?? defaultCountry ?? addressCountryFromLocale(locale)));
const countries = $derived(getAddressCountries(locale, country));
const countryOptions = $derived(countries.map((option) => ({
  value: option.country,
  label: option.label,
  description: option.englishName === option.label || option.englishName === option.country
    ? option.country : option.country + " · " + option.englishName,
})));
const currentCountryName = $derived(countries.find((option) => option.country === country)?.label ?? country);
const rows = $derived(getAddressRows(country, locale));
const defaultPlaceholders = $derived(getAddressPlaceholders(country, locale));
const rowGroups = $derived(groupAddressRows(rows));
const pairedFields = $derived(new Map(rowGroups.flatMap((group) => group.length === 2
  ? [[group[0].key, "start"], [group[1].key, "end"]] as const : [])));
const afterPostalGroup = $derived(rowGroups.find((group) => group.some((row) => row.key === "postalCode"))?.at(-1)?.key);
const text = $derived({ ...getAddressLabels(locale), ...labels });
const legend = $derived(label ?? text.address);
const staticCountry = $derived(Boolean(fixed || readonly || disabled));
const countryHidden = $derived(staticCountry && hideStaticCountry);
const contextLabel = $derived(countryHidden ? currentCountryName : undefined);

let countryEnhanced = $state(false);
let countryInvalid = $state(false);
const countryIssue = $derived(errors?.country || (countryInvalid && !country ? text.countryRequired : undefined));
const selectedCountryId = uid + "-current-country";

onMount(() => { countryEnhanced = true; });

let postalOptions = $state<readonly PostalAddressCandidate[]>([]);
let postalStatus = $state<"loading" | "options" | "applied" | "preserved" | "empty" | "error">();
let selectedPostalCode: string | undefined;
let postalRequest: AbortController | undefined;
let postalSnapshot: AddressValue = {};
let postalOwned: Partial<Record<AddressField, string>> = {};

let query = $state("");
let suggestions = $state<readonly AddressSuggestion[]>([]);
let highlighted = $state(-1);
let searchStatus = $state<"loading" | "empty" | "error">();
let searchTimer: ReturnType<typeof setTimeout> | undefined;
let searchRequest: AbortController | undefined;
let selectionRequest: AbortController | undefined;
let searchCountry: string | undefined;

const listId = uid + "-suggestions";
const searchId = uid + "-search";
const postalId = uid + "-postal-status";
const countryContextId = uid + "-country-context";

const postalMessage = $derived(postalStatus === "loading" ? text.postalLoading
  : postalStatus === "options" ? text.postalChoices : postalStatus === "applied" ? text.postalApplied
  : postalStatus === "preserved" ? text.postalPreserved : postalStatus === "empty" ? text.postalNotFound : postalStatus === "error" ? text.postalFailed : "");
const postalFeedback = $derived(postalStatus === "applied" ? "" : postalMessage);
const searchMessage = $derived(searchStatus === "loading" ? text.searching
  : searchStatus === "empty" ? text.noSuggestions : searchStatus === "error" ? text.searchFailed : "");

function fieldId(key: AddressField | "country") {
  return groupId + "-" + key;
}

function fieldName(key: AddressField | "country") {
  return name ? name + "[" + key + "]" : undefined;
}

const prefectureReadings = "ほっかいどう あおもり いわて みやぎ あきた やまがた ふくしま いばらき とちぎ ぐんま さいたま ちば とうきょう かながわ にいがた とやま いしかわ ふくい やまなし ながの ぎふ しずおか あいち みえ しが きょうと おおさか ひょうご なら わかやま とっとり しまね おかやま ひろしま やまぐち とくしま かがわ えひめ こうち ふくおか さが ながさき くまもと おおいた みやざき かごしま おきなわ".split(" ");

function autocomplete(token: string): HTMLInputAttributes["autocomplete"] {
  if (token === "off") return token;
  const section = autocompleteSection?.trim().replace(/^section-/i, "").replace(/\s+/g, "-");
  return [section ? "section-" + section : "", autocompletePurpose, token].filter(Boolean).join(" ") as HTMLInputAttributes["autocomplete"];
}

function describedBy(key: AddressField | "country") {
  return [
    contextLabel ? countryContextId : undefined,
    countryHidden && errors?.country ? fieldId("country") + "-error" : undefined,
    (key === "country" ? countryIssue : errors?.[key]) ? fieldId(key) + "-error" : undefined,
    key === "postalCode" && postalFeedback ? postalId : undefined,
  ].filter(Boolean).join(" ") || undefined;
}

function commit(patch: AddressValue) {
  const next = { ...address, ...patch, country: fixed ?? patch.country ?? country };
  value = next;
  onValueChange?.(next);
}

function stopPostal() {
  postalRequest?.abort();
  postalRequest = undefined;
  postalOptions = [];
  postalStatus = undefined;
  selectedPostalCode = undefined;
}

function stopSearch(clear = false) {
  clearTimeout(searchTimer);
  searchTimer = undefined;
  searchRequest?.abort();
  selectionRequest?.abort();
  searchRequest = undefined;
  selectionRequest = undefined;
  suggestions = [];
  highlighted = -1;
  searchStatus = undefined;
  searchCountry = undefined;
  if (clear) query = "";
}

onDestroy(() => {
  postalRequest?.abort();
  searchRequest?.abort();
  selectionRequest?.abort();
  clearTimeout(searchTimer);
});

function clearOwnedPostal(next: AddressValue) {
  for (const key of addressFields) {
    if (postalOwned[key] !== undefined && next[key] === postalOwned[key]) next[key] = "";
  }
  postalOwned = {};
}

function invalidCountry(event: Event) {
  if (!countryEnhanced) return;
  event.preventDefault();
  countryInvalid = true;
  // Focus the operable control after the browser finishes the native constraint checks.
  queueMicrotask(() => ref?.ownerDocument.getElementById(fieldId("country"))?.focus());
}

function changeCountry(next: string) {
  countryInvalid = false;
  if (next === country) return;
  stopPostal();
  stopSearch(true);
  const patch: AddressValue = { ...address, country: next };
  clearOwnedPostal(patch);
  commit(patch);
}

$effect(() => {
  const owner = ref?.form;
  if (!owner) return;
  const reset = (event: Event) => {
    queueMicrotask(() => {
      if (event.defaultPrevented) return;
      stopPostal();
      stopSearch(true);
      postalOwned = {};
      countryInvalid = false;
      value = { ...(defaultValue ?? initial) };
      onValueChange?.({ ...value, country: fixed ?? value.country ?? country });
    });
  };
  owner.addEventListener("reset", reset);
  return () => owner.removeEventListener("reset", reset);
});

$effect(() => {
  const postalCode = normalizeJapanesePostalCode(address.postalCode);
  const region = country;
  if (disabled || readonly) {
    stopPostal();
    stopSearch();
  } else {
    if (selectedPostalCode && (region !== "JP" || selectedPostalCode !== postalCode)) stopPostal();
    if (searchCountry && searchCountry !== region) stopSearch(true);
  }
});

function inputFor(key: AddressField) {
  return ref?.querySelector<HTMLInputElement>('[data-address-input="' + key + '"]') ?? null;
}

async function focusAddressField(key: AddressField, expectedCountry: string | undefined, expectedActive: HTMLElement | null) {
  await tick();
  const street = inputFor(key);
  if (!street || disabled || readonly || expectedCountry !== country) return;
  const active = street.ownerDocument.activeElement;
  if (expectedActive && active !== expectedActive &&
    (active !== street.ownerDocument.body || expectedActive.isConnected)) return;
  street.focus();
  street.setSelectionRange(street.value.length, street.value.length);
}

function applyPostal(candidate: PostalAddressCandidate, autoFocusFrom: HTMLElement | null) {
  if (disabled || readonly || country !== "JP" || selectedPostalCode !== normalizeJapanesePostalCode(address.postalCode)) return;
  const streetBefore = address.addressLine1?.trim();
  const { next, filled } = applyPostalCandidate(address, postalSnapshot, candidate, postalOwned);
  postalOwned = { ...postalOwned, ...filled };
  postalOptions = [];
  postalStatus = Object.keys(filled).length ? "applied" : "preserved";
  commit(next);
  if (autoFocusFrom && (!streetBefore || filled.addressLine1)) void focusAddressField("addressLine1", "JP", autoFocusFrom);
}

async function startPostal(origin: HTMLInputElement) {
  const code = normalizeJapanesePostalCode(address.postalCode);
  const lookup = lookupPostalCode;
  if (!code || country !== "JP" || !lookup || disabled || readonly || code === selectedPostalCode) return;
  stopPostal();
  selectedPostalCode = code;
  postalSnapshot = { ...address };
  const request = new AbortController();
  postalRequest = request;
  postalStatus = "loading";
  const isCurrent = () => !request.signal.aborted && country === "JP" &&
    code === normalizeJapanesePostalCode(address.postalCode) && !disabled && !readonly;

  try {
    const results = await lookup({ country: "JP", postalCode: code, signal: request.signal });
    if (!isCurrent()) return;
    if (results.length === 1) applyPostal(results[0], origin);
    else if (results.length) {
      postalOptions = results;
      postalStatus = "options";
    } else postalStatus = "empty";
  } catch {
    if (isCurrent()) postalStatus = "error";
  } finally {
    if (postalRequest === request) postalRequest = undefined;
  }
}

function changeField(key: AddressField, event: Event & { currentTarget: HTMLInputElement }, composing = false) {
  if (disabled || readonly) return;
  const next = event.currentTarget.value;
  delete postalOwned[key];
  // A provider response must not replace edits made while resolving a selection.
  selectionRequest?.abort();
  selectionRequest = undefined;
  if (searchStatus === "loading" && !searchRequest) searchStatus = undefined;
  const patch: AddressValue = { ...address, [key]: next };
  if (key === "postalCode" && selectedPostalCode !== normalizeJapanesePostalCode(next)) {
    stopPostal();
    // A postal edit invalidates only fields still owned by the previous lookup.
    clearOwnedPostal(patch);
  }
  commit(patch);
  if (key === "postalCode" && !composing) void startPostal(event.currentTarget);
}

function scheduleSearch(next: string, composing = false) {
  stopSearch();
  query = next;
  const trimmed = next.trim();
  const search = searchAddresses;
  if (!search || !country || disabled || readonly || composing ||
    trimmed.length < Math.max(1, searchMinLength)) return;
  const target = country;
  const request = new AbortController();
  searchRequest = request;
  searchCountry = target;
  const isCurrent = () => !request.signal.aborted && target === country && !disabled && !readonly;
  searchTimer = setTimeout(async () => {
    if (!isCurrent()) return;
    searchStatus = "loading";
    try {
      const results = await search({ query: trimmed, country: target, signal: request.signal });
      if (!isCurrent()) return;
      suggestions = results;
      highlighted = results.length ? 0 : -1;
      searchStatus = results.length ? undefined : "empty";
    } catch {
      if (isCurrent()) searchStatus = "error";
    } finally {
      if (searchRequest === request) searchRequest = undefined;
    }
  }, Math.max(0, searchDelay));
}

async function chooseSuggestion(suggestion: AddressSuggestion, origin: HTMLElement | null) {
  if (!country || disabled || readonly) return;
  stopPostal();
  stopSearch();
  const target = country;
  const request = new AbortController();
  selectionRequest = request;
  searchCountry = target;
  const isCurrent = () => !request.signal.aborted && country === target && !disabled && !readonly;
  try {
    let patch = suggestion.address;
    if (!patch && resolveAddressSuggestion) {
      searchStatus = "loading";
      patch = await resolveAddressSuggestion({ suggestion, country: target, signal: request.signal });
    }
    if (!isCurrent()) return;
    const defined = Object.fromEntries(addressFields.flatMap((key) =>
      typeof patch?.[key] === "string" && patch[key]!.trim() ? [[key, patch[key]]] : []));
    if (!Object.keys(defined).length) {
      searchStatus = "empty";
      return;
    }
    postalOwned = {};
    commit(defined);
    query = "";
    searchStatus = undefined;
    void focusAddressField(address.addressLine1?.trim() ? "addressLine2" : "addressLine1", target, origin);
  } catch {
    if (isCurrent()) searchStatus = "error";
  } finally {
    if (selectionRequest === request) selectionRequest = undefined;
  }
}

function searchKeydown(event: KeyboardEvent & { currentTarget: HTMLInputElement }) {
  if (event.isComposing) return;
  if (event.key === "Escape" && (suggestions.length || searchStatus || searchRequest)) {
    event.stopPropagation();
    stopSearch();
  } else if (event.key === "Enter") {
    event.preventDefault();
    if (suggestions[highlighted]) void chooseSuggestion(suggestions[highlighted], event.currentTarget);
  } else if ((event.key === "ArrowDown" || event.key === "ArrowUp") && suggestions.length) {
    event.preventDefault();
    highlighted = (highlighted + (event.key === "ArrowDown" ? 1 : -1) + suggestions.length) % suggestions.length;
    ref?.ownerDocument.getElementById(listId + "-" + highlighted)?.scrollIntoView({ block: "nearest" });
  }
}

</script>

{#if !floatingLabel}<div class="mb-1.5 text-sm font-medium" aria-hidden="true">{legend}</div>{/if}
<fieldset
  {...fieldsetProps}
  bind:this={ref}
  id={groupId}
  {form} {disabled}
  class={cn("address-frame", className)}
  data-slot="address-input"
>
  <legend class={{ "sr-only": !floatingLabel }}>{legend}</legend>
  <div class="address-rows">
    <div class="address-layout">
      {#if !countryHidden}
        <div class="address-row" class:floating-row={floatingLabel && !staticCountry}
          data-address-field="country" data-filled={country ? "" : undefined}>
          {#if staticCountry}<span class="row-label">{text.country}</span>
          {:else}<label for={fieldId("country")} class="row-label">{text.country}</label>{/if}
          <div class="row-content">
            {#if staticCountry}
              <span class="static-value">{currentCountryName ?? "—"}</span>
            {:else}
              <div class="country-picker">
                <select id={countryEnhanced ? fieldId("country") + "-native" : fieldId("country")}
                  class={countryEnhanced ? "sr-only" : "row-control address-select"}
                  tabindex={countryEnhanced ? -1 : undefined} aria-hidden={countryEnhanced ? true : undefined}
                  name={fieldName("country")} {form} {required} autocomplete={autocomplete("country")}
                  value={country ?? ""} aria-invalid={countryIssue ? true : undefined}
                  aria-describedby={countryEnhanced ? undefined : describedBy("country")}
                  oninvalid={invalidCountry}
                  oninput={(event) => changeCountry(event.currentTarget.value)}
                  onchange={(event) => changeCountry(event.currentTarget.value)}>
                  <option value="" disabled>{text.selectCountry}</option>
                  {#each countries as option (option.country)}
                    <option value={option.country}>{option.label}</option>
                  {/each}
                </select>
                {#if countryEnhanced}
                  {#if currentCountryName}<span class="sr-only" id={selectedCountryId}>{currentCountryName}</span>{/if}
                  <Select searchable id={fieldId("country")} value={country ?? ""} options={countryOptions}
                    placeholder={text.selectCountry} emptyLabel={text.countryNotFound} ariaLabel={text.country}
                    aria-invalid={countryIssue ? true : undefined}
                    aria-describedby={[currentCountryName && selectedCountryId, describedBy("country")].filter(Boolean).join(" ") || undefined}
                    onValueChange={changeCountry}
                    class="w-full rounded-md border-transparent px-2 data-[size=default]:h-8 [&_input]:text-base" />
                {:else}
                  <span class="address-chevron" aria-hidden="true"><ChevronDownIcon /></span>
                {/if}
              </div>
            {/if}
            {#if countryIssue}<p class="field-error" id={fieldId("country") + "-error"}>{countryIssue}</p>{/if}
          </div>
        </div>
      {/if}
      {#if countryHidden && errors?.country}
        <p class="field-error" id={fieldId("country") + "-error"}>{errors.country}</p>
      {/if}
      {#if name && staticCountry}
        <input type="hidden" name={fieldName("country")} {form} {disabled} value={country ?? ""} />
      {/if}
      {#if contextLabel}
        <span id={countryContextId} class="sr-only">{text.country} {contextLabel}</span>
      {/if}

      {#if searchAddresses && country && !readonly && !disabled}
        <div class="address-search" role="search" aria-label={text.search}>
          <div class="search-control">
            <SearchIcon class="size-4 shrink-0" aria-hidden="true" />
            <input class="row-control" type="text" id={searchId} role="combobox" autocomplete="off"
              aria-label={text.search} placeholder={text.search} value={query} aria-autocomplete="list"
              aria-expanded={suggestions.length > 0} aria-controls={suggestions.length ? listId : undefined}
              aria-activedescendant={suggestions[highlighted] ? listId + "-" + highlighted : undefined}
              oninput={(event) => scheduleSearch(event.currentTarget.value, (event as Event & { isComposing?: boolean }).isComposing)}
              oncompositionend={(event) => scheduleSearch(event.currentTarget.value)}
              onkeydown={searchKeydown} />
          </div>
          {#if suggestions.length}
            <div class="address-options" id={listId} role="listbox" aria-label={text.search}>
              {#each suggestions as suggestion, index (suggestion.id)}
                <button type="button" role="option" tabindex="-1" id={listId + "-" + index}
                  aria-selected={index === highlighted} class={{ active: index === highlighted }}
                  onclick={(event) => chooseSuggestion(suggestion, event.currentTarget)}>
                  {suggestion.label}
                  {#if suggestion.detail}<span class="option-detail">{suggestion.detail}</span>{/if}
                </button>
              {/each}
            </div>
          {/if}
          <span class="sr-only" role="status">{searchMessage}</span>
          {#if searchMessage}<p class="lookup-message" aria-hidden="true">{searchMessage}</p>{/if}
        </div>
      {/if}

      {#each rows as row (row.key)}
        <div class="address-row" class:floating-row={floatingLabel}
          data-address-field={row.key} data-pair={pairedFields.get(row.key)}
          data-filled={address[row.key] || readonly || disabled ? "" : undefined}>
          <label for={fieldId(row.key)} class="row-label">
            {labels?.[row.key] ?? row.label}
            {#if row.key === "addressLine2" || row.key === "addressLine3"}
              <span class="optional">{text.optional}</span>
            {/if}
          </label>
          <div class="row-content">
            <input
              type="text" class="row-control" id={fieldId(row.key)} name={fieldName(row.key)} {form}
              data-address-input={row.key} value={address[row.key] ?? ""} {readonly}
              required={Boolean(required && row.required && !readonly)}
              inputmode={row.key === "postalCode" && country === "JP" ? "numeric" : undefined}
              autocomplete={autocomplete(row.autocomplete)}
              list={row.key === "administrativeArea" && country === "JP" && !readonly ? uid + "-prefectures" : undefined}
              placeholder={placeholders?.[row.key] ?? (readonly || disabled ? undefined : defaultPlaceholders[row.key])}
              aria-invalid={errors?.[row.key] ? true : undefined} aria-describedby={describedBy(row.key)}
              oninput={(event) => changeField(row.key, event, (event as Event & { isComposing?: boolean }).isComposing)}
              oncompositionend={(event) => changeField(row.key, event)}
            />
            {#if errors?.[row.key]}<p class="field-error" id={fieldId(row.key) + "-error"}>{errors[row.key]}</p>{/if}
          </div>
        </div>
        {#if country === "JP" && row.key === afterPostalGroup}
          <span class="sr-only" role="status">{postalMessage}</span>
          {#if postalFeedback}
            <div class="postal-feedback">
              <p id={postalId} class="lookup-message">{postalFeedback}</p>
              {#if postalOptions.length}
                <div class="address-options" role="group" aria-label={text.postalChoices}>
                  {#each postalOptions as option (option.id)}
                    <button type="button" onclick={(event) => applyPostal(option, event.currentTarget)}>{option.label}</button>
                  {/each}
                </div>
              {/if}
            </div>
          {/if}
        {/if}
      {/each}
    </div>
  </div>
  {#if country === "JP" && !readonly}
    <datalist id={uid + "-prefectures"}>
      {#each japanesePrefectures as option, index (option.value)}
        <option value={option.value}>{prefectureReadings[index]} / {option.name}</option>
      {/each}
    </datalist>
  {/if}
</fieldset>

<style>
  .address-frame {
    --address-field-surface: color-mix(in oklab, var(--color-muted) 72%, var(--color-background));
    min-inline-size: 0;
    inline-size: 100%;
    margin: 0;
    padding: 0 .75rem .25rem;
    border: 1px solid var(--color-input);
    border-radius: var(--radius-xl);
    background: var(--color-background);
  }
  .address-frame:disabled { background: var(--color-muted); }
  legend:not(.sr-only) {
    margin-inline-start: .125rem;
    padding-inline: .375rem;
    font-size: .75rem;
    font-weight: inherit;
    line-height: 1rem;
    color: var(--color-muted-foreground);
  }
  .address-frame:disabled legend { color: var(--color-muted-foreground); }
  .address-rows { container: address-rows / inline-size; }
  .address-layout { display: grid; grid-template-columns: minmax(0, 1fr); }
  .address-layout > :where(.address-row, .address-search, .postal-feedback, .field-error) { grid-column: 1 / -1; }
  .address-layout > :where(.address-row, .address-search) ~ :where(.address-row, .address-search) {
    margin-block-start: 1px;
  }
  .address-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-content: start;
    padding-block: .25rem .125rem;
  }
  @container address-rows (min-width: 18rem) {
    .address-layout { grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: .375rem; }
    .address-layout > .address-row[data-pair] { grid-column: auto; }
    .address-row[data-pair="start"]:not(:where(.address-row, .address-search) ~ *) + .address-row[data-pair="end"] {
      margin-block-start: 0;
    }
  }
  .row-label {
    padding-inline: .5rem;
    font-size: .75rem;
    font-weight: 500;
    line-height: 1.25;
    overflow-wrap: anywhere;
    color: var(--color-muted-foreground);
  }
  .optional {
    margin-inline-start: .375rem;
    font-size: .6875rem;
    font-weight: 400;
    white-space: nowrap;
  }
  .row-content { min-inline-size: 0; }
  .row-control {
    display: block;
    inline-size: 100%;
    min-inline-size: 0;
    min-block-size: 2rem;
    border: 0;
    border-radius: var(--radius-md);
    background: transparent;
    padding-inline: .5rem;
    font: inherit;
    font-size: max(1rem, 1em);
    color: var(--color-foreground);
  }
  .row-control::placeholder { color: var(--color-muted-foreground); }
  .row-control[readonly] { cursor: text; }
  .row-control:disabled { color: var(--color-muted-foreground); cursor: not-allowed; opacity: 1; }
  .row-content > .row-control:not(:read-only, :disabled),
  .country-picker .address-select,
  .country-picker :global([data-slot="select-trigger"]),
  .search-control {
    background: var(--address-field-surface);
  }
  .row-control:focus,
  .country-picker :global([data-slot="select-trigger"]:focus-within),
  .search-control:focus-within {
    outline: 1px solid var(--address-field-ring, var(--color-ring));
    outline-offset: -1px;
  }
  .row-control:focus-visible,
  .country-picker :global([data-slot="select-trigger"]:has(:focus-visible)),
  .search-control:has(:focus-visible) {
    outline: 2px solid var(--address-field-ring, var(--color-ring));
    outline-offset: -2px;
  }
  .search-control .row-control { outline: none; }
  .row-content > .row-control[aria-invalid="true"],
  .country-picker .address-select[aria-invalid="true"],
  .country-picker :global([data-slot="select-trigger"]:has([aria-invalid="true"])) {
    --address-field-ring: var(--color-destructive);
    background: color-mix(in oklab, var(--color-destructive) 7%, var(--color-background));
  }
  @media (forced-colors: active) {
    .address-frame { --address-field-ring: Highlight; }
  }
  .address-select { appearance: none; padding-inline-end: 1.75rem; }
  .address-select option { background: var(--color-popover); color: var(--color-popover-foreground); }
  .country-picker { position: relative; }
  .country-picker :global([data-slot="select-trigger"] button) { min-inline-size: 1.5rem; min-block-size: 1.5rem; }
  @media (pointer: coarse) {
    .country-picker :global([data-slot="select-trigger"]) { min-block-size: 2.75rem; }
    .country-picker :global([data-slot="select-trigger"] button) { min-inline-size: 2.75rem; min-block-size: 2.75rem; }
  }
  .address-chevron {
    position: absolute;
    inset-block-start: 50%;
    inset-inline-end: .5rem;
    width: .875rem;
    height: .875rem;
    transform: translateY(-50%);
    pointer-events: none;
    color: var(--color-muted-foreground);
  }
  .address-chevron :global(svg) { display: block; width: 100%; height: 100%; }
  .static-value {
    display: flex;
    align-items: center;
    min-block-size: 2rem;
    padding: .25rem .5rem;
    overflow-wrap: anywhere;
  }
  .address-frame:disabled .static-value { color: var(--color-muted-foreground); }
  .address-search { padding: .5rem .125rem; }
  .search-control {
    display: flex;
    align-items: center;
    gap: .25rem;
    padding-inline: .5rem .125rem;
    border: 1px solid var(--color-input);
    border-radius: var(--radius-md);
    color: var(--color-muted-foreground);
  }
  .floating-row {
    --address-control-height: 2.9375rem;
    position: relative;
  }
  .floating-row .row-label {
    position: absolute;
    z-index: 1;
    inset-inline-start: 0;
    top: calc(.25rem + var(--address-control-height) / 2);
    max-inline-size: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    transform: translateY(-50%);
    font-size: .875rem;
    transition: top var(--motion-duration-layout, 180ms) var(--motion-easing-standard, ease),
      transform var(--motion-duration-layout, 180ms) var(--motion-easing-standard, ease),
      font-size var(--motion-duration-layout, 180ms) var(--motion-easing-standard, ease);
  }
  .floating-row[data-address-field="country"] .row-label { max-inline-size: calc(100% - 2.75rem); }
  .floating-row .row-control,
  .floating-row .country-picker :global([data-slot="select-trigger"]) {
    min-block-size: var(--address-control-height);
  }
  .floating-row:is(:focus-within, [data-filled], :has(.row-control:autofill)) .row-label {
    top: .4375rem;
    transform: none;
    font-size: .75rem;
  }
  .floating-row:is(:focus-within, [data-filled], :has(.row-control:autofill)) .row-control {
    padding-block-start: .9375rem;
  }
  .floating-row:is(:focus-within, [data-filled]) .country-picker :global(input[role="combobox"]) {
    padding-block-start: .9375rem;
  }
  .floating-row:not(:focus-within):not([data-filled]) .row-control::placeholder,
  .floating-row:not(:focus-within):not([data-filled]) .country-picker :global(input[role="combobox"]::placeholder) {
    color: transparent;
  }
  .floating-row:not(:focus-within):not([data-filled]) .address-select { color: transparent; }
  @media (prefers-reduced-motion: reduce) {
    .floating-row .row-label { transition: none; }
  }
  .address-options button { color: var(--color-foreground); cursor: pointer; }
  .lookup-message, .field-error {
    color: var(--color-muted-foreground);
    padding: .25rem .5rem;
    font-size: .8125rem;
    overflow-wrap: anywhere;
  }
  .field-error { color: var(--color-destructive); }
  .address-options { max-block-size: 12rem; overflow: auto; }
  .address-options button {
    width: 100%;
    min-block-size: 2.5rem;
    border-radius: var(--radius-md);
    padding: .375rem .5rem;
    text-align: start;
    overflow-wrap: anywhere;
  }
  .address-options button:hover, .address-options button.active {
    background: var(--color-accent);
    color: var(--color-accent-foreground);
  }
  .option-detail { display: block; color: var(--color-muted-foreground); font-size: .75rem; }
  @media (pointer: coarse) {
    .row-control, .address-options button, .static-value { min-block-size: 2.75rem; }
    .floating-row { --address-control-height: 3.6875rem; }
  }
</style>
