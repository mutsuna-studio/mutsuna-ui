#!/usr/bin/env node
import { syncCLI } from "./interaction-upstream-cli.mjs";
await syncCLI({ command: "use-gesture", configFile: "use-gesture-upstream.json", rootEnv: "MUTSUNA_UI_USE_GESTURE_ROOT" });
