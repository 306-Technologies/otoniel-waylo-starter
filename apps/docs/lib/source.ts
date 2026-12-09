import { loader } from "fumadocs-core/source"
import { docs } from "fumadocs-mdx:collections/server"
import { openapiPlugin } from "fumadocs-openapi/server"
import { adminApi, coreAdminApi, coreStoreApi, storeApi } from "./openapi"

const core = async (api: typeof coreStoreApi, baseDir: string) => {
  const { files } = await api.staticSource({
    groupBy: "tag",
    baseDir,
    meta: true,
  })
  // The section's own meta.json lives in content/docs, with its title.
  return { files: files.filter((file) => file.path !== `${baseDir}/meta.json`) }
}

export const source = loader(
  {
    docs: docs.toFumadocsSource(),
    store: await storeApi.staticSource({
      groupBy: "tag",
      baseDir: "store-api",
    }),
    admin: await adminApi.staticSource({
      groupBy: "tag",
      baseDir: "admin-api",
    }),
    coreStore: await core(coreStoreApi, "core-store-api"),
    coreAdmin: await core(coreAdminApi, "core-admin-api"),
  },
  {
    baseUrl: "/docs",
    plugins: [openapiPlugin()],
  },
)
