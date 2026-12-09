import { valuesAt } from "./values"

// `{{data.total}}` style placeholders. Unknown paths render empty; lists
// render comma-separated. No expressions, so a template can't run code.
// Slack reads <...> as links and mentions (<!channel>), and buyers choose
// some values (names), so their text is escaped.
export const escapeSlackText = (value: string): string =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

export function renderTemplate(
  template: string,
  payload: unknown,
  escape: (value: string) => string = (value) => value
): string {
  return template.replace(/\{\{\s*([A-Za-z0-9_.-]+)\s*\}\}/g, (_match, path: string) =>
    valuesAt(payload, path)
      .filter((value) => value !== null && value !== undefined)
      .map((value) => escape(typeof value === "object" ? JSON.stringify(value) : String(value)))
      .join(", ")
  )
}
