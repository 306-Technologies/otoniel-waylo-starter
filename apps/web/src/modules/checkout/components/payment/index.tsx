import { Card } from "@waylo-commerce/ui/components/card"
import { Heading } from "@waylo-commerce/ui/components/heading"
import { Text } from "@waylo-commerce/ui/components/text"
import { cn } from "@waylo-commerce/ui/lib/utils"
import { CircleCheckIcon, CreditCardIcon } from "lucide-react"
import { STORE_NAME } from "@/lib/brand"
import {
  isInvoice,
  isStripeLike,
  isWayloPayGateway,
  PAY_BY_ACH,
  PAY_BY_CARD,
  paymentInfoMap,
} from "@/lib/constants"
import { initiatePaymentSession, updateCart } from "@/lib/data/cart"
import { convertToLocale } from "@/lib/util/money"
import {
  acceptConfig,
  achConsentText,
  tokenize,
  type BankDetails,
  type CardDetails,
} from "@/lib/waylo-pay/accept-js"
import {
  BankFields,
  CardFields,
  EMPTY_BANK,
  EMPTY_CARD,
  isBankComplete,
  isCardComplete,
} from "@/modules/checkout/components/waylo-pay-fields"
import ErrorMessage from "@/modules/checkout/components/error-message"
import PaymentContainer from "@/modules/checkout/components/payment-container"
import { StripeContext } from "@/modules/checkout/components/payment-wrapper"
import Button from "@/modules/common/components/button"
import Divider from "@/modules/common/components/divider"
import Input from "@/modules/common/components/input"
import { getCartApprovalStatus } from "@/lib/util/get-cart-approval-status"
import { RadioGroup } from "@waylo-commerce/ui/components/radio-group"
import { CardElement } from "@stripe/react-stripe-js"
import { StripeCardElementOptions } from "@stripe/stripe-js"
import { useLocation, useNavigate } from "@tanstack/react-router"
import { useSearchParams } from "@/lib/hooks/use-search-params"
import { useCallback, useContext, useEffect, useMemo, useState } from "react"

