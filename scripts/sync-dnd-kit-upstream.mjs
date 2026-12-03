#!/usr/bin/env node
import { syncCLI } from "./interaction-upstream-cli.mjs";
await syncCLI({ command: "dnd-kit", configFile: "dnd-kit-upstream.json", rootEnv: "MUTSUNA_UI_DND_KIT_ROOT" });
