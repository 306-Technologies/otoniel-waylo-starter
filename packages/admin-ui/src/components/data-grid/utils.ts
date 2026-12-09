import type { KeyboardEvent } from "react";

import type { DataGridCoordinates } from "./types";

export const generateCellId = ({ row, col }: DataGridCoordinates) =>
  `cell-${row}-${col}`;

export const isCellMatch = (
  left: DataGridCoordinates | null,
  right: DataGridCoordinates | null,
) => {
  if (!left || !right) {
    return false;
  }

  return left.row === right.row && left.col === right.col;
};

export const isSpecialFocusKey = (event: KeyboardEvent) => {
  return (
    event.key === "Enter" ||
    event.key === "Escape" ||
    event.key === "Tab" ||
    event.key === "ArrowUp" ||
    event.key === "ArrowDown" ||
    event.key === "ArrowLeft" ||
    event.key === "ArrowRight"
  );
};
