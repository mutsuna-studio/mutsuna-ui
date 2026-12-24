<script lang="ts">
import { AppShell } from "@mutsuna/ui/app-shell";
import { Button } from "@mutsuna/ui/button";
import { Badge } from "@mutsuna/ui/badge";
import { MessageSquare } from "@lucide/svelte";
import ChatScreenPreview from "./chat-screen-preview.svelte";
let { layout = "bubble", scenario = "conversation", submitOn = "mod-enter", longAnswer = false, simulateFailure = false }: { layout?: "timeline" | "bubble"; scenario?: "conversation" | "assistant"; submitOn?: "enter" | "mod-enter"; longAnswer?: boolean; simulateFailure?: boolean } = $props();
let conversation = $state({ title: "メッセージ", status: "" });
let showThreads = $state(false);
</script>
<AppShell pageTitle={conversation.title} sidebarOpen={false}
    workspace={{activeWorkspaceId:"chat",workspaces:[{id:"chat",name:"Workspace"}]}}
    groups={[{id:"chat",items:[{id:"messages",label:"メッセージ",icon:MessageSquare,active:true,href:"#messages"}]}]}>
  {#snippet headerActions()}
    {#if conversation.status}<Badge variant="secondary" class="shrink-0 text-[10px]">{conversation.status}</Badge>{/if}
    <Button variant="ghost" size="icon" icon={MessageSquare} aria-label="会話一覧を開く" class="md:hidden" onclick={() => showThreads = true} />
  {/snippet}
  <ChatScreenPreview {layout} {scenario} {submitOn} {longAnswer} {simulateFailure} showHeader={false} embedded bind:showThreads onConversationChange={value => conversation = value} />
</AppShell>
