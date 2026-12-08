import assert from "node:assert/strict";
import test from "node:test";
import {
  addressCountryFromLocale, applyPostalCandidate, getAddressCountries, getAddressPlaceholders, getAddressRows, groupAddressRows, normalizeJapanesePostalCode
} from "../dist/address-input/address-format.js";

test("address metadata keeps country-specific order, labels and requirements", () => {
  const jp = getAddressRows("JP", "ja");
  assert.deepEqual(jp.map(({ key }) => key), ["postalCode", "administrativeArea", "locality", "addressLine1", "addressLine2"]);
  assert.equal(jp[3].label, "町域・番地");
  assert.equal(jp[4].required, false);
  assert.equal(jp[3].autocomplete, "address-line1");
  const us = getAddressRows("US", "en");
  assert.equal(us[0].key, "addressLine1");
  assert.equal(us.at(-1).label, "ZIP code");
  assert.equal(us.at(-1).required, true);
  assert.equal(getAddressRows("IE", "en").at(-1).required, false);
  assert.equal(getAddressRows("HK", "ja").some(({ key }) => key === "postalCode"), false);
  assert.equal(getAddressRows("AE", "en").at(-1).label, "Emirate");
  assert.equal(getAddressRows("AQ", "en")[0].key, "addressLine1");
  const countries = getAddressCountries("ja");
  assert.ok(countries.length > 240);
  assert.deepEqual(countries.find(({ country }) => country === "JP"), {
    country: "JP", label: "日本", englishName: "Japan"
  });
  assert.equal(addressCountryFromLocale("ja-JP"), "JP");
  assert.equal(addressCountryFromLocale("ja"), undefined);
});

test("address hints use local examples for Japan without imposing them elsewhere", () => {
  const hints = getAddressPlaceholders("JP", "ja-JP");
  for (const row of getAddressRows("JP", "ja")) assert.ok(hints[row.key].startsWith("例："));
  assert.equal(getAddressPlaceholders("JP", "en").administrativeArea, "e.g. Tokyo");
  assert.equal(getAddressPlaceholders("CA", "en").postalCode, "Enter postal code");
});

test("compact address pairs preserve the regional field and tab order", () => {
  const keys = (country) => groupAddressRows(getAddressRows(country, "en")).map(group => group.map(({ key }) => key));
  assert.deepEqual(keys("JP"), [["postalCode", "administrativeArea"], ["locality"], ["addressLine1"], ["addressLine2"]]);
  assert.deepEqual(keys("US").at(-1), ["administrativeArea", "postalCode"]);
  for (const country of ["JP", "US", "GB", "TW", "HK", "AE"]) {
    assert.deepEqual(keys(country).flat(), getAddressRows(country, "en").map(({ key }) => key));
  }
});

test("Japanese postal lookups accept width, spaces and hyphens without accepting other text", () => {
  for (const value of ["1000001", "100-0001", "１００－０００１", " 100−0001　"]) {
    assert.equal(normalizeJapanesePostalCode(value), "1000001");
  }
  for (const value of ["100000", "10000011", "100A0001", "〒100-0001"]) {
    assert.equal(normalizeJapanesePostalCode(value), undefined);
  }
});

test("postal results replace only unedited or still-owned fields", () => {
  const initial = { country: "JP", administrativeArea: "東京都", addressLine2: "101" };
  const current = { ...initial, locality: "手で入力した市", addressLine1: "手で入力した番地" };
  const candidate = {
    id: "sample", label: "Sample", address: {
      administrativeArea: "京都府", locality: "京都市", addressLine1: "サンプル通り", addressLine2: "overwritten?",
    },
  };
  const { next, filled } = applyPostalCandidate(current, initial, candidate, { administrativeArea: "東京都" });
  assert.deepEqual(filled, { administrativeArea: "京都府" });
  assert.deepEqual(next, { ...current, administrativeArea: "京都府" });
  assert.deepEqual(applyPostalCandidate(current, initial, candidate, {}).filled, {});
});
