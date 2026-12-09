"use client"
import type { Document } from "fumadocs-openapi"
import { createOpenAPIPage } from "fumadocs-openapi/ui"
import dynamic from "next/dynamic"

const loadDocument = async (id: string): Promise<Document> => {
  const res = await fetch(`/openapi/${id}`)
  if (!res.ok) throw new Error(`Couldn't load the ${id} API spec (HTTP ${res.status})`)
  return (await res.json()) as Document
}

const Page = createOpenAPIPage({ loadDocument })

// The spec is fetched in the browser, so these pages render on the client only.
export const OpenAPIPage = dynamic(() => Promise.resolve(Page), { ssr: false })
