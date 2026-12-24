<script lang="ts">
import { AppShell, type ScrollFade } from "@mutsuna/ui/app-shell";
import { Button } from "@mutsuna/ui/button";
import { ScrollbarArea } from "@mutsuna/ui/scrollbar";
let { explicitPadding, explicitGutter, initiallyOpen = false, fragments = false }: { initiallyOpen?: boolean; explicitPadding?: "default" | "none"; explicitGutter?: "stable" | "auto" | "both-edges"; fragments?: boolean } = $props();
let scrollFade = $state<ScrollFade>("both");
import Home from "@lucide/svelte/icons/house";
let current = $state("one");
let runs = $state(0);
let clicks = $state(0);
</script>
{#snippet links()}<a href="#footer" class="inline-flex min-h-11 items-center">Shell footer link</a>{/snippet}
<AppShell footer={clicks ? undefined : links} mobileFrame={clicks === 2 ? "fixed" : undefined} {scrollFade} pageTitle="Shell workspace" contentPadding={explicitPadding} contentGutter={explicitGutter} sidebarOpen={initiallyOpen} contentClass={fragments ? "flex flex-col" : undefined}
    workspace={{activeWorkspaceId:current,workspaces:[{id:"one",name:"Workspace"},{id:"two",name:"Second space"}],onSelectWorkspace:id=>current=id}}
    account={{user:{name:"Shell user",email:"user@example.com"}}}
    groups={[{id:"group",label:"Pages",items:[
      {id:"home",label:"Navigation",icon:Home,active:true,href:"#home"},
      {id:"action",label:"Run action",icon:Home,onSelect:()=>runs++},
      {id:"blocked",label:"Unavailable",icon:Home,onSelect:()=>runs++,disabled:true}
    ]}]}>
  {#snippet headerActions()}<Button variant="outline" onclick={() => clicks++}>Shell action</Button>
    <select aria-label="Fade direction" bind:value={scrollFade}>
      {#each ["both", "top", "bottom", "none"] as direction (direction)}
        <option value={direction}>{direction}</option>
      {/each}
    </select>{/snippet}
  {#if fragments}
    <ScrollbarArea role="region" aria-label="Shell workspace" gutter="stable" class="flex h-full min-h-0 min-w-0 flex-col gap-4 overflow-auto px-2 sm:p-4 sm:pt-0">
      <section class="shrink-0" style="min-height:840px">
        <a href="#shell-anchor-target">Jump to settings</a>
      </section>
      <section id="shell-anchor-target" aria-labelledby="shell-anchor-heading" class="flex shrink-0 scroll-mt-6 flex-col justify-between" style="min-height:340px">
        <h2 id="shell-anchor-heading">Workspace settings</h2>
        <div>
          <span class="sr-only">Workspace setting description</span>
          <Button>Workspace setting</Button>
        </div>
      </section>
    </ScrollbarArea>
  {:else}
    <section class="mutsuna-message-scroll-fade" aria-label="Shell workspace" style="height:100%;overflow:auto">
      <div style="min-height:1600px;padding:16px"><Button>Workspace action</Button><p>Workspace content</p><output aria-label="Runs">{runs}</output><output aria-label="Shell action count">{clicks}</output></div>
    </section>
  {/if}
</AppShell>
