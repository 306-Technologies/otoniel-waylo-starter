import { useLocation } from "@tanstack/react-router"
import { useMemo } from "react"

export const useSearchParams = () => {
  const searchStr = useLocation({ select: (location) => location.searchStr })

  return useMemo(() => new URLSearchParams(searchStr), [searchStr])
}
