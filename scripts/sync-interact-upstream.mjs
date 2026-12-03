#!/usr/bin/env node
import { syncCLI } from "./interaction-upstream-cli.mjs";
await syncCLI({ command: "interact", configFile: "interact-upstream.json", rootEnv: "MUTSUNA_UI_INTERACT_ROOT" });
