import { STORE_NAME } from "@/lib/brand"
import {
  DEFAULT_SIGN_IN_PANEL,
  type SignInPanel,
} from "@/lib/cms/sign-in-panel"
import CmsImage from "@/modules/cms/components/cms-image"
import Login from "@/modules/account/components/login"
import Register from "@/modules/account/components/register"
import { HttpTypes } from "@medusajs/types"
import { useLocation, useNavigate, useParams } from "@tanstack/react-router"
import { useSearchParams } from "@/lib/hooks/use-search-params"
import { ArrowRightIcon, CheckIcon } from "lucide-react"
import { useEffect, useState } from "react"

export enum LOGIN_VIEW {
  LOG_IN = "log-in",
  REGISTER = "register",
}

const initials = (name: string) =>
  name
    .split(" ")
    .map((part) => part.charAt(0))
    .join("")
    .slice(0, 2)

const LoginTemplate = ({
  regions,
  panel,
}: {
  regions: HttpTypes.StoreRegion[]
  /** From the CMS `sign-in-panel` global. Null shows the built-in panel. */
  panel?: SignInPanel | null
}) => {
  const { image, quote, benefits } = panel ?? DEFAULT_SIGN_IN_PANEL
  const route = useLocation({ select: (location) => location.pathname })
  const searchParams = useSearchParams()
  const navigate = useNavigate()
  const { countryCode } = useParams({ strict: false })

  const [currentView, setCurrentView] = useState<LOGIN_VIEW>(() => {
    const viewFromUrl = searchParams.get("view") as LOGIN_VIEW
    return viewFromUrl && Object.values(LOGIN_VIEW).includes(viewFromUrl)
      ? viewFromUrl
      : LOGIN_VIEW.LOG_IN
  })

  useEffect(() => {
    if (searchParams.has("view")) {
      const newParams = new URLSearchParams(searchParams)
      newParams.delete("view")
      navigate({
        href: `${route}${newParams.toString() ? `?${newParams.toString()}` : ""}`,
        resetScroll: false,
        replace: true,
      })
    }
  }, [searchParams, route, navigate])

  const updateView = (view: LOGIN_VIEW) => {
    setCurrentView(view)
    navigate({ href: `/${countryCode}/account?view=${view}` })
  }

  const isLogin = currentView === LOGIN_VIEW.LOG_IN

  return (
    <div className="content-container grid grid-cols-1 gap-4 py-4 small:min-h-auth small:grid-cols-2">
      <div className="flex flex-col rounded-3xl bg-card px-6 py-8 text-card-foreground small:px-10">
        <p className="flex flex-wrap items-center justify-end gap-x-2 text-sm">
          <span className="text-muted-foreground">
            {isLogin ? `New to ${STORE_NAME}?` : "Already have an account?"}
          </span>
          <button
            type="button"
            onClick={() =>
              updateView(isLogin ? LOGIN_VIEW.REGISTER : LOGIN_VIEW.LOG_IN)
            }
            className="group inline-flex items-center gap-1.5 rounded font-semibold outline-none focus-visible:shadow-focus"
            data-testid={isLogin ? "register-button" : undefined}
          >
            {isLogin ? "Open a trade account" : "Sign in"}
            <ArrowRightIcon
              aria-hidden
              size={15}
              className="transition-transform duration-200 ease-emphasized group-hover:translate-x-0.5 motion-reduce:transition-none"
            />
          </button>
        </p>

        <div className="flex flex-1 flex-col justify-center py-10">
          <div className="w-full max-w-md">
            {isLogin ? (
              <Login />
            ) : (
              <Register regions={regions} />
            )}
          </div>
        </div>
      </div>

      <div className="relative hidden flex-col justify-end gap-6 overflow-hidden rounded-3xl p-10 text-white small:flex">
        {image ? (
          <CmsImage
            image={image}
            sizes="50vw"
            className="absolute inset-0 size-full object-cover"
          />
        ) : (
          <img
            src="/images/login-panel.jpg"
            alt=""
            decoding="async"
            className="absolute inset-0 size-full object-cover"
          />
        )}
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent via-45% to-black/85"
        />
        {quote && (
          <figure className="relative flex flex-col gap-6">
            <blockquote className="max-w-3xl font-display text-4xl leading-none">
              &ldquo;{quote.text}&rdquo;
            </blockquote>
            {quote.name && (
              <figcaption className="flex items-center gap-3">
                <span
                  aria-hidden
                  className="flex size-10 items-center justify-center rounded-full bg-primary font-mono text-xs font-medium text-primary-foreground"
                >
                  {initials(quote.name)}
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="text-base font-semibold">{quote.name}</span>
                  {quote.role && (
                    <span className="text-ui opacity-70">{quote.role}</span>
                  )}
                </span>
              </figcaption>
            )}
          </figure>
        )}
        {benefits.length > 0 && (
          <ul className="relative flex flex-wrap gap-x-7 gap-y-2 border-t border-white/20 pt-6 text-sm font-medium">
            {benefits.map((benefit) => (
              <li key={benefit} className="flex items-center gap-2">
                <CheckIcon aria-hidden size={15} className="text-primary" />
                {benefit}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export default LoginTemplate
