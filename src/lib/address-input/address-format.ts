import { countryNames, regionFormats } from "./address-format-data.js";
import type { AddressField, AddressLabel, AddressValue, PostalAddressCandidate } from "./types.js";

export const addressFields: readonly AddressField[] = [
  "postalCode", "administrativeArea", "locality", "dependentLocality",
  "addressLine1", "addressLine2", "addressLine3", "sortingCode",
];

type Format = readonly [readonly string[], readonly string[], string, string, string, string];
const formats: Readonly<Partial<Record<string, Format>>> = regionFormats;
const generic: Format = [["addressLine1", "addressLine2", "addressLine3", "locality", "administrativeArea", "postalCode"], ["addressLine1", "locality"], "", "", "", ""];
const japan: Format = [["postalCode", "administrativeArea", "locality", "addressLine1", "addressLine2"], ["postalCode", "administrativeArea", "locality", "addressLine1"], "prefecture", "city", "", ""];

export function normalizeCountryCode(value?: string): string | undefined {
  const normalized = value?.trim().toUpperCase();
  return normalized && /^[A-Z]{2}$/.test(normalized) ? normalized : undefined;
}

export function addressCountryFromLocale(locale: string): string | undefined {
  try {
    return normalizeCountryCode(new Intl.Locale(locale).region);
  } catch {
    return undefined;
  }
}

export function getAddressCountries(locale: string, current?: string) {
  let displayNames: Intl.DisplayNames | undefined;
  let collator: Intl.Collator;
  try {
    displayNames = new Intl.DisplayNames(locale, { type: "region" });
    collator = new Intl.Collator(locale);
  } catch {
    collator = new Intl.Collator("en");
  }
  const codes = new Set(Object.keys(countryNames));
  if (current) codes.add(current);
  return Array.from(codes, (country) => {
    const englishName = countryNames[country] ?? country;
    return { country, label: displayNames?.of(country) ?? englishName, englishName };
  }).sort((a, b) => collator.compare(a.label, b.label));
}

const tokens = {
  postalCode: "postal-code",
  administrativeArea: "address-level1",
  locality: "address-level2",
  dependentLocality: "address-level3",
  addressLine1: "address-line1",
  addressLine2: "address-line2",
  addressLine3: "address-line3",
  sortingCode: "off",
} as const satisfies Record<AddressField, string>;

const names: Record<string, [ja: string, en: string]> = {
  area: ["地域", "Area"],
  county: ["郡", "County"],
  department: ["県・地区", "Department"],
  district: ["地区", "District"],
  do_si: ["道・市", "Province or city"],
  emirate: ["首長国", "Emirate"],
  island: ["島", "Island"],
  parish: ["教区", "Parish"],
  prefecture: ["都道府県", "Prefecture"],
  province: ["州・省", "Province"],
  region: ["地方", "Region"],
  state: ["州", "State"],
  city: ["市区町村", "City"],
  town_city: ["市区町村", "Town or city"],
  post_town: ["郵便都市", "Post town"],
  neighborhood: ["町域", "Neighborhood"],
  suburb: ["地区・郊外", "Suburb"],
  townland: ["地区", "Townland"],
  village_township: ["村・地区", "Village or township"],
  eircode: ["郵便番号", "Eircode"],
  pin: ["郵便番号", "PIN code"],
  zip: ["郵便番号", "ZIP code"],
  postal: ["郵便番号", "Postal code"],
};

const jaLabels: Record<AddressLabel, string> = {
  address: "住所",
  country: "国・地域",
  search: "住所を検索",
  searching: "住所を検索中…",
  noSuggestions: "一致する住所がありません。手動で入力できます。",
  searchFailed: "住所を検索できませんでした。手動で入力できます。",
  postalLoading: "郵便番号から住所を検索中…",
  postalChoices: "当てはまる住所を選んでください。",
  postalNotFound: "該当する住所がありません。手動で入力できます。",
  postalFailed: "郵便番号から住所を取得できませんでした。手動で入力できます。",
  postalApplied: "郵便番号から住所を補完しました。",
  postalPreserved: "入力済みの住所を保持しました。内容をご確認ください。",
  selectCountry: "国・地域を選択",
  countryNotFound: "一致する国・地域がありません。",
  countryRequired: "国・地域を選択してください。",
  optional: "任意",
  postalCode: "郵便番号",
  administrativeArea: "州・都道府県",
  locality: "市区町村",
  dependentLocality: "地区",
  addressLine1: "通り・番地",
  addressLine2: "建物名・部屋番号",
  addressLine3: "住所の補足",
  sortingCode: "郵便仕分けコード",
};

