<script lang="ts">
import { Calendar as CalendarPrimitive } from "bits-ui";
import { parseDate } from "@internationalized/date";
import { MonthSelect, YearSelect } from "@mutsuna/ui/calendar";
import { Input, SelectValue } from "@mutsuna/ui";
import * as Select from "@mutsuna/ui/select";
import * as Menu from "@mutsuna/ui/dropdown-menu";
import * as Breadcrumb from "@mutsuna/ui/breadcrumb";
import * as Field from "@mutsuna/ui/field";
import { Checkbox } from "@mutsuna/ui/checkbox";
import { Toaster, showToast } from "@mutsuna/ui/sonner";

let date = $state(parseDate("2026-08-02"));
let files = $state<FileList | null>(null);
let selectValue = $state("room-1");
let menuChoice = $state("");
const selectOptions = [
  { value: "room-1", label: "Amsterdam" },
  { value: "room-2", label: "Zurich" },
];
</script>

<main class="grid max-w-lg gap-6 p-4">
  <CalendarPrimitive.Root type="single" bind:placeholder={date} locale="en-US">
    <div class="flex gap-2 [--cell-size:2rem]">
      <YearSelect aria-label="Calendar year" years={[2027, 2028]} />
      <MonthSelect aria-label="Calendar month" months={[1, 2]} monthFormat="long" />
    </div>
  </CalendarPrimitive.Root>
  <output data-calendar-date>{date.toString()}</output>

  <form aria-label="Attachment">
    <label for="upstream-files">File upload</label>
    <Input id="upstream-files" type="file" name="attachment" bind:files />
    <output data-upload-name>{files?.[0]?.name ?? "Empty"}</output>
  </form>

  <Select.Root type="single" items={selectOptions} bind:value={selectValue}>
    <Select.Trigger aria-label="Meeting room"><SelectValue /></Select.Trigger>
    <Select.Content>
      <Select.Item value="room-1" label="Amsterdam">Room A</Select.Item>
      <Select.Item value="room-2" label="Zurich">Room Z</Select.Item>
    </Select.Content>
  </Select.Root>
  <output data-room-value>{selectValue}</output>

  <div dir="rtl">
    <Breadcrumb.Breadcrumb>
      <Breadcrumb.BreadcrumbList>
        <Breadcrumb.BreadcrumbItem><Breadcrumb.BreadcrumbLink href="/">الرئيسية</Breadcrumb.BreadcrumbLink></Breadcrumb.BreadcrumbItem>
        <Breadcrumb.BreadcrumbSeparator />
        <Breadcrumb.BreadcrumbItem><Breadcrumb.BreadcrumbPage>الإعدادات</Breadcrumb.BreadcrumbPage></Breadcrumb.BreadcrumbItem>
      </Breadcrumb.BreadcrumbList>
    </Breadcrumb.Breadcrumb>
    <Menu.Root dir="rtl">
      <Menu.Trigger>Open menu</Menu.Trigger>
      <Menu.Content aria-label="All options" portalProps={{ to: "#menu-layer" }} class="w-44">
        <Menu.Sub>
          <Menu.SubTrigger>Manage status</Menu.SubTrigger>
          <Menu.SubContent aria-label="Status options">
            <Menu.Item onclick={() => menuChoice = "Published"}>Publish</Menu.Item>
          </Menu.SubContent>
        </Menu.Sub>
        {#each Array.from({ length: 35 }, (_, i) => i + 1) as number (number)}
          <Menu.Item>Option {number}</Menu.Item>
        {/each}
      </Menu.Content>
    </Menu.Root>
    <div id="menu-layer"></div>
    <output data-menu-choice>{menuChoice}</output>
  </div>

  <Field.Label>
    <Field.Field orientation="horizontal">
      <Checkbox />
      <Field.Content>Notify me</Field.Content>
    </Field.Field>
  </Field.Label>
  <Field.FieldError errors={[undefined, {}]} />
  <Field.FieldError errors={[undefined, { message: "A value is required." }]} />
  <Toaster duration={10000} closeButton visibleToasts={3} expand />
  <button type="button" onclick={() => {
    showToast("File uploaded");
    showToast("Settings saved", "Changes will apply to the next booking.");
    showToast("Sync started");
  }}>Send notifications</button>
  <fieldset disabled>
    <legend>Read-only controls</legend>
    <Select.Root type="single">
      <Select.Trigger aria-label="Unavailable tier">Choose tier</Select.Trigger>
      <Select.Content><Select.Item value="one">One</Select.Item></Select.Content>
    </Select.Root>
    <Menu.Root>
      <Menu.Trigger>Unavailable actions</Menu.Trigger>
      <Menu.Content><Menu.Item>Archive</Menu.Item></Menu.Content>
    </Menu.Root>
  </fieldset>
</main>
