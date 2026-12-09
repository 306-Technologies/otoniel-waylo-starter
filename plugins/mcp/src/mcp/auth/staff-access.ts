import { buildUrl, callApi } from "../call-api"

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null

// Whether a staff member's roles let them use MCP at all (mcp:view) and make
// changes through it (mcp:edit). Read over HTTP with their own token, so it is
// the decision the access-control plugin makes for the dashboard.
export async function staffMcpAccess(
  baseUrl: string,
  authorization: string
): Promise<{ view: boolean; edit: boolean }> {
  const response = await callApi({
    url: buildUrl(baseUrl, "/admin/access-control/me"),
    method: "GET",
    headers: { authorization },
  })
  const access = isRecord(response.body) ? response.body.access : undefined
  if (response.status !== 200 || !isRecord(access)) {
    return { view: false, edit: false }
  }
  const superAdmin = access.is_super_admin === true
  const granted = Array.isArray(access.granted) ? access.granted : []
  return {
    view: superAdmin || granted.includes("mcp:view"),
    edit: superAdmin || granted.includes("mcp:edit"),
  }
}