const Payment = ({
  cart,
  availablePaymentMethods,
}: {
  cart: any
  availablePaymentMethods: any[]
}) => {
  const activeSession = cart.payment_collection?.payment_sessions?.find(
    (paymentSession: any) => paymentSession.status === "pending"
  )

  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [cardBrand, setCardBrand] = useState<string | null>(null)
  const [cardComplete, setCardComplete] = useState(false)
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState(
    activeSession?.provider_id ?? ""
  )
  const savedPoNumber =
    typeof cart.metadata?.po_number === "string" ? cart.metadata.po_number : ""
  const [poNumber, setPoNumber] = useState(savedPoNumber)
  const [card, setCard] = useState<CardDetails>(EMPTY_CARD)
  const [bank, setBank] = useState<BankDetails>(EMPTY_BANK)
  const [achConsented, setAchConsented] = useState(false)
  const consentText = achConsentText(
    STORE_NAME,
    convertToLocale({
      amount: cart.payment_collection?.amount ?? cart.total ?? 0,
      currency_code: cart.currency_code,
    })
  )
  const gatewayReady =
    (selectedPaymentMethod === PAY_BY_CARD && isCardComplete(card)) ||
    (selectedPaymentMethod === PAY_BY_ACH && isBankComplete(bank) && achConsented)

  const searchParams = useSearchParams()
  const navigate = useNavigate()
  const pathname = useLocation({ select: (location) => location.pathname })

  const isOpen = searchParams.get("step") === "payment"

  const { isPendingApproval } = getCartApprovalStatus(cart)

  const stripeReady = useContext(StripeContext)

  const paidByGiftcard =
    cart?.gift_cards && cart?.gift_cards?.length > 0 && cart?.total === 0

  const paymentReady =
    (activeSession && cart?.shipping_methods.length !== 0) || paidByGiftcard

  const useOptions: StripeCardElementOptions = useMemo(() => {
    return {
      style: {
        base: {
          fontFamily: "Inter, sans-serif",
          color: "#424270",
          "::placeholder": {
            color: "rgb(107 114 128)",
          },
        },
      },
      classes: {
        base: "pt-3 pb-1 block w-full h-11 px-4 mt-0 bg-card border rounded-md appearance-none focus:outline-none focus:ring-0 focus:shadow-outline-active border-border hover:bg-background transition-all duration-300 ease-in-out",
      },
    }
  }, [])

  const createQueryString = useCallback(
    (name: string, value: string) => {
      const params = new URLSearchParams(searchParams)
      params.set(name, value)

      return params.toString()
    },
    [searchParams]
  )

  const handleEdit = () => {
    navigate({ href: pathname + "?" + createQueryString("step", "payment"), resetScroll: false })
  }

  const handleSubmit = async () => {
    setIsLoading(true)
    try {
      const shouldInputCard =
        isStripeLike(selectedPaymentMethod) && !activeSession

      const nextPoNumber = isInvoice(selectedPaymentMethod) ? poNumber.trim() : ""
      if (nextPoNumber !== savedPoNumber) {
        await updateCart({
          metadata: { ...cart.metadata, po_number: nextPoNumber },
        })
      }

      if (isWayloPayGateway(selectedPaymentMethod)) {
        const config = acceptConfig()
        if (!config) throw new Error("Card and bank payments aren't available right now.")
        const opaque = await tokenize(
          config,
          selectedPaymentMethod === PAY_BY_CARD ? { card } : { bank }
        )
        await initiatePaymentSession(cart, {
          provider_id: selectedPaymentMethod,
          data: {
            opaque_data: opaque,
            ...(selectedPaymentMethod === PAY_BY_ACH
              ? { ach_consent: { text: consentText, accepted: true } }
              : {}),
          },
        })
        setCard(EMPTY_CARD)
        setBank(EMPTY_BANK)
      } else if (
        !activeSession ||
        activeSession.provider_id !== selectedPaymentMethod
      ) {
        await initiatePaymentSession(cart, {
          provider_id: selectedPaymentMethod,
        })
      }

      if (!shouldInputCard) {
        return navigate({
          href: pathname + "?" + createQueryString("step", "review"),
          resetScroll: false,
        })
      }
    } catch (err: any) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    setError(null)
  }, [isOpen])

  return (
    <Card>
      <div className="flex flex-col gap-y-2">
        <div className="flex flex-row items-center justify-between w-full">
          <Heading
            level="h2"
            className={cn("font-display flex flex-row text-xl gap-x-2 items-center", {
              "opacity-50 pointer-events-none select-none":
                !isOpen && !paymentReady,
            })}
          >
            Payment Method
            {!isOpen && paymentReady && <CircleCheckIcon size={16} />}
          </Heading>
          {!isOpen &&
            paymentReady &&
            !isPendingApproval && (
              <Text>
                <button
                  onClick={handleEdit}
                  className="text-accent-foreground hover:text-foreground"
                  data-testid="edit-payment-button"
                >
                  Edit
                </button>
              </Text>
            )}
        </div>
        {(isOpen || (cart && paymentReady && activeSession)) && <Divider />}
      </div>
      <div>
        <div className={isOpen ? "block" : "hidden"}>
          {!paidByGiftcard && availablePaymentMethods?.length && (
            <>
              <RadioGroup
                className="block"
                value={selectedPaymentMethod}
                onValueChange={(value: string) => setSelectedPaymentMethod(value)}
              >
                {availablePaymentMethods
                  .sort((a, b) => {
                    return a.provider_id > b.provider_id ? 1 : -1
                  })
                  .map((paymentMethod) => {
                    return (
                      <PaymentContainer
                        paymentInfoMap={paymentInfoMap}
                        paymentProviderId={paymentMethod.id}
                        key={paymentMethod.id}
                        selectedPaymentOptionId={selectedPaymentMethod}
                      />
                    )
                  })}
              </RadioGroup>
              {isInvoice(selectedPaymentMethod) && (
                <div className="mt-5 max-w-sm">
                  <Input
                    label="PO number (optional)"
                    name="po_number"
                    value={poNumber}
                    maxLength={100}
                    onChange={(e) => setPoNumber(e.target.value)}
                    data-testid="po-number-input"
                  />
                </div>
              )}
              {selectedPaymentMethod === PAY_BY_CARD && (
                <CardFields value={card} onChange={setCard} />
              )}
              {selectedPaymentMethod === PAY_BY_ACH && (
                <BankFields
                  value={bank}
                  onChange={setBank}
                  consentText={consentText}
                  consented={achConsented}
                  onConsentChange={setAchConsented}
                />
              )}
              {stripeReady && selectedPaymentMethod === "pp_stripe_stripe" && (
                <div className="mt-5 transition-all duration-150 ease-in-out">
                  <Text className="text-sm leading-relaxed font-medium text-foreground mb-1">
                    Enter your card details:
                  </Text>

                  <CardElement
                    options={useOptions as StripeCardElementOptions}
                    onChange={(e) => {
                      setCardBrand(
                        e.brand &&
                          e.brand.charAt(0).toUpperCase() + e.brand.slice(1)
                      )
                      setError(e.error?.message || null)
                      setCardComplete(e.complete)
                    }}
                  />
                </div>
              )}
            </>
          )}

          {paidByGiftcard && (
            <div className="flex flex-col w-1/3">
              <Text
                className="text-sm leading-relaxed text-muted-foreground"
                data-testid="payment-method-summary"
              >
                Gift card
              </Text>
            </div>
          )}

          <div className="flex flex-col gap-y-2 items-end">
            <ErrorMessage
              error={error}
              data-testid="payment-method-error-message"
            />

            <Button
              size="large"
              className="mt-6"
              onClick={handleSubmit}
              isLoading={isLoading}
              disabled={
                (selectedPaymentMethod === "pp_stripe_stripe" &&
                  !cardComplete) ||
                (isWayloPayGateway(selectedPaymentMethod) && !gatewayReady) ||
                (!selectedPaymentMethod && !paidByGiftcard)
              }
              data-testid="submit-payment-button"
            >
              {!activeSession && isStripeLike(selectedPaymentMethod)
                ? " Enter card details"
                : "Next step"}
            </Button>
          </div>
        </div>

        <div className={isOpen ? "hidden" : "block"}>
          {cart && paymentReady && activeSession ? (
            <div className="flex items-center gap-x-1 w-full pt-2">
              <div className="flex flex-col w-1/3">
                <Text
                  className="text-sm leading-relaxed text-muted-foreground"
                  data-testid="payment-method-summary"
                >
                  {paymentInfoMap[selectedPaymentMethod]?.title ||
                    selectedPaymentMethod}
                </Text>
              </div>
              <div className="flex flex-col w-1/3">
                <div
                  className="flex gap-2 text-sm leading-relaxed text-muted-foreground items-center"
                  data-testid="payment-details-summary"
                >
                  <Card className="flex items-center h-7 w-fit p-2 bg-muted">
                    {paymentInfoMap[selectedPaymentMethod]?.icon || (
                      <CreditCardIcon size={16} />
                    )}
                  </Card>
                  <Text>
                    {isStripeLike(selectedPaymentMethod) && cardBrand
                      ? cardBrand
                      : isInvoice(selectedPaymentMethod) && savedPoNumber
                        ? `PO ${savedPoNumber}`
                        : paymentInfoMap[selectedPaymentMethod]?.title}
                  </Text>
                </div>
              </div>
            </div>
          ) : paidByGiftcard ? (
            <div className="flex flex-col w-1/3">
              <Text className="text-sm leading-relaxed font-medium text-foreground mb-1">
                Payment method
              </Text>
              <Text
                className="text-sm leading-relaxed text-muted-foreground"
                data-testid="payment-method-summary"
              >
                Gift card
              </Text>
            </div>
          ) : null}
        </div>
      </div>
    </Card>
  )
}

export default Payment
