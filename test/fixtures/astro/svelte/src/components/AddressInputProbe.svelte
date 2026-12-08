<script lang="ts">
import { AddressInput, type AddressInputProps } from "@mutsuna/ui/address-input";

const lookupPostalCode: NonNullable<AddressInputProps["lookupPostalCode"]> = async ({ postalCode }) => {
  await new Promise<void>((resolve) => setTimeout(resolve, 120));
  return postalCode === "1000001" ? [{
    id: "demo", label: "千代田", address: { administrativeArea: "東京都", locality: "千代田区", addressLine1: "千代田" },
  }] : [];
};
</script>

<form aria-label="Address probe" class="max-w-md">
  <AddressInput name="address" defaultCountry="JP" {lookupPostalCode} />
</form>
<form aria-label="Hidden country address probe" class="max-w-md">
  <AddressInput name="address" fixedCountry="JP" hideStaticCountry readonly defaultValue={{ addressLine1: "サンプル 1-2-3" }} />
</form>
