<script module lang="ts">
import { defineMeta } from "@storybook/addon-svelte-csf";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { AddressInput, type AddressInputProps, type AddressValue } from "@mutsuna/ui/address-input";
import { Button } from "@mutsuna/ui/button";
import { Input } from "@mutsuna/ui/input";
import { PhoneInput } from "@mutsuna/ui/phone-input";
import { Switch } from "@mutsuna/ui/switch";
import { lookupJapanesePostalCode } from "./japan-postal-lookup";

const { Story } = defineMeta({ title: "Components/Inputs/Address Input", component: AddressInput, tags: ["autodocs"] });

const sample: AddressValue = {
  country: "JP", postalCode: "100-0001", administrativeArea: "東京都",
  locality: "千代田区", addressLine1: "千代田 1-1", addressLine2: "サンプルビル 101",
};
const testPostalLookup: NonNullable<AddressInputProps["lookupPostalCode"]> = async ({ postalCode }) => {
  await new Promise<void>((resolve) => setTimeout(resolve, 180));
  if (postalCode === "9999999") throw new Error("Demo network failure");
  if (postalCode === "1000001") return [{ id: "1", label: "東京都千代田区千代田", address: {
    administrativeArea: "東京都", locality: "千代田区", addressLine1: "千代田",
  } }];
  if (postalCode === "1111111") return ["サンプル町一丁目", "サンプル町二丁目"].map((area, index) => ({
    id: String(index), label: area, address: { administrativeArea: "東京都", locality: "サンプル区", addressLine1: area },
  }));
  return [];
};
const searchAddresses: NonNullable<AddressInputProps["searchAddresses"]> = ({ country, query }) => {
  if (country === "JP" && /千代田|100/.test(query)) {
    return [{ id: "chiyoda", label: "東京都千代田区千代田 1-1", detail: "〒100-0001 · デモ候補" }];
  }
  if (country === "US" && /oak/i.test(query)) {
    return [{ id: "oak", label: "100 Oak Street", detail: "Example City, CA 90001 · デモ候補" }];
  }
  return [];
};
const resolveAddressSuggestion: NonNullable<AddressInputProps["resolveAddressSuggestion"]> = ({ suggestion }) =>
  suggestion.id === "chiyoda"
    ? { postalCode: "100-0001", administrativeArea: "東京都", locality: "千代田区", addressLine1: "千代田 1-1" }
    : { postalCode: "90001", administrativeArea: "CA", locality: "Example City", addressLine1: "100 Oak Street" };
</script>

<script lang="ts">
let hide = $state(true);
let submitted = $state("");
let deliveryConfirmed = $state(false);
const storyId = $props.id();
const hideId = storyId + "-hide";
const deliveryTitleId = storyId + "-delivery";
</script>

