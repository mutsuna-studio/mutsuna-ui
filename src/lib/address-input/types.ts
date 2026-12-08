import type { HTMLFieldsetAttributes } from "svelte/elements";

export type AddressField =
  | "postalCode" | "administrativeArea" | "locality" | "dependentLocality"
  | "addressLine1" | "addressLine2" | "addressLine3" | "sortingCode";

export type AddressValue = Partial<Record<AddressField, string>> & { country?: string };

export type AddressLabel = AddressField | "country" | "address" | "search"
  | "searching" | "noSuggestions" | "searchFailed" | "postalLoading" | "postalChoices"
  | "postalNotFound" | "postalFailed" | "postalApplied" | "postalPreserved" | "selectCountry" | "countryNotFound" | "countryRequired" | "optional";

export type PostalAddressCandidate = {
  id: string;
  label: string;
  /** A Japanese postal lookup supplies the area and street prefix, never the building or room. */
  address: Pick<AddressValue, "administrativeArea" | "locality" | "dependentLocality" | "addressLine1">;
};

export type AddressSuggestion = {
  id: string;
  label: string;
  detail?: string;
  /** May be omitted when resolveAddressSuggestion supplies details on selection. */
  address?: Partial<Record<AddressField, string>>;
};

export type AddressInputProps = Omit<HTMLFieldsetAttributes, "children" | "onchange" | "oninput"> & {
  value?: AddressValue;
  defaultValue?: AddressValue;
  ref?: HTMLFieldSetElement | null;
  /** Prefix for native fields, e.g. address[postalCode]. No form entries when omitted. */
  name?: string;
  defaultCountry?: string;
  fixedCountry?: string;
  hideStaticCountry?: boolean;
  floatingLabel?: boolean;
  /** A BCP 47 display locale. Defaults to ja. */
  locale?: string;
  label?: string;
  labels?: Partial<Record<AddressLabel, string>>;
  placeholders?: Partial<Record<AddressField, string>>;
  required?: boolean;
  readonly?: boolean;
  errors?: Partial<Record<AddressField | "country", string>>;
  /** An HTML autocomplete section name without the section- prefix. */
  autocompleteSection?: string;
  autocompletePurpose?: "shipping" | "billing";
  onValueChange?: (value: AddressValue) => void;
  lookupPostalCode?: (request: {
    country: string;
    postalCode: string;
    signal: AbortSignal;
  }) => readonly PostalAddressCandidate[] | Promise<readonly PostalAddressCandidate[]>;
  searchAddresses?: (request: {
    country: string;
    query: string;
    signal: AbortSignal;
  }) => readonly AddressSuggestion[] | Promise<readonly AddressSuggestion[]>;
  resolveAddressSuggestion?: (request: {
    country: string;
    suggestion: AddressSuggestion;
    signal: AbortSignal;
  }) => Partial<Record<AddressField, string>> | Promise<Partial<Record<AddressField, string>>>;
  searchMinLength?: number;
  searchDelay?: number;
};
