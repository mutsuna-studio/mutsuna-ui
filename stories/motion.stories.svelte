<script module lang="ts">
import { defineMeta } from "@storybook/addon-svelte-csf";
import Preview from "./motion-preview.svelte";
const { Story } = defineMeta({ title: "Foundations/Motion", component: Preview, tags: ["autodocs"] });
</script>

<Story name="Preview" asChild><Preview /></Story>
