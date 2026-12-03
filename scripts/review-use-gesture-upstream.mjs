#!/usr/bin/env node
import { reviewCLI } from "./interaction-upstream-cli.mjs";
await reviewCLI({ id: "use-gesture", command: "use-gesture", rootEnv: "MUTSUNA_UI_USE_GESTURE_ROOT" });
