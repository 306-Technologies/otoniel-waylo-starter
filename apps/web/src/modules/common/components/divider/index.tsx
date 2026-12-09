import { cn } from "@waylo-commerce/ui/lib/utils"
const Divider = ({ className }: { className?: string }) => (
  <div
    className={cn(
      "h-px border-b border-gray-200 ml-[-1.5rem] w-[calc(100%+3rem)] my-2",
      className
    )}
  />
)

export default Divider

