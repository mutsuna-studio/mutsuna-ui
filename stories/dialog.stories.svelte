<script module lang="ts">
import { defineMeta } from "@storybook/addon-svelte-csf";
import Button from "@mutsuna/ui/button/button.svelte";
import Input from "@mutsuna/ui/input/input.svelte";
import Label from "@mutsuna/ui/label/label.svelte";
import Dialog from "@mutsuna/ui/dialog/dialog.svelte";
import DialogBody from "@mutsuna/ui/dialog/dialog-body.svelte";
import DialogClose from "@mutsuna/ui/dialog/dialog-close.svelte";
import DialogContent from "@mutsuna/ui/dialog/dialog-content.svelte";
import DialogDescription from "@mutsuna/ui/dialog/dialog-description.svelte";
import DialogFooter from "@mutsuna/ui/dialog/dialog-footer.svelte";
import DialogHeader from "@mutsuna/ui/dialog/dialog-header.svelte";
import DialogTitle from "@mutsuna/ui/dialog/dialog-title.svelte";
import DialogTrigger from "@mutsuna/ui/dialog/dialog-trigger.svelte";
import SpacingDemo from "./dialog-body-spacing-demo.svelte";
import { expect, userEvent, waitFor, within } from "storybook/test";

const { Story } = defineMeta({
  title: "Components/Overlays/Dialog",
  component: Dialog,
  tags: ["autodocs"],
});
</script>

{#snippet catalogExample1()}
	<Dialog>
		<DialogTrigger>
			{#snippet child({ props })}
				<Button {...props}>項目を作成</Button>
			{/snippet}
		</DialogTrigger>
		<DialogContent>
			<DialogHeader>
				<DialogTitle>項目を作成</DialogTitle>
				<DialogDescription>利用者に表示する項目を追加します。</DialogDescription>
			</DialogHeader>
			<DialogBody class="grid gap-4">
				<Label class="grid gap-2">
					名称
					<Input value="サンプル項目" />
				</Label>
				<Label class="grid gap-2">
					所要時間
					<Input value="60分" />
				</Label>
			</DialogBody>
			<DialogFooter>
				<DialogClose>
					{#snippet child({ props })}
						<Button {...props} type="button" variant="outline">キャンセル</Button>
					{/snippet}
				</DialogClose>
				<Button type="button">作成する</Button>
			</DialogFooter>
		</DialogContent>
	</Dialog>
{/snippet}

<Story name="Default"
  asChild>{@render catalogExample1()}</Story>
<Story name="Default Interaction Test"
  asChild
  tags={["!dev", "!autodocs"]}
  play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: "項目を作成" }));

		const dialog = await within(document.body).findByRole("dialog", { name: "項目を作成" });
		await expect(dialog).toHaveAttribute("data-state", "open");
		await expect(within(dialog).getByDisplayValue("サンプル項目")).toBeInTheDocument();
	}}>{@render catalogExample1()}</Story>

<Story name="Scrollable Body" asChild>
	<Dialog>
		<DialogTrigger>
			{#snippet child({ props })}
				<Button variant="outline" {...props}>長いフォームを開く</Button>
			{/snippet}
		</DialogTrigger>
		<DialogContent class="max-h-[90vh] max-w-3xl">
			<DialogHeader>
				<DialogTitle>項目を編集</DialogTitle>
				<DialogDescription>公開状態や表示順などの設定を編集します。</DialogDescription>
			</DialogHeader>
			<DialogBody class="grid gap-4">
			{#each ["名称", "カテゴリ", "公開状態", "表示順", "説明", "担当者", "開始日", "終了日", "通知設定", "タグ", "詳細設定", "注意事項", "内部メモ"] as label (label)}
					<Label class="grid gap-2">
						{label}
						<Input value={label === "名称" ? "サンプル項目" : ""} placeholder={`${label}を入力`} />
					</Label>
				{/each}
			</DialogBody>
			<DialogFooter class="shrink-0">
				<DialogClose>
					{#snippet child({ props })}
						<Button {...props} type="button" variant="outline">キャンセル</Button>
					{/snippet}
				</DialogClose>
				<Button type="button">保存</Button>
			</DialogFooter>
		</DialogContent>
	</Dialog>
</Story>

<Story name="Without Header Close Button" asChild>
	<Dialog>
		<DialogTrigger>
			{#snippet child({ props })}
				<Button variant="destructive" {...props}>削除確認</Button>
			{/snippet}
		</DialogTrigger>
		<DialogContent showCloseButton={false}>
			<DialogHeader>
				<DialogTitle>項目を削除</DialogTitle>
				<DialogDescription>削除すると復元できません。</DialogDescription>
			</DialogHeader>
			<DialogFooter class="mt-4">
				<DialogClose>
					{#snippet child({ props })}
						<Button {...props} type="button" variant="outline">キャンセル</Button>
					{/snippet}
				</DialogClose>
				<Button type="button" variant="destructive">削除</Button>
			</DialogFooter>
		</DialogContent>
	</Dialog>
</Story>

{#snippet demo()}<SpacingDemo/>{/snippet}
<Story name="Body Spacing" asChild>{@render demo()}</Story>
<Story name="Padding Contract" tags={["!dev","!autodocs"]} asChild play={async({canvasElement})=>{
 const canvas=within(canvasElement);
 for(const mode of ["通常","レスポンシブ・PC","レスポンシブ・モバイル"])for(const override of [false,true]){
  const title=mode+"・"+(override?"下余白なし":"標準余白");
  await userEvent.click(canvas.getByRole("button",{name:title}));
  const dialog=await within(document.body).findByRole("dialog",{name:title});
  const body=dialog.querySelector<HTMLElement>("[data-padding-case]")!;
  const expected=override?0:16;
  await waitFor(()=>expect(parseFloat(getComputedStyle(body).paddingBottom)).toBe(expected));
  await waitFor(()=>expect(body.getBoundingClientRect().bottom-body.firstElementChild!.getBoundingClientRect().bottom).toBeCloseTo(expected,0));
  await userEvent.click(within(dialog).getByRole("button",{name:"入力欄を切り替える"}));
  await waitFor(()=>expect(body.getBoundingClientRect().bottom-body.firstElementChild!.getBoundingClientRect().bottom).toBeCloseTo(expected,0));
  if (!override && mode !== "レスポンシブ・モバイル") {
   const header=dialog.querySelector<HTMLElement>("[data-slot=dialog-header]")!;
   const headerGap=()=>body.getBoundingClientRect().top-header.getBoundingClientRect().bottom;
   await waitFor(()=>expect(headerGap()).toBeCloseTo(12,0));
   body.style.maxHeight="80px";
   (body.firstElementChild as HTMLElement).style.minHeight="200px";
   body.focus();
   body.scrollTop=48;
   await waitFor(()=>expect(body.scrollTop).toBeGreaterThan(0));
   await expect(body).toHaveFocus();
   await waitFor(()=>expect(headerGap()).toBeCloseTo(12,0));
  }
  await userEvent.click(within(dialog).getByRole("button",{name:"閉じる"}));
  await waitFor(()=>expect(within(document.body).queryByRole("dialog",{name:title})).not.toBeInTheDocument());
  await waitFor(()=>expect(getComputedStyle(document.body).pointerEvents).not.toBe("none"));
 }
}}>{@render demo()}</Story>
