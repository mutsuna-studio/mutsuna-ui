<script lang="ts">
import { PhoneInput, normalizePhoneNumber, type PhoneCountry } from "@mutsuna/ui/phone-input";
let country = $state<PhoneCountry>("JP");
let result = $state("");
</script>

<form aria-label="Phone probe" onsubmit={(event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  result = normalizePhoneNumber(String(data.get("phone")), country) ?? "";
}}>
  <PhoneInput label="Phone number" countryLabel="Country or territory" countrySearchLabel="Search country or calling code" locale="en" bind:country name="phone" required />
  <button type="submit">Check phone</button>
  <output aria-label="Normalized phone">{result}</output>
</form>

<form aria-label="Fixed phone probe">
  <PhoneInput label="Fixed phone number" fixedCountry="JP" hideStaticCountryCode name="fixedPhone" countryName="fixedRegion" required />
  <button type="button">Leave fixed field</button>
</form>

<form aria-label="Inactive phone controls">
  <button type="button">Before inactive controls</button>
  <PhoneInput label="Disabled phone number" defaultCountry="JP" name="disabledPhone" countryName="disabledRegion" value="03-1234-5678" disabled />
  <PhoneInput label="Read-only phone number" defaultCountry="JP" hideStaticCountryCode name="readonlyPhone" countryName="readonlyRegion" value="0312345678" readonly />
  <button type="button">After inactive controls</button>
</form>

<PhoneInput label="Three-digit calling code" fixedCountry="KP" />
