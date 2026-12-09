import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { STORE_NAME } from "@/lib/brand"

const Hero = () => {
  return (
    <section className="w-full bg-secondary text-secondary-foreground">
      <div className="content-container flex flex-col items-start gap-6 py-16 small:py-24">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-secondary-foreground/70">
          Business ordering
        </p>

        <h1 className="font-display max-w-3xl text-5xl leading-[0.95] small:text-7xl">
          {STORE_NAME}
        </h1>

        <p className="max-w-xl text-base text-secondary-foreground/80 small:text-lg">
          Browse the catalog and order for your company
        </p>

        <div className="flex flex-wrap gap-3">
          <LocalizedClientLink
            href="/store"
            className="inline-flex items-center rounded bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:shadow-focus outline-none"
          >
            Shop all products
          </LocalizedClientLink>
          <LocalizedClientLink
            href="/account"
            className="inline-flex items-center rounded border border-secondary-foreground/30 px-4 py-2.5 text-sm font-medium text-secondary-foreground transition-colors hover:bg-secondary-foreground/10 focus-visible:shadow-focus outline-none"
          >
            Your account
          </LocalizedClientLink>
        </div>
      </div>
    </section>
  )
}

export default Hero
