import { apis } from "@/lib/openapi"

export const dynamic = "force-static"
export const dynamicParams = false

type Params = { params: Promise<{ id: string }> }

export function generateStaticParams(): { id: string }[] {
  return Object.keys(apis).map((id) => ({ id }))
}

export async function GET(_request: Request, { params }: Params): Promise<Response> {
  const { id } = await params
  if (!(id in apis)) return new Response(null, { status: 404 })
  const { bundled } = await apis[id as keyof typeof apis].getSchema(id)
  return Response.json(bundled)
}
