/**
 * Movement/duplicate handling references interact.js core/Interaction.ts v1.10.28.
 * Copyright (c) 2012-present Taye Adeyemi <dev@taye.me> — MIT; see package LICENSE.
 * Mutsuna keeps its inclusive thresholds and owns the activation phases.
 */
import { distance, type Point } from "./geometry.js";
import { createHold } from "./interact/hold.js";

type Phase = "idle" | "pending" | "armed" | "active";

interface DragActivationOptions {
  readonly distance: number;
  readonly holdDelay: number;
  readonly holdTolerance: number;
  readonly onHold: () => void;
}

/** Recognizes a drag without owning DOM events, pointer capture or component data. */
export function createDragActivation(options: DragActivationOptions) {
  let phase: Phase = "idle";
  let origin: Point | undefined;
  let previous: Point | undefined;
  const holdTimer = createHold({
    delay: options.holdDelay,
    onStart() {
      phase = "active";
      options.onHold();
    },
  });

  function cancel() {
    holdTimer.cancel();
    phase = "idle";
    origin = undefined;
    previous = undefined;
  }

  return {
    get phase() { return phase; },
    begin(point: Point, hold: boolean) {
      cancel();
      origin = { x: point.x, y: point.y };
      previous = origin;
      phase = hold ? "pending" : "armed";
      if (hold) holdTimer.prepare();
    },
    move(point: Point): Phase | "cancelled" {
      if (!origin) return phase;
      const moved = distance(origin, point);
      const duplicate = previous?.x === point.x && previous.y === point.y;
      previous = { x: point.x, y: point.y };
      if (phase === "pending" && holdTimer.move(moved >= options.holdTolerance, duplicate)) {
        cancel();
        return "cancelled";
      }
      if (phase === "armed" && moved >= options.distance) phase = "active";
      return phase;
    },
    cancel,
  };
}
