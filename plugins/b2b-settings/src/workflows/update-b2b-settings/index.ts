import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { emitEventStep } from "@medusajs/medusa/core-flows"
import {
  upsertB2BSettingsStep,
  type UpsertB2BSettingsInput,
} from "./steps/upsert-b2b-settings"

// Changes the tenant settings sent and leaves the rest on their stored
// value or default. Emits b2b-setting.updated with the changed keys.
export const updateB2BSettingsWorkflow = createWorkflow(
  "update-b2b-settings",
  function (input: UpsertB2BSettingsInput) {
    const keys = upsertB2BSettingsStep(input)
    const data = transform({ keys }, ({ keys }) => ({ keys }))
    emitEventStep({ eventName: "b2b-setting.updated", data })

    return new WorkflowResponse(keys)
  }
)
