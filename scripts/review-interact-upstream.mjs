#!/usr/bin/env node
import { reviewCLI } from "./interaction-upstream-cli.mjs";
await reviewCLI({ id: "interactjs", command: "interact", rootEnv: "MUTSUNA_UI_INTERACT_ROOT" });
