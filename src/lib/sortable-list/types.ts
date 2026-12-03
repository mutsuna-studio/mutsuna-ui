export type SortableListDragHandleProps = {
  draggable: boolean;
  ondragstart: (event: DragEvent) => void;
  ondragend: () => void;
  /** Long press the handle to reorder on touch devices. */
  ontouchstart?: (event: TouchEvent) => void;
};

export type SortableListControls = {
  dragHandleProps: SortableListDragHandleProps;
  canMoveUp: boolean;
  canMoveDown: boolean;
  moveUp: () => void;
  moveDown: () => void;
  locked: boolean;
};
