import {
  AsYouType,
  getCountries,
  getCountryCallingCode,
  getExampleNumber,
  isSupportedCountry,
  parsePhoneNumberFromString,
  type CountryCode
} from "libphonenumber-js";
import examples from "libphonenumber-js/examples.mobile.json";

export type PhoneCountry = CountryCode;

export function countryFromLocale(locale: string): PhoneCountry | undefined {
  try {
    const region = new Intl.Locale(locale).region;
    if (region && isSupportedCountry(region)) return region;
  } catch {
    // Non-BCP 47 tags are not a reliable country hint.
  }
}

export function countryCallingCode(country: PhoneCountry): string {
  return "+" + getCountryCallingCode(country);
}

export interface PhoneCountryOption {
  country: PhoneCountry;
  name: string;
  code: string;
  englishName?: string;
}

export function filterPhoneCountries(
  options: readonly PhoneCountryOption[],
  query: string,
  selected: PhoneCountry | undefined = undefined
): readonly PhoneCountryOption[] {
  const terms = query.normalize("NFKC").trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) {
    const current = options.find((option) => option.country === selected);
    return current ? [current, ...options.filter((option) => option !== current)] : options;
  }
  const matches = options.filter(({ country, name, code, englishName }) => {
    const keywords = [name, code, country, englishName].join(" ").normalize("NFKC").toLowerCase();
    return terms.every((term) => keywords.includes(term));
  });
  if (terms.length !== 1) return matches;
  const term = terms[0];
  const exact = ({ country, code }: PhoneCountryOption) => term === country.toLowerCase() || term === code || term === code.slice(1);
  return matches.sort((a, b) => Number(exact(b)) - Number(exact(a)));
}

export function countryOptions(locale: string): PhoneCountryOption[] {
  let names: Intl.DisplayNames | undefined;
  let english: Intl.DisplayNames | undefined;
  try {
    english = new Intl.DisplayNames("en", { type: "region" });
    names = new Intl.DisplayNames(locale, { type: "region" });
  } catch {
    // Region codes remain searchable when display names are unavailable.
  }
  const options = getCountries().map((country) => {
    const code = countryCallingCode(country);
    const name = names?.of(country) ?? english?.of(country) ?? country;
    const englishName = english?.of(country);
    return {
      country,
      name,
      code,
      englishName: englishName !== name ? englishName : undefined
    };
  });
  try {
    const collator = new Intl.Collator(locale);
    return options.sort((a, b) => collator.compare(a.name, b.name));
  } catch {
    return options;
  }
}

export function phoneExample(country?: PhoneCountry): string | undefined {
  return country ? getExampleNumber(country, examples)?.formatNational() : undefined;
}

/** Accept common separators but never discard letters, an extension, or a misplaced plus. */
function phoneTokens(value: string): string | undefined {
  const text = value.replace(/[０-９＋（）]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0xfee0));
  const tokens = text.replace(/[\s().\-\u2010-\u2015\u2212\u30fc\uff0d]/g, "");
  if (/^\+?[0-9]*$/.test(tokens)) return tokens;
}

export function formatPhoneEdit(value: string, country?: PhoneCountry) {
  const tokens = phoneTokens(value);
  if (tokens === undefined) return { value };
  if (!tokens || tokens === "+") return { value: tokens };
  if (!country && !tokens.startsWith("+")) return { value: tokens };
  const formatter = new AsYouType(country);
  const formatted = formatter.input(tokens);
  // Preserve explicit international notation instead of inserting a calling code.
  return { value: formatted || tokens, internationalCountry: tokens.startsWith("+") ? formatter.getCountry() : undefined };
}

/** Returns the E.164 number when the input has a valid numbering-plan format. */
export function normalizePhoneNumber(
  value: string,
  country?: PhoneCountry,
  { fixedCallingCode = false }: { fixedCallingCode?: boolean } = {}
): string | undefined {
  const tokens = phoneTokens(value);
  if (!tokens) return;
  const parsed = parsePhoneNumberFromString(tokens, { defaultCountry: country, extract: false });
  if (!parsed?.isValid()) return;
  if (fixedCallingCode && (!country || parsed.countryCallingCode !== getCountryCallingCode(country))) return;
  return parsed.number;
}

/** Split a complete explicit international number only when the local form round-trips. */
export function splitInternationalPhonePaste(value: string, fixedCountry?: PhoneCountry) {
  const tokens = phoneTokens(value);
  if (!tokens?.startsWith("+")) return;
  const parsed = parsePhoneNumberFromString(tokens, { extract: false });
  if (!parsed?.isValid()) return;
  const country = fixedCountry ?? parsed.country;
  if (!country || parsed.countryCallingCode !== getCountryCallingCode(country)) return;
  const display = parsed.formatNational();
  if (normalizePhoneNumber(display, country, { fixedCallingCode: true }) !== parsed.number) return;
  return { country, display };
}

export function formatPhoneInputEdit(
  raw: string,
  previous: string,
  selection: number,
  inputType: string | undefined,
  country?: PhoneCountry
) {
  const rawTokens = phoneTokens(raw);
  const previousTokens = phoneTokens(previous);
  let position = phoneTokens(raw.slice(0, selection))?.length ?? selection;
  let edit = raw;
  // A separator added by the formatter is not a digit the user can meaningfully delete.
  if (raw.length === previous.length - 1 && rawTokens !== undefined && rawTokens === previousTokens) {
    const removeAt = inputType === "deleteContentBackward" ? position - 1
      : inputType === "deleteContentForward" ? position : -1;
    if (removeAt >= 0 && /[0-9]/.test(rawTokens.charAt(removeAt))) {
      edit = rawTokens.slice(0, removeAt) + rawTokens.slice(removeAt + 1);
      if (inputType === "deleteContentBackward") position--;
    }
  }
  const formatted = formatPhoneEdit(edit, country);
  if (formatted.value === raw) return { ...formatted, caret: selection };
  let caret = 0;
  for (let seen = 0; caret < formatted.value.length && seen < position; caret++) {
    if (/[+0-9]/.test(formatted.value.charAt(caret))) seen++;
  }
  return { ...formatted, caret };
}
