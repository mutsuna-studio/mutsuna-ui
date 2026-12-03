/**
 * Adapted from interact.js auto-start/hold.ts (v1.10.28).
 * Copyright (c) 2012-present Taye Adeyemi <dev@taye.me>
 * MIT License; full notice is included in the package LICENSE.
 * Provenance and intentional differences: docs/interaction.md.
 */
export function createHold(options: { delay: number; onStart: () => void }) {
  let timer: ReturnType<typeof setTimeout> | undefined;

  function cancel() {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  }

  return {
    prepare() {
      cancel();
      timer = setTimeout(() => {
        timer = undefined;
        options.onStart();
      }, options.delay);
    },
    move(pointerWasMoved: boolean, duplicate: boolean) {
      // Mirrors interactions:move in auto-start/hold, without a plugin bus.
      if (timer !== undefined && pointerWasMoved && !duplicate) {
        cancel();
        return true;
      }
      return false;
    },
    cancel,
  };
}
