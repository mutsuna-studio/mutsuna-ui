<script module lang="ts">
import { defineMeta } from "@storybook/addon-svelte-csf";
import { expect, fireEvent, userEvent, waitFor, within } from "storybook/test";
import { Button } from "@mutsuna/ui/button";
import { Switch } from "@mutsuna/ui/switch";
import { PhoneInput, normalizePhoneNumber, type PhoneCountry } from "@mutsuna/ui/phone-input";

const { Story } = defineMeta({
  title: "Components/Inputs/Phone Input",
  component: PhoneInput,
  tags: ["autodocs"],
});
</script>

<script lang="ts">
let country = $state<PhoneCountry>("JP");
let submitted = $state("");
let fixedSubmitted = $state("");
let hideStaticCountryCode = $state(false);
const hintId = $props.id();
const hidePrefixId = hintId + "-hide-prefix";

function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  submitted = normalizePhoneNumber(String(data.get("phone") ?? ""), country) ?? "";
}
</script>

{#snippet demo()}
  <section class="grid w-full max-w-md gap-5 rounded-xl border bg-card p-5 text-card-foreground [--floating-label-background:var(--color-card)]">
    <header class="space-y-1">
      <h2 class="text-lg font-semibold">電話番号を入力</h2>
      <p id={hintId} class="text-muted-foreground text-sm">
        国・地域は名前や国番号で検索できます。全角数字や国際番号も貼り付けられます。国番号付きなら、選んだ国の国内形式に整えます。
      </p>
    </header>
    <form aria-label="国番号を選択" class="grid gap-4" onsubmit={submit}>
      <PhoneInput name="phone" countryName="region" bind:country {hideStaticCountryCode} required aria-describedby={hintId} />
      <div class="flex flex-wrap items-center gap-3">
        <Button type="submit">送信値を確認</Button>
        <Button type="reset" variant="outline" onclick={() => { country = "JP"; submitted = ""; }}>リセット</Button>
      </div>
      <output aria-label="正規化した送信値" class="rounded-md bg-muted px-3 py-2 text-sm">
        {submitted || "送信値はここに表示されます"}
      </output>
      <p class="text-muted-foreground text-xs">このデモは入力内容を外部に送信・保存しません。</p>
    </form>
    <div class="flex items-center justify-between gap-3 border-t pt-5">
      <label for={hidePrefixId} class="text-sm font-medium">編集できない国番号を隠す</label>
      <Switch id={hidePrefixId} bind:checked={hideStaticCountryCode} />
    </div>
    <form aria-label="国番号を固定" class="grid gap-4" onsubmit={(event) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      fixedSubmitted = normalizePhoneNumber(String(data.get("fixedPhone") ?? ""), "JP", { fixedCallingCode: true }) ?? "";
    }}>
      <h3 class="text-sm font-semibold">日本に固定する場合</h3>
      <PhoneInput fixedCountry="JP" {hideStaticCountryCode} name="fixedPhone" countryName="fixedRegion" required
        invalidMessage="国番号 +81 の電話番号を入力してください。" />
      <Button type="submit" variant="outline" class="justify-self-start">固定番号の送信値を確認</Button>
      <output aria-label="固定番号の正規化した送信値" class="rounded-md bg-muted px-3 py-2 text-sm">
        {fixedSubmitted || "送信値はここに表示されます"}
      </output>
    </form>
    <form aria-label="編集できない状態" class="grid gap-4 border-t pt-5">
      <h3 class="text-sm font-semibold">無効と読み取り専用の比較</h3>
      <div class="grid gap-1.5">
        <PhoneInput label="無効な欄" defaultCountry="JP" {hideStaticCountryCode} name="disabledPhone" countryName="disabledRegion" value="03-1234-5678" disabled />
        <p class="text-muted-foreground text-xs">入力できず、フォーム送信にも含まれません。</p>
      </div>
      <div class="grid gap-1.5">
        <PhoneInput label="読み取り専用" defaultCountry="JP" {hideStaticCountryCode} name="readonlyPhone" countryName="readonlyRegion" value="03-1234-5678" readonly />
        <p class="text-muted-foreground text-xs">番号を選択・コピーできます。フォーム送信にも含まれます。</p>
      </div>
    </form>
  </section>
{/snippet}

