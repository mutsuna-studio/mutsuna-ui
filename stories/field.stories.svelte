<script module lang="ts">
import { defineMeta } from "@storybook/addon-svelte-csf";
import Checkbox from "@mutsuna/ui/checkbox/checkbox.svelte";
import Input from "@mutsuna/ui/input/input.svelte";
import Field from "@mutsuna/ui/field/field.svelte";
import FieldContent from "@mutsuna/ui/field/field-content.svelte";
import FieldDescription from "@mutsuna/ui/field/field-description.svelte";
import FieldError from "@mutsuna/ui/field/field-error.svelte";
import FieldGroup from "@mutsuna/ui/field/field-group.svelte";
import FieldLabel from "@mutsuna/ui/field/field-label.svelte";
import FieldLegend from "@mutsuna/ui/field/field-legend.svelte";
import FieldSet from "@mutsuna/ui/field/field-set.svelte";

const { Story } = defineMeta({
  title: "Components/Forms/Field",
  component: Field,
  tags: ["autodocs"],
});
</script>

<Story name="Default" asChild>
	<FieldGroup class="max-w-xl">
		<Field>
			<FieldLabel for="field-display-name">表示名</FieldLabel>
			<Input id="field-display-name" value="六名工房 岡崎店" />
			<FieldDescription>利用者向けページと管理画面に表示されます。</FieldDescription>
		</Field>
		<Field data-invalid="true">
			<FieldLabel for="field-code">識別コード</FieldLabel>
			<Input id="field-code" aria-invalid="true" value="" placeholder="例: okazaki" />
			<FieldError errors={[undefined, { message: "識別コードを入力してください。" }]} />
		</Field>
		<FieldLabel>
			<Field orientation="horizontal">
				<Checkbox aria-labelledby="field-notification-label" />
				<FieldContent>
					<span id="field-notification-label">予約の変更をメールで通知する</span>
					<FieldDescription>予約日時が変わったときに受け取ります。</FieldDescription>
				</FieldContent>
			</Field>
		</FieldLabel>
	</FieldGroup>
</Story>

<Story name="Horizontal" asChild>
	<FieldGroup class="max-w-xl">
		<Field orientation="horizontal">
			<FieldLabel>公開状態</FieldLabel>
			<Checkbox checked aria-label="公開状態" />
			<FieldContent>
				<FieldDescription>公開すると利用者がこの項目を確認できます。</FieldDescription>
			</FieldContent>
		</Field>
	</FieldGroup>
</Story>

<Story name="Field Set" asChild>
	<FieldSet class="max-w-xl">
		<FieldLegend>通知設定</FieldLegend>
		<FieldDescription>変更時に通知する対象を選びます。</FieldDescription>
		<FieldGroup>
			<Field orientation="horizontal">
				<Checkbox checked aria-label="担当者へ通知" />
				<FieldLabel>担当者へ通知</FieldLabel>
			</Field>
			<Field orientation="horizontal">
				<Checkbox aria-label="利用者へ控えを送信" />
				<FieldLabel>利用者へ控えを送信</FieldLabel>
			</Field>
		</FieldGroup>
	</FieldSet>
</Story>
