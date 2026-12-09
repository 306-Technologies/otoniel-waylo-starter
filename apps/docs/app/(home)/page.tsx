import Link from "next/link"

const sections = [
  {
    href: "/docs",
    title: "Guides",
    text: "Authentication, errors, and the company model.",
  },
  {
    href: "/docs/store-api",
    title: "Store API",
    text: "Routes for storefronts and buyer-facing apps.",
  },
  {
    href: "/docs/admin-api",
    title: "Admin API",
    text: "Routes for merchants and connected services.",
  },
]

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-10 px-4 py-16">
      <div className="flex flex-col gap-3">
        <h1 className="text-4xl font-semibold">Waylo Commerce docs</h1>
        <p className="text-fd-muted-foreground max-w-2xl text-lg">
          Guides and API reference for Waylo Commerce, the open-source B2B
          commerce platform built on Medusa.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {sections.map((section) => (
          <Link
            key={section.href}
            href={section.href}
            className="bg-fd-card hover:bg-fd-accent rounded-xl border p-5 transition-colors"
          >
            <h2 className="font-medium">{section.title}</h2>
            <p className="text-fd-muted-foreground mt-1 text-sm">
              {section.text}
            </p>
          </Link>
        ))}
      </div>
    </main>
  )
}