<Story name="Interactive Form" asChild>{@render demo()}</Story>
<Story name="Interaction Test" tags={["!dev", "!autodocs"]} asChild play={async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const document = within(canvasElement.ownerDocument.body);
  const editableForm = canvas.getByRole("form", { name: "国番号を選択" }) as HTMLFormElement;
  const form = within(editableForm);
  const input = form.getByRole("textbox", { name: /^電話番号$/ }) as HTMLInputElement;
  const picker = form.getByRole("button", { name: /^国・地域/ });
  const output = canvas.getByLabelText("正規化した送信値");
  await expect(input).toHaveAttribute("autocomplete", "tel");
  await userEvent.type(input, "0901");
  await expect(input).toHaveAttribute("aria-invalid", "false");
  await userEvent.tab();
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await userEvent.click(input);
  await userEvent.keyboard("{Control>}a{/Control}");
  await userEvent.paste("０９０ー１２３４ー５６７８");
  await expect(input).toHaveValue("090-1234-5678");
  await expect(input).toHaveAttribute("aria-invalid", "false");

  input.setSelectionRange(4, 4);
  await userEvent.keyboard("{Backspace}");
  await expect(input.value.replace(/\D/g, "")).toBe("0912345678");
  await expect(input.selectionStart).toBe(2);

  await userEvent.clear(input);
  await userEvent.paste("+44 (20) 7946 0958");
  await expect(input).toHaveValue("020 7946 0958");
  await expect(new FormData(editableForm).getAll("phone")).toEqual(["+442079460958"]);
  await expect(new FormData(editableForm).get("region")).toBe("GB");
  await expect(picker).toHaveAccessibleName("国・地域 イギリス +44");
  await userEvent.click(canvas.getByRole("button", { name: "送信値を確認" }));
  await expect(output).toHaveTextContent("+442079460958");

  await userEvent.click(picker);
  const search = await document.findByRole("combobox", { name: "国名・国番号を検索" });
  await waitFor(() => expect(search).toHaveFocus());
  await expect(search.getBoundingClientRect().width).toBeGreaterThan(picker.getBoundingClientRect().width);
  const countries = within(document.getByRole("listbox", { name: "国・地域" }));
  await expect(countries.getAllByRole("option")[0]).toHaveAttribute("aria-selected", "true");
  await userEvent.type(search, "United States");
  await expect(countries.getByRole("option", { name: /アメリカ合衆国/ })).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await waitFor(() => expect(picker).toHaveFocus());
  await expect(picker).toHaveAccessibleName("国・地域 イギリス +44");

  await userEvent.keyboard("{Enter}");
  const searchAgain = await document.findByRole("combobox", { name: "国名・国番号を検索" });
  await waitFor(() => expect(searchAgain).toHaveFocus());
  await userEvent.type(searchAgain, "＋８１");
  await waitFor(() => expect(document.getByRole("option", { name: /日本/ })).toBeVisible());
  await userEvent.keyboard("{ArrowDown}{Enter}");
  await waitFor(() => expect(picker).toHaveFocus());
  await expect(picker).toHaveAccessibleName("国・地域 日本 +81");
  await expect(input).toHaveValue("+44 20 7946 0958");
  await expect(new FormData(editableForm).getAll("phone")).toEqual(["+442079460958"]);

  const group = input.closest('[data-slot="button-group"]')!;
  const trigger = picker.closest('[data-slot="select-trigger"]')!;
  await expect(group.querySelector('input[type="hidden"][name="region"]')).toHaveValue("JP");
  await expect(trigger.getBoundingClientRect().width).toBeCloseTo(92);
  await expect(trigger.getBoundingClientRect().right - input.getBoundingClientRect().left).toBeCloseTo(1);
  await userEvent.tab();
  await expect(input).toHaveFocus();
  const style = getComputedStyle(input);
  await expect([style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth]).toEqual(["1px", "1px", "1px", "1px"]);
  await expect(style.zIndex).toBe("10");

  await userEvent.click(picker);
  const lastSearch = await document.findByRole("combobox", { name: "国名・国番号を検索" });
  await waitFor(() => expect(lastSearch).toHaveFocus());
  await userEvent.type(lastSearch, "no such region");
  await expect(document.getByText("一致する国・地域がありません。")).toBeVisible();
  await userEvent.tab();
  await waitFor(() => expect(input).toHaveFocus());

  const flag = picker.querySelector("img");
  await expect(flag).toHaveAttribute("src", expect.stringContaining("data:image/svg+xml,"));
  if (!flag) throw new Error("Expected the selected country to have a flag");
  await fireEvent.error(flag);
  await expect(within(picker).getByText("JP")).toBeVisible();
  await expect(picker).toHaveAccessibleName("国・地域 日本 +81");
  await userEvent.clear(input);
  await userEvent.paste("＋８１９０１２３４５６７８");
  await expect(input).toHaveValue("090-1234-5678");
  await expect(new FormData(editableForm).getAll("phone")).toEqual(["+819012345678"]);
  await userEvent.keyboard("{End}{Backspace}9");
  await expect(input).toHaveValue("090-1234-5679");
  await expect(new FormData(editableForm).getAll("phone")).toEqual(["+819012345679"]);

  await userEvent.click(canvas.getByRole("button", { name: "リセット" }));
  await expect(input).toHaveValue("");
  await expect(input).toHaveAttribute("aria-invalid", "false");
  await userEvent.click(canvas.getByRole("button", { name: "送信値を確認" }));
  await expect(input).toHaveFocus();
  await expect(input).toHaveAttribute("aria-invalid", "true");

  const fixedFormElement = canvas.getByRole("form", { name: "国番号を固定" }) as HTMLFormElement;
  const fixedForm = within(fixedFormElement);
  const fixedInput = fixedForm.getByRole("textbox", { name: "電話番号" });
  const fixedLabel = fixedForm.getByText(/^電話番号/, { selector: "label" });
  const labelTop = () => parseFloat(getComputedStyle(fixedLabel).top);
  const fixedSubmit = fixedForm.getByRole("button", { name: "固定番号の送信値を確認" });
  await expect(fixedForm.queryByRole("combobox")).not.toBeInTheDocument();
  const fixedCode = fixedForm.getByText("+81");
  await expect(fixedCode).toBeVisible();
  await expect(fixedCode.closest('[data-slot="button-group-text"]')?.getBoundingClientRect().width).toBeCloseTo(60);
  await expect(labelTop()).toBeGreaterThan(0);
  await userEvent.click(fixedLabel);
  await expect(fixedInput).toHaveFocus();
  await waitFor(() => expect(labelTop()).toBe(0));
  await userEvent.paste("+44 20 7946 0958");
  await userEvent.click(fixedSubmit);
  await expect(fixedInput).toHaveAttribute("aria-invalid", "true");
  await expect(fixedForm.getByText(/国番号 \+81 の電話番号/, { selector: "p" })).toBeVisible();
  await userEvent.clear(fixedInput);
  await userEvent.paste("+81 90 1234 5678");
  await expect(fixedInput).toHaveValue("090-1234-5678");
  await expect(new FormData(fixedFormElement).getAll("fixedPhone")).toEqual(["+819012345678"]);
  await userEvent.click(fixedSubmit);
  await expect(fixedForm.getByLabelText("固定番号の正規化した送信値")).toHaveTextContent("+819012345678");
  await expect(fixedInput).toHaveAttribute("aria-invalid", "false");
  await waitFor(() => expect(labelTop()).toBe(0));

  const stateForm = canvas.getByRole("form", { name: "編集できない状態" }) as HTMLFormElement;
  const states = within(stateForm);
  const locked = states.getByRole("textbox", { name: "読み取り専用" }) as HTMLInputElement;
  const inactive = states.getByRole("textbox", { name: "無効な欄" });
  await expect(inactive).toBeDisabled();
  await expect(states.queryByRole("button")).not.toBeInTheDocument();
  const stateData = new FormData(stateForm);
  await expect(stateData.has("disabledPhone")).toBe(false);
  await expect(stateData.has("disabledRegion")).toBe(false);
  await expect(stateData.get("readonlyPhone")).toBe("03-1234-5678");
  await expect(stateData.get("readonlyRegion")).toBe("JP");
  await expect(locked).toHaveAttribute("readonly");
  await expect(locked.closest('[data-phone-state="readonly"]')?.querySelector("[data-phone-readonly-icon]")).toBeVisible();
  await expect(inactive.closest('[data-phone-state="disabled"]')?.querySelector("[data-phone-readonly-icon]")).toBeNull();
  const inactivePrefix = inactive.closest('[data-slot="button-group"]')?.querySelector('[data-slot="button-group-text"]');
  const readonlyPrefix = locked.closest('[data-slot="button-group"]')?.querySelector('[data-slot="button-group-text"]');
  if (!inactivePrefix || !readonlyPrefix) throw new Error("Expected static prefixes for both inputs");
  await expect(inactivePrefix.getBoundingClientRect().width).toBeCloseTo(60);
  await expect(readonlyPrefix.getBoundingClientRect().width).toBeCloseTo(inactivePrefix.getBoundingClientRect().width);
  await expect(getComputedStyle(inactivePrefix).backgroundColor).toBe(getComputedStyle(inactive).backgroundColor);
  const inactiveFlag = inactivePrefix.querySelector("img");
  if (!inactiveFlag?.parentElement) throw new Error("Expected the disabled country flag");
  await expect(getComputedStyle(inactiveFlag).filter).toBe("none");
  await expect(getComputedStyle(inactiveFlag.parentElement).filter).toBe("none");
  await expect(getComputedStyle(locked).color).not.toBe(getComputedStyle(inactive).color);
  await userEvent.tab();
  await expect(locked).toHaveFocus();
  locked.select();
  await expect(locked.selectionEnd).toBe(locked.value.length);
  const clipboard = await userEvent.copy();
  await expect(clipboard?.getData("text/plain")).toBe("03-1234-5678");
  await userEvent.keyboard("{Delete}");
  await expect(locked).toHaveValue("03-1234-5678");

  const originalLeft = locked.getBoundingClientRect().left;
  const hidePrefix = canvas.getByRole("switch", { name: "編集できない国番号を隠す" });
  await userEvent.click(hidePrefix);
  await expect(hidePrefix).toHaveAttribute("aria-checked", "true");
  await expect(fixedForm.queryByText("+81")).not.toBeInTheDocument();
  await expect(fixedInput).toHaveValue("+81 90 1234 5678");
  await expect(new FormData(fixedFormElement).getAll("fixedPhone")).toEqual(["+819012345678"]);
  await expect(stateForm.querySelector('[data-slot="button-group-text"]')).toBeNull();
  await expect(originalLeft - locked.getBoundingClientRect().left).toBeCloseTo(59);
  await expect(locked.closest('[data-phone-state="readonly"]')?.querySelector("[data-phone-readonly-icon]")).toBeVisible();
  await expect(new FormData(stateForm).get("readonlyRegion")).toBe("JP");
  await expect(new FormData(stateForm).has("disabledRegion")).toBe(false);
  await expect(picker).toHaveAccessibleName("国・地域 日本 +81");
  await userEvent.clear(fixedInput);
  await userEvent.paste("+44 20 7946 0958");
  await userEvent.click(fixedSubmit);
  await expect(fixedInput).toHaveAttribute("aria-invalid", "true");
  await userEvent.clear(fixedInput);
  await userEvent.paste("+81 90 1234 5678");
  await expect(fixedInput).toHaveValue("+81 90 1234 5678");
  await userEvent.click(fixedSubmit);
  await expect(fixedForm.getByLabelText("固定番号の正規化した送信値")).toHaveTextContent("+819012345678");
}}>{@render demo()}</Story>
