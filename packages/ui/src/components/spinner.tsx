import { LoaderCircle } from "lucide-react"
import { cn } from "../lib/utils.js"

const Spinner = ({ className }: { className?: string }) => (
  <LoaderCircle aria-hidden className={cn("size-4 animate-spin", className)} />
)

export { Spinner }
