import type { DataGridColumnType } from "../types";

function convertToNumber(value: string | number): number {
  if (typeof value === "number") {
    return value;
  }

  const converted = Number(value);

  if (Number.isNaN(converted)) {
    throw new Error(`String "${value}" cannot be converted to number.`);
  }

  return converted;
}

function convertToBoolean(value: string | boolean) {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "undefined" || value === null) {
    return false;
  }

  const lowerValue = value.toLowerCase();

  if (lowerValue === "true" || lowerValue === "false") {
    return lowerValue === "true";
  }

  throw new Error(`String "${value}" cannot be converted to boolean.`);
}

function convertToString(value: unknown): string {
  if (typeof value === "undefined" || value === null) {
    return "";
  }

  return String(value);
}

export function convertArrayToPrimitive(
  values: unknown[],
  type: DataGridColumnType,
): unknown[] {
  switch (type) {
    case "number":
      return values.map((value) => {
        if (value === "") {
          return value;
        }

        if (value == null) {
          return "";
        }

        return convertToNumber(value as string | number);
      });
    case "togglable-number":
      return values.map((value) => {
        if (typeof value === "object" && value && "quantity" in value) {
          return value;
        }

        return { quantity: value, checked: true, disabledToggle: false };
      });
    case "boolean":
      return values.map((value) => convertToBoolean(value as string | boolean));
    case "text":
      return values.map((value) => convertToString(value));
    default:
      throw new Error(`Unsupported target type "${type}".`);
  }
}
