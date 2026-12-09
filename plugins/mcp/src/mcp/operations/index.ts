import { z } from "@medusajs/framework/zod"
import core from "./core.json"
import { OperationSchema } from "./schema"
import waylo from "./waylo.json"

// Parsed once at load, so a bad generated entry fails at boot, not mid-call.
export const OPERATIONS = z.array(OperationSchema).parse([...waylo, ...core])
