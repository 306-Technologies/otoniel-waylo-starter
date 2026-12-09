import type { RuleTarget } from "./types"

/** What removing a rule does, for the confirmation prompt. */
export const removalCopy = (target: RuleTarget, hasProductRule: boolean) => {
  if (target.kind === "product") {
    return {
      title: "Remove the rule for all variants?",
      description:
        "Variants without their own rule will be orderable in any quantity. Variants with their own rule keep it.",
      action: "Remove rule",
    }
  }
  if (hasProductRule) {
    return {
      title: "Remove this variant's override?",
      description: "The variant will follow the product's quantity rule again.",
      action: "Remove override",
    }
  }
  return {
    title: "Remove the quantity rules?",
    description: "Buyers will be able to order this variant in any quantity.",
    action: "Remove rule",
  }
}
