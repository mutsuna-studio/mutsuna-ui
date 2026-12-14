import { getContext, setContext } from "svelte";

interface RadioContext {
  readonly name: string;
  readonly form: string | undefined;
  readonly required: boolean;
  readonly disabled: boolean;
  readonly value: string | undefined;
  select(value: string): void;
}

const key = Symbol("radio-group");
export const provideRadioGroup = (group: RadioContext) => setContext(key, group);
export const useRadioGroup = () => getContext<RadioContext | undefined>(key);

// Read default state only after all listeners have had a chance to cancel reset.
export function onFormReset(owner: HTMLFormElement | null | undefined, restore: () => void) {
  if (!owner) return;
  function reset(event: Event) {
    queueMicrotask(() => {
      if (!event.defaultPrevented) restore();
    });
  }
  owner.addEventListener("reset", reset);
  return () => owner.removeEventListener("reset", reset);
}
