import type { RichAlign, RichNode } from "@/lib/cms/types"
import { Fragment, type ReactNode } from "react"
import { Href } from "./cms-link"

// The XSS control for CMS rich text (docs/specs/content/README.md, "Renderer rules"). Nodes
// come from the mapping layer, which already dropped unknown types and checked every link.
// Tags come from a fixed switch and alignment from a fixed class map; no CMS string ever
// becomes a tag, class or style.

const ALIGN_CLASSES: Record<RichAlign, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
  justify: "text-justify",
}

const alignClass = (align: RichAlign | undefined) =>
  align ? ALIGN_CLASSES[align] : undefined

function renderText(node: Extract<RichNode, { kind: "text" }>): ReactNode {
  let content: ReactNode = node.text
  if (node.code) {
    content = (
      <code className="rounded bg-muted px-1 font-mono text-[0.9em] text-foreground">
        {content}
      </code>
    )
  }
  if (node.bold) content = <strong>{content}</strong>
  if (node.italic) content = <em>{content}</em>
  if (node.underline) content = <u>{content}</u>
  if (node.strikethrough) content = <s>{content}</s>
  return content
}

function renderNodes(nodes: RichNode[]): ReactNode[] {
  return nodes.map((node, index) => renderNode(node, index))
}

function renderNode(node: RichNode, key: number): ReactNode {
  switch (node.kind) {
    case "text":
      return <span key={key}>{renderText(node)}</span>
    case "linebreak":
      return <br key={key} />
    case "paragraph":
      return (
        <p key={key} className={alignClass(node.align)}>
          {renderNodes(node.children)}
        </p>
      )
    case "quote":
      return (
        <blockquote
          key={key}
          className={`border-l-2 border-current pl-4 italic ${
            alignClass(node.align) ?? ""
          }`}
        >
          {renderNodes(node.children)}
        </blockquote>
      )
    case "heading": {
      const className = `font-display ${alignClass(node.align) ?? ""}`
      const children = renderNodes(node.children)
      switch (node.level) {
        case 2:
          return (
            <h2 key={key} className={`text-3xl ${className}`}>
              {children}
            </h2>
          )
        case 3:
          return (
            <h3 key={key} className={`text-2xl ${className}`}>
              {children}
            </h3>
          )
        default:
          return (
            <h4 key={key} className={`text-xl ${className}`}>
              {children}
            </h4>
          )
      }
    }
    case "list":
      return node.ordered ? (
        <ol key={key} className="list-decimal pl-6">
          {renderNodes(node.children)}
        </ol>
      ) : (
        <ul key={key} className="list-disc pl-6">
          {renderNodes(node.children)}
        </ul>
      )
    case "listitem":
      return <li key={key}>{renderNodes(node.children)}</li>
    case "link":
      return (
        <Href
          key={key}
          href={node.href}
          newTab={node.newTab}
          className="underline underline-offset-4 hover:no-underline"
        >
          {renderNodes(node.children)}
        </Href>
      )
    case "fragment":
      return <Fragment key={key}>{renderNodes(node.children)}</Fragment>
  }
}

export default function RichText({
  nodes,
  className = "",
}: {
  nodes: RichNode[]
  className?: string
}) {
  if (!nodes.length) return null
  return (
    <div className={`flex flex-col gap-4 leading-relaxed ${className}`}>
      {renderNodes(nodes)}
    </div>
  )
}
