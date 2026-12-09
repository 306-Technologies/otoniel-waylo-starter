import InteractiveLink from "@/modules/common/components/interactive-link"

export const NotFoundMeta = () => (
  <>
    <title>404</title>
    <meta name="description" content="Something went wrong" />
  </>
)

const NotFound = () => {
  return (
    <div className="flex flex-col gap-4 items-center justify-center min-h-[calc(100vh-64px)]">
      <NotFoundMeta />
      <h1 className="text-2xl-semi text-foreground">Page not found</h1>
      <p className="text-small-regular text-foreground">
        The page you tried to access does not exist.
      </p>
      <InteractiveLink href="/">Go to frontpage</InteractiveLink>
    </div>
  )
}

export default NotFound
