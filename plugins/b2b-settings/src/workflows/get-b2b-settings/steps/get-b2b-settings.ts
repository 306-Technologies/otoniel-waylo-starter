import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { getB2BSettings } from "../../../settings/get-b2b-settings";

// Returns every tenant setting with defaults merged.
export const getB2BSettingsStep = createStep(
  "get-b2b-settings",
  async (_input: undefined, { container }) => {
    return new StepResponse(await getB2BSettings(container));
  },
);
