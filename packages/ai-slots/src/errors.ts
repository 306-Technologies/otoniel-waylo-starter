// The key was refused. The merchant has to fix it, so this alerts them.
export class WayloAiKeyError extends Error {
  constructor(message = "Waylo AI refused the API key") {
    super(message)
    this.name = "WayloAiKeyError"
  }
}

// Waylo AI couldn't answer. Transient, so the slot shows its error state and the next page view tries again.
export class WayloAiUnavailableError extends Error {
  constructor(message = "Waylo AI is unavailable") {
    super(message)
    this.name = "WayloAiUnavailableError"
  }
}