const enLabels: Record<AddressLabel, string> = {
  address: "Address",
  country: "Country or territory",
  search: "Search for an address",
  searching: "Searching addresses…",
  noSuggestions: "No matching addresses. You can enter the address manually.",
  searchFailed: "Could not search addresses. You can enter the address manually.",
  postalLoading: "Looking up the postal code…",
  postalChoices: "Choose the matching address.",
  postalNotFound: "No matching address. You can enter the address manually.",
  postalFailed: "Could not look up this postal code. You can enter the address manually.",
  postalApplied: "Address details filled from the postal code.",
  postalPreserved: "Your address was kept as entered. Please check the details.",
  selectCountry: "Select a country or territory",
  countryNotFound: "No matching country or territory.",
  countryRequired: "Select a country or territory.",
  optional: "Optional",
  postalCode: "Postal code",
  administrativeArea: "State or province",
  locality: "City or locality",
  dependentLocality: "District",
  addressLine1: "Street address",
  addressLine2: "Apartment, suite or building",
  addressLine3: "Additional address line",
  sortingCode: "Sorting code",
};

function isJapaneseLocale(locale: string) {
  return /^ja(?:-|$)/i.test(locale);
}

export function getAddressLabels(locale: string): Record<AddressLabel, string> {
  return isJapaneseLocale(locale) ? jaLabels : enLabels;
}

const jaAddressHints: Record<AddressField, string> = {
  postalCode: "郵便番号を入力",
  administrativeArea: "州・地域名",
  locality: "市・町の名前",
  dependentLocality: "地区の名前",
  addressLine1: "通りの名前、番地",
  addressLine2: "建物名、部屋番号",
  addressLine3: "住所の補足を入力",
  sortingCode: "コードを入力",
};

const enAddressHints: Record<AddressField, string> = {
  postalCode: "Enter postal code",
  administrativeArea: "Name of region",
  locality: "Name of town or city",
  dependentLocality: "Name of district",
  addressLine1: "Street and house number",
  addressLine2: "Building and unit number",
  addressLine3: "Any extra address details",
  sortingCode: "Enter sorting code",
};

export function getAddressPlaceholders(country: string | undefined, locale: string): Record<AddressField, string> {
  const japanese = isJapaneseLocale(locale);
  const hints = japanese ? jaAddressHints : enAddressHints;
  if (country !== "JP") return hints;
  return {
    ...hints,
    postalCode: japanese ? "例：100-0001" : "e.g. 100-0001",
    administrativeArea: japanese ? "例：東京都" : "e.g. Tokyo",
    locality: japanese ? "例：千代田区" : "e.g. Chiyoda-ku",
    addressLine1: japanese ? "例：千代田 1-1" : "e.g. 1-1 Chiyoda",
    addressLine2: japanese ? "例：サンプルビル 101" : "e.g. Sample Building 101",
  };
}

export function getAddressRows(country: string | undefined, locale: string) {
  const format = country === "JP" ? japan : (country && formats[country]) || generic;
  const [order, required, area, locality, dependent, postal] = format;
  const typeNames: Partial<Record<AddressField, string>> = {
    administrativeArea: area, locality, dependentLocality: dependent, postalCode: postal,
  };
  const japanese = isJapaneseLocale(locale);
  const labels = getAddressLabels(locale);
  return order.filter((key): key is AddressField => addressFields.includes(key as AddressField)).map((key) => ({
    key,
    label: (country === "JP" && japanese && key === "addressLine1" ? "町域・番地" : undefined) ??
      names[typeNames[key] ?? ""]?.[japanese ? 0 : 1] ?? labels[key],
    autocomplete: tokens[key],
    required: required.includes(key),
  }));
}

/** Group adjacent short fields without changing the region's visual or keyboard order. */
export function groupAddressRows(rows: ReturnType<typeof getAddressRows>) {
  const groups: Array<ReturnType<typeof getAddressRows>> = [];
  for (let index = 0; index < rows.length; index++) {
    const first = rows[index];
    const second = rows[index + 1];
    if (second && ((first.key === "postalCode" && second.key === "administrativeArea") ||
      (first.key === "administrativeArea" && second.key === "postalCode"))) {
      groups.push([first, second]);
      index++;
    } else {
      groups.push([first]);
    }
  }
  return groups;
}

export function normalizeJapanesePostalCode(value = ""): string | undefined {
  const digits = value.normalize("NFKC").replace(/[\s\u2010-\u2015\u2212-]/g, "");
  return /^[0-9]{7}$/.test(digits) ? digits : undefined;
}

/** Ignore lookup bookkeeping rather than applying API data blindly to form fields. */
export function applyPostalCandidate(
  current: AddressValue,
  initial: AddressValue,
  candidate: PostalAddressCandidate,
  owned: Partial<Record<AddressField, string>>,
) {
  const next: AddressValue = { ...current };
  const filled: Partial<Record<AddressField, string>> = {};
  for (const key of ["administrativeArea", "locality", "dependentLocality", "addressLine1"] as const) {
    const incoming = candidate.address[key];
    if (incoming?.trim() && current[key] === initial[key] &&
      (!current[key]?.trim() || current[key] === owned[key])) {
      next[key] = incoming;
      filled[key] = incoming;
    }
  }
  return { next, filled };
}
