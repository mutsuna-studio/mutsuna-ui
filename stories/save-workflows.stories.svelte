<script module lang="ts">
import { defineMeta } from "@storybook/addon-svelte-csf";
import NotificationSettings from "./save-notifications.svelte";
import TeamList from "./save-team-list.svelte";
import ReportNotes from "./save-report-notes.svelte";

const { Story } = defineMeta({
  title: "Patterns/Save Workflows",
  parameters: { controls: { disable: true }, options: { showPanel: false } },
});
</script>

<Story name="Notification settings" asChild>
  <NotificationSettings />
</Story>

<Story name="Team list" asChild>
  <TeamList />
</Story>

<Story name="Report notes" asChild>
  <ReportNotes />
</Story>

<Story name="Report notes retry" asChild>
  <ReportNotes failFirst />
</Story>
