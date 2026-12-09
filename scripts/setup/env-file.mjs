// Fills `KEY=` lines of a .env template and keeps every comment, so the written file still documents itself.
export function renderEnv(template, values) {
  const seen = new Set()
  const lines = template.split("\n").map((line) => {
    const match = line.match(/^\s*#?\s*([A-Z][A-Z0-9_]*)=/)
    if (!match || !(match[1] in values)) {
      return line
    }
    seen.add(match[1])
    return `${match[1]}=${formatValue(values[match[1]])}`
  })
  const extra = Object.keys(values).filter((key) => !seen.has(key))
  return [...lines, ...extra.map((key) => `${key}=${formatValue(values[key])}`)].join("\n")
}

function formatValue(value) {
  const text = String(value ?? "")
  return /[\s#"'$]/.test(text) ? JSON.stringify(text) : text
}

export function isUrl(value, protocols) {
  try {
    return protocols.includes(new URL(value).protocol.replace(/:$/, ""))
  } catch {
    return false
  }
}

// postgres://user:pass@host:5432/db -> "db"
export function databaseName(url) {
  return new URL(url).pathname.replace(/^\//, "")
}
