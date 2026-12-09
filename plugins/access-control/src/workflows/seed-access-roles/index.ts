import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { clearAccessCacheStep } from "../shared-steps/clear-access-cache"
import {
  assignBootstrapSuperAdminsStep,
  type AssignBootstrapSuperAdminsStepInput,
} from "./steps/assign-bootstrap-super-admins"
import { createDefaultAccessRolesStep } from "./steps/create-default-access-roles"

// Creates the system roles and, while nobody holds a role yet, makes the
// given users (or every user) Super Admins. Run by the migration script and
// for each new admin user. Safe to run again.
export const seedAccessRolesWorkflow = createWorkflow(
  "seed-access-roles",
  function (input: AssignBootstrapSuperAdminsStepInput) {
    createDefaultAccessRolesStep()
    const assignments = assignBootstrapSuperAdminsStep(input)
    clearAccessCacheStep()

    return new WorkflowResponse(assignments)
  }
)
