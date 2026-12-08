import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";

const packageRoot = join(import.meta.dirname, "..");
const packageJson = JSON.parse(await readFile(join(packageRoot, "package.json"), "utf8"));
const temporaryRoot = await mkdtemp(join(tmpdir(), "mutsuna-ui-consumer-"));
const packedDirectory = join(temporaryRoot, "packed");
const consumerDirectory = join(temporaryRoot, "consumer");

function run(command, args, cwd) {
  execFileSync(command, args, {
    cwd,
    encoding: "utf8",
    stdio: "inherit",
  });
}

try {
  await mkdir(packedDirectory, { recursive: true });
  await mkdir(join(consumerDirectory, "src"), { recursive: true });

  run("pnpm", ["run", "build"], packageRoot);
  const packOutput = execFileSync("npm", ["pack", "--json", "--ignore-scripts", "--pack-destination", packedDirectory], {
    cwd: packageRoot,
    encoding: "utf8",
  });
  const [{ filename, files }] = JSON.parse(packOutput);
  if (typeof filename !== "string") {
    throw new Error("npm pack did not return a tarball filename");
  }
  const leakedDevelopmentFiles = (files ?? [])
    .map((file) => file.path)
    .filter((path) => path.startsWith("upstream/") || path.startsWith("scripts/") || path.startsWith(".github/"));
  if (leakedDevelopmentFiles.length > 0) {
    throw new Error(`npm package contains upstream synchronization files: ${leakedDevelopmentFiles.join(", ")}`);
  }
  assert.ok(files?.some(({ path }) => path === "dist/address-input/address-format.LICENSE.txt"),
    "the address metadata license must be included in the tarball");
  const tarballPath = join(packedDirectory, basename(filename));

  await writeFile(
    join(consumerDirectory, "package.json"),
    `${JSON.stringify(
      {
        name: "mutsuna-ui-consumer-smoke",
        private: true,
        type: "module",
        scripts: {
          build: "vite build",
        },
        dependencies: {
          "@mutsuna/ui": `file:${tarballPath}`,
          "@internationalized/date": packageJson.dependencies["@internationalized/date"],
        },
        devDependencies: {
          "@sveltejs/vite-plugin-svelte": packageJson.devDependencies["@sveltejs/vite-plugin-svelte"],
          "@tailwindcss/vite": packageJson.devDependencies["@tailwindcss/vite"],
          svelte: packageJson.peerDependencies.svelte,
          tailwindcss: packageJson.peerDependencies.tailwindcss,
          vite: packageJson.devDependencies.vite,
        },
      },
      null,
      2,
    )}\n`,
  );
  await writeFile(join(consumerDirectory, "index.html"), '<div id="app"></div><script type="module" src="/src/main.ts"></script>\n');
  await writeFile(
    join(consumerDirectory, "vite.config.ts"),
    'import { svelte } from "@sveltejs/vite-plugin-svelte";\nimport tailwindcss from "@tailwindcss/vite";\nimport { defineConfig } from "vite";\n\nexport default defineConfig({ plugins: [tailwindcss(), svelte()] });\n',
  );
  await writeFile(
    join(consumerDirectory, "src/main.ts"),
    'import "@mutsuna/ui/theme.css";\nimport { mount } from "svelte";\nimport App from "./App.svelte";\n\nmount(App, { target: document.getElementById("app")! });\n',
  );
  await writeFile(join(consumerDirectory, "src/ChatQuickStart.svelte"), await readFile(join(packageRoot, "docs/examples/chat-basic.svelte"), "utf8"));
  await writeFile(
    join(consumerDirectory, "src/App.svelte"),
    `<script lang="ts">
import ChatQuickStart from "./ChatQuickStart.svelte";
import { DatePicker } from "@mutsuna/ui/date-picker";
import { normalizeNumericInput } from "@mutsuna/ui/rolling-text/numeric-input.js";
import { getCalendarDayColorClass } from "@mutsuna/ui/calendar/calendar-day-color.js";
import { parseDate } from "@internationalized/date";
import { parseDateTimeInput, type ExcelDateSystem } from "@mutsuna/ui/date-time-input";
import { EditableText, type EditableTextCommit, type EditableTextProps } from "@mutsuna/ui/editable-text";
import { Input } from "@mutsuna/ui/input";
import { AddressInput } from "@mutsuna/ui/address-input";
import { Textarea } from "@mutsuna/ui/textarea";
import { CycleSelect } from "@mutsuna/ui/cycle-select";
import { RollingText, wheelNavigation } from "@mutsuna/ui/rolling-text";
import { ColorPicker } from "@mutsuna/ui/color-picker";
import { Button } from "@mutsuna/ui/button";
import { AdminPage, AdminPageHeader, AdminPanel } from "@mutsuna/ui/admin-layout";
import { AdminShellFrame, type AdminShellFrameProps } from "@mutsuna/ui/admin-shell-frame";
const shellProps = { pageTitle: "External consumer" } satisfies Pick<AdminShellFrameProps, "pageTitle">;
import { CustomerAvatar } from "@mutsuna/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@mutsuna/ui/card";
import { BusinessHoursFields, type BusinessHourDraft, weekdayLabels, weekdays } from "@mutsuna/ui/business-hours-fields";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@mutsuna/ui/dialog";
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "@mutsuna/ui/drawer";
import { ResponsiveDialog, ResponsiveDialogContent, ResponsiveDialogTitle, ResponsiveDialogTrigger } from "@mutsuna/ui/responsive-dialog";
import { FormTemplateEditor, type EditorField } from "@mutsuna/ui/form-template-editor";
import { MarkdownTextEditor } from "@mutsuna/ui/markdown";
import { Loading, LoadingMorphingInfinity } from "@mutsuna/ui/loading";
import { Progress, type ProgressProps } from "@mutsuna/ui/progress";
import { ScrollbarArea } from "@mutsuna/ui/scrollbar";
import { Sidebar, SidebarContent } from "@mutsuna/ui/sidebar";
import { SidebarUserMenu, SidebarWorkspaceSwitcher } from "@mutsuna/ui/sidebar-identity";
import { Slider } from "@mutsuna/ui/slider";
import { showSuccessToast } from "@mutsuna/ui/sonner";
import { readFormActionToast } from "@mutsuna/ui/sveltekit-form";
import { TemplateInsertMenu } from "@mutsuna/ui/template-insert-menu";
import { ThemeProvider, findThemeTemplate, type ThemeTemplateKey } from "@mutsuna/ui/theme";
import { cn } from "@mutsuna/ui/utils";

const editableProps: EditableTextProps = { editOn: "doubleClick", onCommit: (_detail: EditableTextCommit) => undefined };
const progressProps = { value: 13, max: 20, "aria-label": "External upload" } satisfies ProgressProps;
let fields = $state<EditorField[]>([
  { kind: "fixed", key: "name", label: "Name", type: "text", required: true, enabled: true, options: [] },
]);
let businessHours = $state<BusinessHourDraft[]>(
  weekdays.map((weekday) => ({ weekday, label: weekdayLabels[weekday], isOpen: false, opensAt: "09:00", closesAt: "18:00" })),
);
let holidayDates = $state("");
let holidayIsOpen = $state(false);
let holidayOpensAt = $state("09:00");
let holidayClosesAt = $state("18:00");
let holidayPriority = $state(true);
let sliderValue = $state(50);
const dateSystem: ExcelDateSystem = "1900";
const parsedExcelMonth = parseDateTimeInput("46278", "month", { excelDateSystem: dateSystem });
const actionToast = readFormActionToast({ status: "success", message: "Shared form action" });
</script>

<EditableText {...editableProps} value="Editable label">
  {#snippet trigger({ value, props })}<Button {...props}>{value}</Button>{/snippet}
</EditableText>
<div class="h-[32rem]"><ChatQuickStart /></div>
<DatePicker precision="month" ariaLabel="対象年月" value="2026-09" />
<Input label="表示名" name="displayName" />
<AddressInput name="address" fixedCountry="JP" hideStaticCountry />
<Textarea label="説明" name="description" />
<CycleSelect ariaLabel="表示" options={[{ value: "a", label: "A" }, { value: "b", label: "B" }]} />
<span use:wheelNavigation={{ onNext: () => undefined }}><RollingText value="External rolling text" widthValues={["External rolling text", "A wider external rolling text"]} align="center" /></span>
<ColorPicker value="#191A22" name="themeColor" />
<span hidden data-legacy-numeric={normalizeNumericInput("２０２９", 4)} data-legacy-accent={Boolean(getCalendarDayColorClass(parseDate("2026-10-04")))}></span>
<ThemeProvider theme={findThemeTemplate("github" satisfies ThemeTemplateKey)}>
  <AdminShellFrame {...shellProps}>
    {#snippet sidebar()}
      <Sidebar>
        <SidebarWorkspaceSwitcher
          workspaces={[{ id: "external", name: "External workspace", description: "Pro" }]}
          activeWorkspaceId="external"
          activeDescription="Pro"
        />
        <SidebarContent class="p-4">External navigation</SidebarContent>
        <SidebarUserMenu user={{ name: "External user", email: "user@example.com" }} />
      </Sidebar>
    {/snippet}
    {#snippet footer()}<span>External footer</span>{/snippet}
    <div class="h-full min-h-0 overflow-auto">
    <AdminPage class="max-w-3xl">
      <AdminPageHeader description="Installed from the published tarball" />
      <AdminPanel title="Shared admin layout" description={actionToast?.message}>
      <Card class="max-w-md">
        <CardHeader><CardTitle>External consumer</CardTitle></CardHeader>
        <CardContent class={cn("grid", "gap-4")}>
      <CustomerAvatar id="external-customer" name="External customer" />
      <Loading variant="dots" label="External consumer loading" />
      <LoadingMorphingInfinity label="External consumer morphing loading" />
      <Progress {...progressProps} />
      <Slider
        type="single"
        bind:value={sliderValue}
        min={0}
        max={100}
        aria-label="External slider"
        thumbLabels={["External slider value"]}
        getThumbValueText={(value) => \`\${value}%\`}
      />
      <Button type="button" onclick={() => showSuccessToast("Shared toast", "Visible message", { detail: "Hidden detail" })}>Toast</Button>
      <Dialog>
        <DialogTrigger>
          {#snippet child({ props })}<Button {...props}>Open</Button>{/snippet}
        </DialogTrigger>
        <DialogContent><DialogTitle>Installed from tarball</DialogTitle></DialogContent>
      </Dialog>
      <Drawer>
        <DrawerTrigger>
          {#snippet child({ props })}<Button {...props}>Open drawer</Button>{/snippet}
        </DrawerTrigger>
        <DrawerContent><DrawerTitle>Installed drawer from tarball</DrawerTitle></DrawerContent>
      </Drawer>
      <ResponsiveDialog mode="desktop">
        <ResponsiveDialogTrigger>
          {#snippet child({ props })}<Button {...props}>Open responsive dialog</Button>{/snippet}
        </ResponsiveDialogTrigger>
        <ResponsiveDialogContent><ResponsiveDialogTitle>Responsive dialog from tarball</ResponsiveDialogTitle></ResponsiveDialogContent>
      </ResponsiveDialog>
      <ScrollbarArea gutter="auto" class="mt-4 h-20 overflow-y-auto">
        <div class="h-40">Themed scrollbar</div>
      </ScrollbarArea>
      <MarkdownTextEditor id="external-markdown" label="Markdown" value="## External" />
      <FormTemplateEditor bind:fields />
      <BusinessHoursFields
        title="Business hours"
        description="External consumer"
        presentation="section"
        bind:businessHours
        bind:holidayDates
        bind:holidayIsOpen
        bind:holidayOpensAt
        bind:holidayClosesAt
        bind:holidayPriority
      />
      <TemplateInsertMenu
        templates={[{ id: "profile", name: "Profile", category: "profile", payload: { title: "External" } }]}
        category="profile"
        onApply={() => undefined}
      />
        </CardContent>
      </Card>
      </AdminPanel>
    </AdminPage>
    </div>
  </AdminShellFrame>
</ThemeProvider>
`,
  );

  run("npm", ["install", "--no-audit", "--no-fund"], consumerDirectory);
  const instructionsPath = join(consumerDirectory, "AGENTS.md");
  const originalInstructions = "# Project rules\r\n\r\nKeep existing instructions.";
  await writeFile(instructionsPath, originalInstructions);
  const initArgs = ["exec", "--", "mutsuna-ui-init"];
  run("npm", initArgs, consumerDirectory);
  const initializedInstructions = await readFile(instructionsPath, "utf8");
  assert.ok(initializedInstructions.startsWith(`${originalInstructions}\r\n\r\n## Modern Web Guidance\r\n`));
  assert.match(initializedInstructions, /DISABLE_TELEMETRY=1 npx -y modern-web-guidance@latest search/);
  assert.match(initializedInstructions, /DISABLE_TELEMETRY=1 npx -y modern-web-guidance@latest retrieve/);
  assert.match(initializedInstructions, /## Mutsuna UI Guidance\r\n/);
  assert.match(initializedInstructions, /## Mutsuna UI Design Guidance\r\n/);
  assert.match(initializedInstructions, /pnpm exec mutsuna-ui-guide retrieve/);
  assert.match(initializedInstructions, /適用した指針・変更・確認結果を要約で短く報告する/);
  run("npm", initArgs, consumerDirectory);
  assert.equal(await readFile(instructionsPath, "utf8"), initializedInstructions);

  const newProjectDirectory = join(consumerDirectory, "new-project");
  await mkdir(newProjectDirectory);
  run("npm", [...initArgs, "new-project"], consumerDirectory);
  assert.match(await readFile(join(newProjectDirectory, "AGENTS.md"), "utf8"), /^# Agent Instructions\n\n## Modern Web Guidance\n/);

  const guide = (...args) => execFileSync("npm", ["exec", "--no", "--", "mutsuna-ui-guide", ...args], {
    cwd: consumerDirectory,
    encoding: "utf8",
  });
  assert.equal(guide("--version").trim(), packageJson.version);
  assert.equal(JSON.parse(guide("search", "保存中のボタン"))[0].id, "button-loading");
  assert.match(guide("retrieve", "button-loading"), /loading=\{saving\}/);
  assert.equal(JSON.parse(guide("search", "フォームレイアウト"))[0].id, "design-form");
  assert.match(guide("retrieve", "design-form"), /Guides \/ Design Guidance \/ Form/);
  assert.match(guide("retrieve", "design-guidance"), /ステップ3 — 照合して短く報告する/);
  assert.match(guide("retrieve", "design-review"), /最初の画面と全体を別々に見る/);
  assert.match(guide("retrieve", "design-review"), /文言を一つずつ取り除いて読み直す/);
  assert.match(guide("retrieve", "design-review"), /指針 → 実際に変えたこと → 確認条件と結果/);
  assert.equal(JSON.parse(guide("search", "画面の文言"))[0].id, "design-copy");
  assert.match(guide("retrieve", "design-copy"), /候補を一つずつ隠して読み直す/);
  assert.match(guide("retrieve", "design-stress"), /同じ画面幅でも狭い列/);
  assert.match(guide("retrieve", "design-layout"), /余白は足し合わせた結果で判断する/);
  assert.equal(JSON.parse(guide("search", "スライド設計"))[0].id, "design-slides");
  assert.match(guide("retrieve", "design-slides"), /固定ステージの制約を持ち込まない/);
  assert.equal(guide("retrieve", "design-sources").match(/^## \d\d /gm)?.length, 10);
  assert.match(guide("retrieve", "tooltip"), /dist\/tooltip\/index\.d\.ts/);

  run("node", ["--input-type=module", "--eval", `
    import assert from "node:assert/strict";
    import { normalizeNumericInput } from "@mutsuna/ui/rolling-text/numeric-input.js";
    import { getCalendarDayColorClass } from "@mutsuna/ui/calendar/calendar-day-color.js";
    import { parseDate } from "@internationalized/date";
    assert.equal(normalizeNumericInput("２０２９", 4), "2029");
    assert.ok(getCalendarDayColorClass(parseDate("2026-10-04")));
    for (const path of ["internal/rolling-text/numeric-input.js", "internal/calendar/day-color.js", "internal/responsive-overlay/context.svelte.js"]) {
      assert.throws(() => import.meta.resolve("@mutsuna/ui/" + path), { code: "ERR_PACKAGE_PATH_NOT_EXPORTED" });
    }
  `], consumerDirectory);
  run("npm", ["exec", "--", "mutsuna-ui-lint", "src"], consumerDirectory);
  await writeFile(join(consumerDirectory, "Bad.svelte"), `<script>import { Button } from '@mutsuna/ui/button';</script><Button loading><svg /></Button>`);
  const lintFailure = spawnSync("npm", ["exec", "--", "mutsuna-ui-lint", "Bad.svelte"], { cwd: consumerDirectory, encoding: "utf8" });
  if (lintFailure.status !== 1 || !lintFailure.stderr.includes("mutsuna/button-icon")) {
    throw new Error(`Packed lint command failed to reject child SVG: ${lintFailure.stderr}`);
  }

  run("npm", ["run", "build"], consumerDirectory);
} finally {
  await rm(temporaryRoot, { recursive: true, force: true });
}
