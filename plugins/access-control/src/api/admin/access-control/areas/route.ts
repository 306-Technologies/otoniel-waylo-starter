import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type { AccessAreaSummary } from "@waylo-commerce/types"
import { ACCESS_AREA_GROUPS, ACCESS_AREAS } from "../../../../access/areas"
import { areaLevels } from "../../../../access/permissions"

export async function GET(
  _req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ groups: string[]; areas: AccessAreaSummary[] }>
) {
  res.status(200).json({
    groups: ACCESS_AREA_GROUPS,
    areas: ACCESS_AREAS.map((area) => ({
      key: area.key,
      label: area.label,
      group: area.group,
      description: area.description,
      levels: areaLevels(area),
      restrict_reads: !!area.restrict_reads,
    })),
  })
}
