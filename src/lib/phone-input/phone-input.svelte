<script lang="ts">
import LockIcon from "@lucide/svelte/icons/lock";
import { ButtonGroup, ButtonGroupText } from "../button-group/index.js";
import { Input } from "../input/index.js";
import FloatingField from "../internal/floating-field.svelte";
import CountryFlag from "./phone-country-flag.svelte";
import CountryPicker from "./phone-country-picker.svelte";
import { cn } from "../utils.js";
import {
  countryCallingCode,
  countryFromLocale,
  countryOptions,
  formatPhoneEdit,
  formatPhoneInputEdit,
  normalizePhoneNumber,
  phoneExample,
  splitInternationalPhonePaste,
  type PhoneCountry
} from "./phone-number.js";
import type { PhoneInputProps } from "./types.js";

let {
  value = $bindable(""),
  country = $bindable(),
  ref = $bindable(null),
  defaultCountry,
  fixedCountry,
  hideStaticCountryCode = false,
  locale = "ja",
  label = "電話番号",
  floatingLabel = true,
  countryLabel = "国・地域",
  countrySearchLabel = "国名・国番号を検索",
  countryEmptyLabel = "一致する国・地域がありません。",
  countryName,
  invalidMessage = "国・地域と電話番号を確認してください。",
  requiredMessage = "電話番号を入力してください。",
  onCountryChange,
  id,
  name,
  form,
  disabled,
  readonly,
  required,
  placeholder,
  autocomplete = "tel",
  class: className,
  "aria-invalid": externalInvalid,
  "aria-describedby": describedBy,
  onbeforeinput,
  onblur,
  oninput,
  oninvalid,
  onchange,
  oncompositionend,
  ...inputProps
}: PhoneInputProps = $props();

const uid = $props.id();
const inputId = $derived(id ?? uid);
const options = $derived(countryOptions(locale));
const effectiveCountry = $derived(fixedCountry ?? country ?? formatPhoneEdit(value).internationalCountry ?? defaultCountry ?? countryFromLocale(locale));
const example = $derived(placeholder ?? (disabled || readonly ? undefined : phoneExample(effectiveCountry)));
const staticPrefix = $derived(Boolean(fixedCountry || disabled || readonly));
const prefixHidden = $derived(staticPrefix && hideStaticCountryCode);
const staticCallingCode = $derived(staticPrefix && effectiveCountry ? countryCallingCode(effectiveCountry) : undefined);
const prefixWidth = $derived(
  prefixHidden ? "0px" : staticCallingCode ? (2.25 + staticCallingCode.length * 0.5) + "rem" : "5.75rem"
);
const displayState = $derived(disabled ? "disabled" : readonly ? "readonly" : undefined);
const errorId = uid + "-error";
const regionId = uid + "-region";
const selectedRegion = $derived(options.find((option) => option.country === effectiveCountry));
let feedback = $state(false);
let beforeInputValue: string | undefined;
let splitPaste = $state<{ country: PhoneCountry; display: string }>();
const splitNumber = $derived(
  splitPaste && splitPaste.display === value ? normalizePhoneNumber(value, splitPaste.country) : undefined
);
const formatError = $derived.by(() => {
  if (disabled || readonly) return "";
  if (!value.trim()) return required ? requiredMessage : "";
  return normalizePhoneNumber(value, effectiveCountry, { fixedCallingCode: Boolean(fixedCountry) }) ? "" : invalidMessage;
});
const shownError = $derived(feedback ? formatError : "");

$effect(() => {
  ref?.setCustomValidity(value ? formatError : "");
});

$effect(() => {
  const owner = ref?.form;
  if (!owner) return;
  const reset = (event: Event) => {
    queueMicrotask(() => {
      if (!event.defaultPrevented) {
        feedback = false;
        splitPaste = undefined;
      }
    });
  };
  owner.addEventListener("reset", reset);
  return () => owner.removeEventListener("reset", reset);
});

function chooseCountry(next: PhoneCountry) {
  if (next === country) return;
  country = next;
  onCountryChange?.(next);
}

function restoreInternational(number: string, country: PhoneCountry) {
  const display = formatPhoneEdit(number).value;
  value = display;
  splitPaste = { country, display };
}

$effect(() => {
  if (!splitPaste) return;
  if (splitPaste.display !== value) {
    // A new value supplied by the parent isn't the number that was pasted.
    splitPaste = undefined;
  } else if (!value.startsWith("+") && (prefixHidden || effectiveCountry !== splitPaste.country)) {
    if (splitNumber) restoreInternational(splitNumber, splitPaste.country);
    else splitPaste = undefined;
  }
});

function writeNumber(element: HTMLInputElement, next: string, caret: number) {
  if (element.value !== next) {
    element.value = next;
    if (element === element.ownerDocument.activeElement) element.setSelectionRange(caret, caret);
  }
  value = next;
}

function updateNumber(element: HTMLInputElement, inputType: string | undefined = undefined, previous = value, inferCountry = true) {
  // Focusing or blurring a read-only number must never rewrite the supplied text.
  if (disabled || readonly) return;
  const raw = element.value;
  const pasted = inputType === "insertFromPaste" && !prefixHidden
    ? splitInternationalPhonePaste(raw, fixedCountry)
    : undefined;
  if (pasted) {
    writeNumber(element, pasted.display, pasted.display.length);
    splitPaste = pasted;
    if (!fixedCountry) chooseCountry(pasted.country);
  } else {
    const edit = formatPhoneInputEdit(raw, previous, element.selectionStart ?? raw.length, inputType, effectiveCountry);
    const kept = splitPaste?.display === previous ? splitPaste : undefined;
    const local = !edit.value.startsWith("+") && kept?.country === effectiveCountry;
    const restored = previous.startsWith("+") && edit.value.startsWith("+") && inputType !== "insertFromPaste";
    writeNumber(element, edit.value, edit.caret);
    splitPaste = kept && edit.value && (local || restored) ? { country: kept.country, display: edit.value } : undefined;
    if (!fixedCountry && inferCountry && edit.internationalCountry) chooseCountry(edit.internationalCountry);
  }
  if (!formatError) feedback = false;
  element.setCustomValidity(value ? formatError : "");
}

