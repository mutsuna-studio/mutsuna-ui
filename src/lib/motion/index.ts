import { motionTokens } from "./tokens.generated.js";

export { motionTokens };
export type MotionEasing = readonly [number, number, number, number];
export type MotionPreset = { readonly duration: number; readonly easing: string };

const easing = (value: MotionEasing) => `cubic-bezier(${value.join(", ")})`;

/** Framework independent defaults. CSS variables allow per-surface customization. */
export const motionPresets = {
  reorder: { duration: motionTokens.duration.reorder, easing: easing(motionTokens.easing.reorder) },
  content: { duration: motionTokens.duration.content, easing: easing(motionTokens.easing.standard) },
  layout: { duration: motionTokens.duration.layout, easing: easing(motionTokens.easing.standard) },
  navigation: { duration: motionTokens.duration.navigation, easing: easing(motionTokens.easing.navigation) },
  highlight: { duration: motionTokens.duration.highlight, easing: easing(motionTokens.easing.emphasized) },
} as const satisfies Record<string, MotionPreset>;

export type MotionPresetName = keyof typeof motionPresets;
