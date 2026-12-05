<script lang="ts">
  import * as Drawer from '@mutsuna/ui/drawer';

  const directions = ['bottom', 'top', 'left', 'right'] as const;
</script>

{#each directions as direction (direction)}
  <Drawer.Root {direction} closeThreshold={0.15} scrollLockTimeout={0}>
    <Drawer.Trigger>Open {direction}</Drawer.Trigger>
    <Drawer.Content style="background-color: rgb(29, 78, 216); color: white;">
      <Drawer.Header>
        <Drawer.Title>{direction} drawer</Drawer.Title>
        <Drawer.Description>Pull toward or away from the edge.</Drawer.Description>
      </Drawer.Header>
      <div data-drawer-drag-surface class="min-h-32 flex-1"></div>
      <Drawer.Close>Close</Drawer.Close>
    </Drawer.Content>
  </Drawer.Root>
{/each}
