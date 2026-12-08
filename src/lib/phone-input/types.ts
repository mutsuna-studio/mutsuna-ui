import type { HTMLInputAttributes } from "svelte/elements";
import type { PhoneCountry } from "./phone-number.js";

export type PhoneInputProps = Omit<HTMLInputAttributes, "type" | "value" | "children" | "files"> & {
  /** The displayed number, including formatting separators. International paste can display in national format. */
  value?: string;
  /** The selected country or territory, used to interpret a national number. */
  country?: PhoneCountry;
  defaultCountry?: PhoneCountry;
  /** Fix this country's calling code and reject different calling codes. */
  fixedCountry?: PhoneCountry;
  /** Hide the prefix in fixed-country, disabled, or read-only fields without changing validation or form values. */
  hideStaticCountryCode?: boolean;
  /** Country names and an optional region hint, for example ja-JP. */
  locale?: string;
  label?: string;
  /** Place the label inside the empty field and float it on focus or when filled. Defaults to true. */
  floatingLabel?: boolean;
  countryLabel?: string;
  /** Accessible name and placeholder of the country search field. */
  countrySearchLabel?: string;
  /** Message shown when no country matches the search. */
  countryEmptyLabel?: string;
  /** Optional successful form control name for the selected country. */
  countryName?: string;
  /** Localized message for a nonempty number with an invalid format. */
  invalidMessage?: string;
  requiredMessage?: string;
  onCountryChange?: (country: PhoneCountry) => void;
  ref?: HTMLInputElement | null;
};