function selectCountry(next: PhoneCountry) {
  if (splitPaste && !value.startsWith("+") && next !== effectiveCountry) {
    // Changing the picker must not silently reassign a pasted international number.
    if (splitNumber) {
      restoreInternational(splitNumber, splitPaste.country);
      chooseCountry(next);
      return;
    }
    splitPaste = undefined;
  }
  chooseCountry(next);
  // An explicit international prefix always wins over the selected default region.
  if (ref && !value.startsWith("+")) updateNumber(ref, undefined, value, false);
}
</script>

{#snippet control()}
  <ButtonGroup class={cn("relative w-full", disabled && "cursor-not-allowed")} aria-label={label}>
    {#if staticPrefix && !prefixHidden}
      <ButtonGroupText class={cn(
        "w-[var(--phone-prefix-width)] shrink-0 justify-center gap-1 tabular-nums",
        staticCallingCode ? "px-0.5" : "px-1.5",
        displayState && "text-muted-foreground",
        readonly && !disabled && "bg-muted/50"
      )} aria-hidden="true">
        {#if effectiveCountry && staticCallingCode}
          <CountryFlag country={effectiveCountry} />
          <span dir="ltr">{staticCallingCode}</span>
        {:else}
          <span class="min-w-0 truncate">{countryLabel}</span>
        {/if}
      </ButtonGroupText>
    {:else if !staticPrefix}
      <CountryPicker {options} selected={selectedRegion} label={countryLabel} searchLabel={countrySearchLabel}
        emptyLabel={countryEmptyLabel} {floatingLabel}
        onSelect={selectCountry} onAdvance={() => ref?.focus()} />
    {/if}
    <Input {...inputProps} id={inputId} name={splitNumber ? undefined : name} {form} {disabled} {readonly} {required} {autocomplete}
      type="tel" dir="ltr" placeholder={example ?? (floatingLabel ? " " : undefined)} bind:ref bind:value
      class={cn(
        floatingLabel && "h-10",
        disabled && "disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100 dark:disabled:bg-muted",
        readonly && !disabled && "select-text bg-muted/20 pr-8 dark:bg-muted/25"
      )} data-slot="phone-input-control"
      aria-invalid={shownError ? true : (externalInvalid ?? false)}
      aria-describedby={[describedBy, staticPrefix && selectedRegion && regionId, shownError && errorId].filter(Boolean).join(" ") || undefined}
      onbeforeinput={(event) => {
        beforeInputValue = event.currentTarget.value;
        onbeforeinput?.(event);
      }}
      oninput={(event) => {
        const inputEvent = event instanceof InputEvent ? event : undefined;
        const previous = beforeInputValue;
        beforeInputValue = undefined;
        if (!inputEvent?.isComposing) updateNumber(event.currentTarget, inputEvent?.inputType, previous);
        oninput?.(event);
      }}
      oncompositionend={(event) => {
        updateNumber(event.currentTarget);
        oncompositionend?.(event);
      }}
      onchange={(event) => {
        updateNumber(event.currentTarget, undefined, value, false);
        onchange?.(event);
      }}
      onblur={(event) => {
        updateNumber(event.currentTarget, undefined, value, false);
        if (!disabled && !readonly && value.trim()) feedback = true;
        onblur?.(event);
      }}
      oninvalid={(event) => {
        feedback = true;
        oninvalid?.(event);
      }}
    />
    {#if readonly && !disabled}
      <LockIcon data-phone-readonly-icon="" aria-hidden="true"
        class="pointer-events-none absolute end-3 top-1/2 z-20 size-3.5 -translate-y-1/2 text-muted-foreground" />
    {/if}
    {#if name && splitNumber}
      <input type="hidden" {name} value={splitNumber} {disabled} {form} />
    {/if}
    {#if countryName}
      <input type="hidden" name={countryName} value={effectiveCountry ?? ""} {disabled} {form} />
    {/if}
  </ButtonGroup>
{/snippet}

<div class={cn("phone-input-root grid min-w-0 gap-1.5", className)} data-phone-state={displayState}
  style:--phone-prefix-width={prefixWidth}>
  {#if floatingLabel}
    <FloatingField {label} for={inputId} raised={Boolean(value)} required={Boolean(required)}
      compound class={cn("[--floating-label-offset:var(--phone-prefix-width)]", disabled && "[&>label]:cursor-not-allowed")}>
      {@render control()}
    </FloatingField>
  {:else}
    <label for={inputId} class={cn("text-sm font-medium", disabled && "cursor-not-allowed text-muted-foreground")}>
      {label}{#if required}<span class="text-muted-foreground" aria-hidden="true"> *</span>{/if}
    </label>
    {@render control()}
  {/if}
  <span id={regionId} class="sr-only">{selectedRegion?.name} {selectedRegion?.code}</span>
  <p id={errorId} class="text-destructive text-sm empty:hidden">{shownError}</p>
  <span class="sr-only" aria-live="polite">{shownError}</span>
</div>

<style>
  .phone-input-root[data-phone-state="readonly"]:dir(rtl) :global([data-slot="phone-input-control"]) {
    padding-left: 2rem;
    padding-right: 0.625rem;
  }
</style>
