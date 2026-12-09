import { LayoutComposer } from "@medusajs/dashboard/components"
import { Container, Text } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { Outlet, useLocation, useParams, type LoaderFunctionArgs } from "react-router-dom"
import { automationsApi } from "../../../../features/automations/api"
import { AutomationFlowSection } from "../../../../features/automations/components/automation-flow-section"
import { AutomationGeneralSection } from "../../../../features/automations/components/automation-general-section"
import { DeliveriesSection } from "../../../../features/automations/components/deliveries-section"
import { SecretsPanel } from "../../../../features/automations/components/secrets-panel"
import { useAutomation } from "../../../../features/automations/queries"
import { clearSecrets, heldSecrets } from "../../../../features/automations/secrets"
import type { AutomationResponse, AutomationSecret } from "../../../../features/automations/types"

export const loader = async ({ params }: LoaderFunctionArgs): Promise<AutomationResponse> => {
  if (!params.id) {
    throw new Error("Automation ID is missing")
  }
  return automationsApi.retrieve(params.id)
}

export const handle = {
  breadcrumb: ({ data }: { data?: AutomationResponse }) => data?.automation.name,
}

const AutomationPage = () => {
  const { id = "" } = useParams()
  const { data, isLoading, isError } = useAutomation(id)
  const location = useLocation()
  const [secrets, setSecrets] = useState<AutomationSecret[]>(() => heldSecrets(id))
  // Saving an edit returns to this page without remounting it, so new
  // secrets are picked up when the location changes.
  useEffect(() => {
    const held = heldSecrets(id)
    if (held.length) {
      setSecrets(held)
    }
  }, [id, location.key])
  useEffect(() => () => clearSecrets(id), [id])
  const showSecret = (secret: AutomationSecret) =>
    setSecrets((current) => [...current.filter((entry) => entry.action_id !== secret.action_id), secret])

  if (isLoading) {
    return (
      <Container className="px-6 py-4">
        <Text size="small" className="text-ui-fg-subtle">
          Loading…
        </Text>
      </Container>
    )
  }

  if (isError || !data) {
    return (
      <Container className="px-6 py-4">
        <Text size="small" className="text-ui-fg-error">
          Couldn't load automation.
        </Text>
      </Container>
    )
  }

  const { automation } = data

  return (
    <>
      <LayoutComposer
        widgetsZonePrefix="automation.details"
        preferredLayoutId="core:two-column"
        data={automation}
        sections={{
          main: (
            <>
              <LayoutComposer.Entry id="AutomationSecretsSection">
                <SecretsPanel
                  secrets={secrets}
                  actions={automation.actions}
                  onDone={() => {
                    clearSecrets(id)
                    setSecrets([])
                  }}
                />
              </LayoutComposer.Entry>
              <LayoutComposer.Entry id="AutomationFlowSection">
                <AutomationFlowSection automation={automation} onSecret={showSecret} />
              </LayoutComposer.Entry>
              <LayoutComposer.Entry id="AutomationDeliveriesSection">
                <DeliveriesSection automationId={automation.id} />
              </LayoutComposer.Entry>
            </>
          ),
          side: (
            <LayoutComposer.Entry id="AutomationGeneralSection">
              <AutomationGeneralSection automation={automation} />
            </LayoutComposer.Entry>
          ),
        }}
      />
      <Outlet />
    </>
  )
}

export default AutomationPage
