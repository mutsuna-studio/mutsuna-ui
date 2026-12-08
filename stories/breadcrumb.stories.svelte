<script module lang="ts">
import { defineMeta } from "@storybook/addon-svelte-csf";
import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@mutsuna/ui/breadcrumb";

const { Story } = defineMeta({
  title: "Components/Navigation/Breadcrumb",
  component: Breadcrumb,
  tags: ["autodocs"],
});
</script>

<Story name="Default" asChild>
	<div class="grid w-fit gap-4">
		<Breadcrumb>
			<BreadcrumbList>
				<BreadcrumbItem><BreadcrumbLink href="/">管理画面</BreadcrumbLink></BreadcrumbItem>
				<BreadcrumbSeparator />
				<BreadcrumbItem><BreadcrumbLink href="/organization">組織設定</BreadcrumbLink></BreadcrumbItem>
				<BreadcrumbSeparator />
				<BreadcrumbItem><BreadcrumbPage>メンバー</BreadcrumbPage></BreadcrumbItem>
			</BreadcrumbList>
		</Breadcrumb>
		<Breadcrumb dir="rtl" lang="ar" aria-label="مسار التنقل">
			<BreadcrumbList>
				<BreadcrumbItem><BreadcrumbLink href="/">الرئيسية</BreadcrumbLink></BreadcrumbItem>
				<BreadcrumbSeparator />
				<BreadcrumbItem><BreadcrumbLink href="/organization">الإعدادات</BreadcrumbLink></BreadcrumbItem>
				<BreadcrumbSeparator />
				<BreadcrumbItem><BreadcrumbPage>الأعضاء</BreadcrumbPage></BreadcrumbItem>
			</BreadcrumbList>
		</Breadcrumb>
	</div>
</Story>

<Story name="Collapsed" asChild>
	<Breadcrumb>
		<BreadcrumbList>
			<BreadcrumbItem><BreadcrumbLink href="/">管理画面</BreadcrumbLink></BreadcrumbItem>
			<BreadcrumbSeparator />
			<BreadcrumbItem><BreadcrumbEllipsis /></BreadcrumbItem>
			<BreadcrumbSeparator />
			<BreadcrumbItem><BreadcrumbPage>予約詳細</BreadcrumbPage></BreadcrumbItem>
		</BreadcrumbList>
	</Breadcrumb>
</Story>
