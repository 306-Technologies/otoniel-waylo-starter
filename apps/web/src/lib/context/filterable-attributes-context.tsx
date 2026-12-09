import type { FilterableAttribute } from "@/types/product-attribute"
import { createContext, useContext } from "react"

const FilterableAttributesContext = createContext<FilterableAttribute[]>([])

export const FilterableAttributesProvider = FilterableAttributesContext.Provider

export const useFilterableAttributes = () =>
  useContext(FilterableAttributesContext)
