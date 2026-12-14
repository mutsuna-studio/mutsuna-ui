<script lang="ts">
import * as Alert from "@mutsuna/ui/alert-dialog";
import type { UnsavedChangesDialogProps } from "./types.js";

let {
  open = $bindable(false), ondiscard, returnFocus,
  title = "変更を破棄しますか？", description = "保存していない変更は失われます。",
  discardLabel = "変更を破棄",
}: UnsavedChangesDialogProps = $props();
</script>

<Alert.Root bind:open>
  <Alert.Content onCloseAutoFocus={(event) => {
    const target = returnFocus?.();
    if (target?.isConnected) {
      event.preventDefault();
      target.focus();
    }
  }}>
    <Alert.Header>
      <Alert.Title>{title}</Alert.Title>
      <Alert.Description>{description}</Alert.Description>
    </Alert.Header>
    <Alert.Footer>
      <Alert.Cancel>編集を続ける</Alert.Cancel>
      <Alert.Action variant="destructive" onclick={() => {
        open = false;
        ondiscard();
      }}>{discardLabel}</Alert.Action>
    </Alert.Footer>
  </Alert.Content>
</Alert.Root>
