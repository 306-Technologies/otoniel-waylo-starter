import {
  FULL_CATALOG_ACCESS,
  type CatalogAccess,
} from "@/lib/util/catalog-access"
import { createContext, useContext } from "react"

const CatalogAccessContext = createContext<CatalogAccess>(FULL_CATALOG_ACCESS)

export const CatalogAccessProvider = CatalogAccessContext.Provider

export const useCatalogAccess = () => useContext(CatalogAccessContext)