{#snippet demo(withSearch: boolean, forTest = false)}
  <section class="grid w-full max-w-4xl gap-6 text-foreground">
    <header class="space-y-2">
      <h2 class="text-xl font-semibold">{withSearch ? "住所検索を追加" : "住所を入力"}</h2>
      <p class="text-sm text-muted-foreground">
        {#if withSearch}「千代田」で住所候補を試せます。{:else}郵便番号で町域まで補完できます。例：<strong>100-0001</strong>、<strong>731-0137</strong>{/if}
      </p>
    </header>
    <div class="grid items-start gap-6 md:grid-cols-2">
      <form aria-label="国際住所" class="grid gap-4" onsubmit={(event) => {
        event.preventDefault();
        submitted = JSON.stringify(Object.fromEntries(new FormData(event.currentTarget)), null, 2);
      }} onreset={() => { submitted = ""; }}>
        <AddressInput name="address" defaultCountry="JP" required lookupPostalCode={forTest ? testPostalLookup : lookupJapanesePostalCode}
          searchAddresses={withSearch ? searchAddresses : undefined}
          resolveAddressSuggestion={withSearch ? resolveAddressSuggestion : undefined}
          />
        <div class="flex flex-wrap gap-2">
          <Button type="submit">送信値を確認</Button>
          <Button type="reset" variant="outline">リセット</Button>
        </div>
        <output aria-label="住所の送信値" class="rounded-md bg-muted px-3 py-2 text-xs whitespace-pre-wrap break-all">
          {submitted || "ここにフォームの送信値が表示されます"}
        </output>
        <p class="text-xs text-muted-foreground">入力内容は外部に送信しません。</p>
      </form>
      <div class="grid gap-4 rounded-lg bg-muted/40 p-4">
        <div class="flex items-center justify-between gap-3">
          <div class="space-y-1">
            <h3 class="text-sm font-semibold">日本に固定した住所</h3>
            <label for={hideId} class="text-xs text-muted-foreground">編集できない国・地域を隠す</label>
          </div>
          <Switch id={hideId} bind:checked={hide} />
        </div>
        <form aria-label="日本に固定">
          <AddressInput name="fixed" fixedCountry="JP" hideStaticCountry={hide}
            defaultValue={sample} lookupPostalCode={lookupJapanesePostalCode} />
        </form>
        <details class="text-sm">
          <summary class="cursor-pointer font-medium">読み取り専用・無効の見た目</summary>
          <div class="mt-4 grid gap-4">
            <AddressInput label="読み取り専用" value={sample} readonly hideStaticCountry={hide} />
            <AddressInput label="無効" value={sample} disabled hideStaticCountry={hide} />
          </div>
        </details>
      </div>
    </div>
  </section>
{/snippet}

{#snippet deliveryForm()}
  <form aria-labelledby={deliveryTitleId}
    class="@container mx-auto grid w-full max-w-3xl gap-6 rounded-xl border bg-card p-4 text-card-foreground sm:p-6 [--floating-label-background:var(--color-card)]"
    onsubmit={(event) => { event.preventDefault(); deliveryConfirmed = true; }}
    oninput={() => { deliveryConfirmed = false; }}
    onreset={() => { deliveryConfirmed = false; }}>
    <header class="space-y-1">
      <h2 id={deliveryTitleId} class="text-xl font-semibold">お届け先</h2>
      <p class="text-sm text-muted-foreground">配送に使う連絡先と住所を入力してください。</p>
    </header>
    <div class="grid items-start gap-6 @xl:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
      <section class="grid min-w-0 gap-4" aria-label="連絡先">
        <h3 class="text-sm font-semibold">連絡先</h3>
        <Input name="fullName" label="氏名" autocomplete="shipping name" required />
        <Input name="email" label="メールアドレス" type="email" autocomplete="shipping email" required />
        <PhoneInput name="phone" label="電話番号" defaultCountry="JP" autocomplete="shipping tel" required />
      </section>
      <AddressInput name="deliveryAddress" defaultCountry="JP" autocompletePurpose="shipping" required
        lookupPostalCode={lookupJapanesePostalCode} />
    </div>
    <div class="flex flex-wrap justify-between gap-3 border-t pt-4">
      <p class="self-center text-xs text-muted-foreground">デモです。入力内容は外部に送信しません。</p>
      <div class="flex flex-wrap gap-2">
        <Button type="reset" variant="outline">リセット</Button>
        <Button type="submit">入力内容を確認</Button>
      </div>
    </div>
    {#if deliveryConfirmed}<output class="rounded-md bg-muted px-3 py-2 text-sm">入力内容を確認しました。</output>{/if}
  </form>
{/snippet}

<Story name="Delivery Form" asChild>{@render deliveryForm()}</Story>
<Story name="Delivery Form Test" tags={["!dev", "!autodocs"]} asChild play={async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const nativeForm = canvas.getByRole("form", { name: "お届け先" }) as HTMLFormElement;
  const form = within(nativeForm);
  await expect(form.queryByRole("search")).not.toBeInTheDocument();
  const country = form.getByRole("combobox", { name: "国・地域" });
  const catalog = within(canvasElement.ownerDocument.body);
  await userEvent.type(country, "Ireland");
  const listboxId = country.getAttribute("aria-controls")!;
  async function expectCountryClosed() {
    await expect(country).toHaveAttribute("aria-expanded", "false");
    await waitFor(() => expect(canvasElement.ownerDocument.getElementById(listboxId)).toBeNull());
  }
  await userEvent.click(await catalog.findByRole("option", { name: /^アイルランド/ }));
  await expectCountryClosed();
  await expect(country).toHaveFocus();
  await expect(new FormData(nativeForm).get("deliveryAddress[country]")).toBe("IE");
  // Clicking an already focused input must reopen the list.
  await userEvent.click(country);
  await expect(country).toHaveAttribute("aria-expanded", "true");
  await userEvent.click(form.getByRole("heading", { name: "お届け先" }));
  await expectCountryClosed();
  await userEvent.click(country);
  // A portalled list can take focus independently of the input.
  canvasElement.ownerDocument.getElementById(listboxId)!.focus();
  await expect(country).toHaveAttribute("aria-expanded", "true");
  await userEvent.keyboard("{Escape}");
  await expectCountryClosed();
  await expect(country).toHaveFocus();
  await userEvent.type(country, "Japan");
  await userEvent.keyboard("{ArrowDown}{Enter}");
  await expectCountryClosed();
  await expect(new FormData(nativeForm).get("deliveryAddress[country]")).toBe("JP");
  const street = form.getByRole("textbox", { name: "町域・番地" }) as HTMLInputElement;
  const streetLabel = street.labels![0];
  const view = canvasElement.ownerDocument.defaultView!;
  await expect(street).toHaveAttribute("placeholder", "例：千代田 1-1");
  await expect(view.getComputedStyle(streetLabel).fontSize).toBe("14px");
  await userEvent.click(street);
  await waitFor(() => expect(view.getComputedStyle(streetLabel).fontSize).toBe("12px"));

  await userEvent.type(form.getByRole("textbox", { name: "氏名" }), "テスト 太郎");
  await userEvent.type(form.getByRole("textbox", { name: "メールアドレス" }), "test@example.com");
  await userEvent.type(form.getByRole("textbox", { name: /^電話番号$/ }), "09012345678");
  await userEvent.type(form.getByRole("textbox", { name: "郵便番号" }), "1000001");
  await waitFor(() => expect(street).toHaveValue("千代田"));
  const frame = form.getByRole("group", { name: "住所" });
  const style = (element: Element) => element.ownerDocument.defaultView!.getComputedStyle(element);
  await expect(street).toHaveFocus();
  await expect(style(street).outlineStyle).toBe("solid");
  await expect(style(street).backgroundColor).toBe(style(form.getByRole("textbox", { name: "市区町村" })).backgroundColor);
  await expect(style(street).backgroundColor).not.toBe(style(frame).backgroundColor);
  for (const row of frame.querySelectorAll("[data-address-field]")) {
    await expect(style(row).borderBlockStartWidth).toBe("0px");
    await expect(style(row).borderInlineStartWidth).toBe("0px");
  }
  await expect(form.queryByText("郵便番号から住所を補完しました。", { selector: "p" })).not.toBeInTheDocument();
  await expect(form.getByRole("status")).toHaveTextContent("郵便番号から住所を補完しました。");
  await userEvent.type(street, " 1-1");
  const entries = new FormData(nativeForm);
  await expect(entries.get("deliveryAddress[country]")).toBe("JP");
  await expect(entries.get("deliveryAddress[addressLine1]")).toBe("千代田 1-1");
  await expect(entries.get("email")).toBe("test@example.com");
  await userEvent.click(form.getByRole("button", { name: "入力内容を確認" }));
  await expect(form.getByText("入力内容を確認しました。")).toBeVisible();
  const addressLegend = form.getByRole("group", { name: "住所" }).querySelector("legend")!;
  const nameLabel = (form.getByRole("textbox", { name: "氏名" }) as HTMLInputElement).labels![0];
  const phoneLabel = (form.getByRole("textbox", { name: /^電話番号$/ }) as HTMLInputElement).labels![0];
  function textInset(label: HTMLLabelElement) {
    return label.getBoundingClientRect().left - label.parentElement!.getBoundingClientRect().left
      + parseFloat(view.getComputedStyle(label).paddingLeft);
  }
  await expect(textInset(phoneLabel)).toBeCloseTo(textInset(nameLabel), 0);
  await waitFor(() => expect(view.getComputedStyle(streetLabel).fontSize).toBe("12px"));
  await expect(view.getComputedStyle(addressLegend).fontWeight).toBe(view.getComputedStyle(nameLabel).fontWeight);
  await expect(view.getComputedStyle(addressLegend).fontSize).toBe(view.getComputedStyle(nameLabel).fontSize);
  await userEvent.click(form.getByRole("button", { name: "リセット" }));
  await expect(form.getByRole("textbox", { name: "氏名" })).toHaveValue("");
  await expect(form.getByRole("textbox", { name: "郵便番号" })).toHaveValue("");
}}>
  {@render deliveryForm()}
</Story>
<Story name="Interactive Form" asChild>{@render demo(false)}</Story>
<Story name="Search Integration" asChild>{@render demo(true)}</Story>
<Story name="Real Postal Data Test" tags={["!dev", "!autodocs"]} asChild play={async ({ canvasElement }) => {
  const form = within(within(canvasElement).getByRole("form", { name: "国際住所" }));
  const postal = form.getByRole("textbox", { name: "郵便番号" });
  for (const [input, town] of [
    ["7310137", "山本"], ["731-0137", "山本町"], ["７３１－０１３７", "山本"], ["７３１０１３７　", "山本町"],
  ]) {
    await userEvent.type(postal, input);
    await expect(postal).toHaveValue(input);
    const group = await form.findByRole("group", { name: "当てはまる住所を選んでください。" });
    await expect(within(group).getAllByRole("button")).toHaveLength(2);
    await userEvent.click(within(group).getByRole("button", { name: new RegExp("^広島県広島市安佐南区" + town + "$") }));
    await expect(form.getByRole("combobox", { name: "都道府県" })).toHaveValue("広島県");
    await expect(form.getByRole("textbox", { name: "市区町村" })).toHaveValue("広島市安佐南区");
    await expect(form.getByRole("textbox", { name: "町域・番地" })).toHaveValue(town);
    await userEvent.clear(postal);
  }
  await userEvent.type(postal, "0000000");
  await expect(await form.findByText(/該当する住所がありません/, { selector: "p" })).toBeVisible();
}}>
  {@render demo(false)}
</Story>
<Story name="Required Country Test" tags={["!dev", "!autodocs"]} asChild play={async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const form = canvas.getByRole("form", { name: "必須の国・地域" }) as HTMLFormElement;
  const country = within(form).getByRole("combobox", { name: "国・地域" });
  const native = form.querySelector<HTMLSelectElement>('select[name="address[country]"]')!;
  await expect(native).toHaveAttribute("autocomplete", "country");
  await userEvent.click(within(form).getByRole("button", { name: "住所を確認" }));
  await expect(country).toHaveFocus();
  await expect(country).toHaveAttribute("aria-invalid", "true");
  await expect(within(form).getByText("国・地域を選択してください。")).toBeVisible();
  await userEvent.type(country, "japan");
  await userEvent.keyboard("{ArrowDown}{Enter}{Escape}");
  await expect(country).not.toHaveAttribute("aria-invalid", "true");
  await expect(country).toHaveAttribute("placeholder", "日本");
  await expect(new FormData(form).getAll("address[country]")).toEqual(["JP"]);
}}>
  <form aria-label="必須の国・地域" class="grid max-w-sm gap-4" onsubmit={(event) => event.preventDefault()}>
    <AddressInput name="address" required />
    <Button type="submit">住所を確認</Button>
  </form>
</Story>
<Story name="Interaction Test" tags={["!dev", "!autodocs"]} asChild play={async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const editable = canvas.getByRole("form", { name: "国際住所" }) as HTMLFormElement;
  const form = within(editable);
  const postal = form.getByRole("textbox", { name: "郵便番号" });
  const prefecture = form.getByRole("combobox", { name: "都道府県" });
  const locality = form.getByRole("textbox", { name: "市区町村" });
  const street = form.getByRole("textbox", { name: "町域・番地" });
  const building = form.getByRole("textbox", { name: /建物名・部屋番号/ });
  await expect(form.queryByRole("button", { name: "手動で入力する" })).not.toBeInTheDocument();
  await expect(postal).toHaveAttribute("autocomplete", "postal-code");
  await expect(street).toHaveAttribute("autocomplete", "address-line1");
  await expect(building).toHaveAttribute("autocomplete", "address-line2");
  await userEvent.type(postal, "１００－０００");
  await expect(prefecture).toHaveValue("");
  await userEvent.type(postal, "１");
  await waitFor(() => expect(street).toHaveFocus());
  await expect(prefecture).toHaveValue("東京都");
  await expect(locality).toHaveValue("千代田区");
  await expect(street).toHaveValue("千代田");

  await userEvent.type(street, " 12-3");
  await userEvent.type(building, "サンプル 101");
  await userEvent.clear(postal);
  await userEvent.type(postal, "1111111");
  await userEvent.click(await form.findByRole("button", { name: "サンプル町二丁目" }));
  await expect(locality).toHaveValue("サンプル区");
  await expect(street).toHaveValue("千代田 12-3");
  await expect(building).toHaveValue("サンプル 101");

  await userEvent.clear(postal);
  await userEvent.type(postal, "9999999");
  await userEvent.click(street);
  await waitFor(() => expect(form.getByText(/郵便番号から住所を取得できませんでした/, { selector: "p" })).toBeVisible());
  await expect(street).toHaveFocus();

  const country = form.getByRole("combobox", { name: "国・地域" });
  await userEvent.type(country, "アメリカ合衆国");
  await userEvent.keyboard("{ArrowDown}{Enter}");
  await expect(new FormData(editable).get("address[country]")).toBe("US");
  await expect(form.getByRole("textbox", { name: "州" })).toHaveAttribute("autocomplete", "address-level1");
  const search = form.getByRole("combobox", { name: "住所を検索" });
  await userEvent.type(search, "oak");
  await expect(await form.findByRole("option", { name: /100 Oak Street/ })).toBeVisible();
  await userEvent.keyboard("{Enter}");
  await expect(form.getByRole("textbox", { name: "通り・番地" })).toHaveValue("100 Oak Street");
  await expect(building).toHaveFocus();

  await userEvent.type(country, "香港");
  const catalog = within(canvasElement.ownerDocument.body);
  await userEvent.click(await catalog.findByRole("option", { name: /^香港/ }));
  await expect(new FormData(editable).getAll("address[country]")).toEqual(["HK"]);
  await expect(form.queryByRole("textbox", { name: "郵便番号" })).not.toBeInTheDocument();
  await expect(new FormData(editable).has("address[postalCode]")).toBe(false);
  const fixed = canvas.getByRole("form", { name: "日本に固定" }) as HTMLFormElement;
  await expect(within(fixed).queryByText("国・地域", { exact: true })).not.toBeInTheDocument();
  await expect(new FormData(fixed).get("fixed[country]")).toBe("JP");

  await userEvent.click(form.getByRole("button", { name: "リセット" }));
  await expect(country).toHaveAttribute("placeholder", "日本");
  await expect(form.getByRole("textbox", { name: "郵便番号" })).toHaveValue("");
}}>
  {@render demo(true, true)}
</Story>
