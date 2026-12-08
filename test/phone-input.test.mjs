import assert from "node:assert/strict";
import { test } from "node:test";
import {
  countryFromLocale,
  countryOptions,
  filterPhoneCountries,
  formatPhoneEdit,
  formatPhoneInputEdit,
  normalizePhoneNumber,
  splitInternationalPhonePaste,
  phoneExample,
} from "../dist/phone-input/phone-number.js";

test("formats variable JP prefixes and explicit international numbers", () => {
  assert.equal(formatPhoneEdit("０９０ー１２３４ー５６７８", "JP").value, "090-1234-5678");
  assert.equal(formatPhoneEdit("(03) 1234-5678", "JP").value, "03-1234-5678");
  assert.equal(formatPhoneEdit("＋44 (20) 7946 0958", "JP").internationalCountry, "GB");
  assert.equal(normalizePhoneNumber("＋44 (20) 7946 0958", "JP"), "+442079460958");
  assert.equal(normalizePhoneNumber("090-1234-5678", "JP"), "+819012345678");
  assert.equal(normalizePhoneNumber("090-1234-5678 ext 42", "JP"), undefined);
  assert.equal(normalizePhoneNumber("03+1234-5678", "JP"), undefined);
  assert.equal(normalizePhoneNumber("090", "JP"), undefined);
  assert.equal(formatPhoneEdit("+", "JP").value, "+");
});

test("maps caret positions and skips automatic separators when deleting", () => {
  const previous = "090-1234-5678";
  const backward = formatPhoneInputEdit("0901234-5678", previous, 3, "deleteContentBackward", "JP");
  assert.equal(backward.value.replace(/\D/g, ""), "0912345678");
  assert.equal(backward.caret, 2);
  const forward = formatPhoneInputEdit("0901234-5678", previous, 3, "deleteContentForward", "JP");
  assert.equal(forward.value.replace(/\D/g, ""), "0902345678");
  assert.equal(forward.caret, 3);
});

test("only uses explicit locale regions as hints and supplies known country examples", () => {
  assert.equal(countryFromLocale("ja-JP"), "JP");
  assert.equal(countryFromLocale("en"), undefined);
  assert.equal(countryFromLocale("not a locale"), undefined);
  assert.match(phoneExample("JP"), /^0/);
  assert.notEqual(phoneExample("GB"), phoneExample("JP"));
});

test("fixed calling code accepts local and matching explicit numbers, not foreign calling codes", () => {
  const options = { fixedCallingCode: true };
  assert.equal(normalizePhoneNumber("090-1234-5678", "JP", options), "+819012345678");
  assert.equal(normalizePhoneNumber("+81 90 1234 5678", "JP", options), "+819012345678");
  assert.equal(normalizePhoneNumber("+44 20 7946 0958", "JP", options), undefined);
  assert.equal(normalizePhoneNumber("+1 416 555 0100", "US", options), "+14165550100");
});

test("country picker matches local and English names, ISO codes, and full-width calling codes", () => {
  const options = countryOptions("ja");
  assert.equal(filterPhoneCountries(options, "", "JP")[0].country, "JP");
  assert.equal(filterPhoneCountries(options, "アメリカ合衆国")[0].country, "US");
  assert.equal(filterPhoneCountries(options, "united kingdom ＋４４")[0].country, "GB");
  assert.equal(filterPhoneCountries(options, "JP +81")[0].country, "JP");
  assert.equal(filterPhoneCountries(options, "US")[0].country, "US");
  assert.equal(filterPhoneCountries(options, "44")[0].code, "+44");
  assert.equal(filterPhoneCountries(options, "no such region").length, 0);
});

test("international paste becomes a round-trippable national number", () => {
  assert.deepEqual(splitInternationalPhonePaste("＋８１９０１２３４５６７８"), {
    country: "JP", display: "090-1234-5678"
  });
  assert.deepEqual(splitInternationalPhonePaste("+44 (20) 7946 0958"), {
    country: "GB", display: "020 7946 0958"
  });
  assert.deepEqual(splitInternationalPhonePaste("+81 90 1234 5678", "JP"), {
    country: "JP", display: "090-1234-5678"
  });
  assert.equal(splitInternationalPhonePaste("+44 20 7946 0958", "JP"), undefined);
  assert.equal(splitInternationalPhonePaste("+81 90"), undefined);
  assert.equal(splitInternationalPhonePaste("+81 90 1234 5678 ext 42"), undefined);
  assert.equal(splitInternationalPhonePaste("+800 12345678"), undefined);
  const italian = splitInternationalPhonePaste("+39 02 1234 5678");
  assert.equal(italian?.country, "IT");
  assert.ok(italian.display.startsWith("02"));
  assert.equal(normalizePhoneNumber(italian.display, italian.country), "+390212345678");
});
