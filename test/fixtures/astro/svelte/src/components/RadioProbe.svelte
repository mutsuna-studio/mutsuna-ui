<script lang="ts">
import { Radio } from "@mutsuna/ui/radio";
import { RadioGroup, RadioGroupItem } from "@mutsuna/ui/radio-group";

let frequency = $state("daily");
let format = $state<string>();
let changes = $state(0);
</script>

<form id="radio-probe" onsubmit={event => event.preventDefault()}>
  <RadioGroup name="frequency" bind:value={frequency} onValueChange={() => changes++}>
    <legend>Frequency</legend>
    <RadioGroupItem value="daily" label="Daily" />
    <RadioGroupItem value="off" disabled label="Off" />
    <RadioGroupItem value="weekly" label="Weekly" />
  </RadioGroup>
  <fieldset>
    <legend>Format</legend>
    <Radio name="format" bind:group={format} value="short" required label="Short" />
    <Radio name="format" bind:group={format} value="long" label="Long" />
  </fieldset>
  <RadioGroup name="blocked" value="no" disabled>
    <legend>Disabled</legend>
    <RadioGroupItem value="no" label="Blocked" />
  </RadioGroup>
  <output>{frequency}/{format ?? "-"}/{changes}</output>
  <button type="reset">Reset radios</button>
</form>
