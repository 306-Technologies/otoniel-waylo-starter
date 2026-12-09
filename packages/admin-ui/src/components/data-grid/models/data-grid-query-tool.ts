import type { DataGridCoordinates } from "../types";
import { generateCellId } from "../utils";

export class DataGridQueryTool {
  private readonly containers = new Map<string, HTMLDivElement>();

  registerContainer(
    coordinates: DataGridCoordinates,
    container: HTMLDivElement | null,
  ) {
    const id = generateCellId(coordinates);

    if (!container) {
      this.containers.delete(id);
      return;
    }

    this.containers.set(id, container);
  }

  getContainer(coordinates: DataGridCoordinates) {
    return this.containers.get(generateCellId(coordinates)) || null;
  }
}
