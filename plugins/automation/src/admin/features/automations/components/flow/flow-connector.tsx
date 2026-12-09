import type { ReactNode } from "react"

// `bg-ui-fg-disabled` isn't in the dashboard's CSS, so the line rendered invisible.
const Line = () => <div className="bg-ui-border-strong h-6 w-px" />

export const FlowConnector = ({ children }: { children?: ReactNode }) => (
  <div className="flex flex-col items-center">
    <Line />
    {children && (
      <>
        {children}
        <Line />
      </>
    )}
  </div>
)
