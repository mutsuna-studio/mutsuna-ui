export type SaveState = "idle" | "dirty" | "saving" | "saved" | "error" | "conflict";

export interface SaveStatusProps {
  state: SaveState;
  message?: string;
  class?: string;
}

export type FormActionsProps = Omit<SaveStatusProps, "state"> & {
  state?: SaveState;
  saveLabel?: string;
  discardLabel?: string;
  ondiscard?: () => void;
  disabled?: boolean;
} & (
  | { onsave: () => void; form?: never }
  | { onsave?: never; form?: string }
);

export type SaveBarProps = FormActionsProps & {
  position?: "top" | "bottom" | "inline";
};

export interface UnsavedChangesDialogProps {
  open: boolean;
  ondiscard: () => void;
  title?: string;
  description?: string;
  discardLabel?: string;
  returnFocus?: () => HTMLElement | null;
}
