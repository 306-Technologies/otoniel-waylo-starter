import { toast } from "@waylo-commerce/ui/components/toaster"
import {
  AccountCard,
  IconTile,
  SMALL_BUTTON,
} from "@/modules/account/components/account-card"
import { LockIcon } from "lucide-react"

/** The sign-in password (Figma "Card/Security"). Changing it isn't built yet. */
const SecurityCard = () => (
  <AccountCard title="Security" testId="security-card">
    <div className="flex items-center gap-3">
      <IconTile large>
        <LockIcon size={17} />
      </IconTile>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm font-medium">Password</span>
        <span className="text-ui text-muted-foreground">
          Used to sign in to your account
        </span>
      </span>
      <span
        aria-hidden
        className="hidden font-mono text-sm text-muted-foreground xsmall:inline"
      >
        ••••••••••••
      </span>
      <button
        type="button"
        onClick={() => toast.info("Not implemented")}
        className={SMALL_BUTTON}
      >
        Change
      </button>
    </div>
  </AccountCard>
)

export default SecurityCard
