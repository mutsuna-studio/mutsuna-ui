#!/usr/bin/env node
import { reviewCLI } from "./interaction-upstream-cli.mjs";
await reviewCLI({ id: "dnd-kit", command: "dnd-kit", rootEnv: "MUTSUNA_UI_DND_KIT_ROOT" });
