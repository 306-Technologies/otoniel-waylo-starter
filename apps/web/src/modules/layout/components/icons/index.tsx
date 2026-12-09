import type { IconProps } from "@/types/icon"
import type { ReactNode } from "react"

// Line icons from the storefront design. They stroke with currentColor so the
// theme sets their colour.
function Icon({
  size = 16,
  viewBox,
  strokeWidth = 1.75,
  children,
  ...attributes
}: IconProps & { viewBox: string; children: ReactNode }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox={viewBox}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...attributes}
    >
      {children}
    </svg>
  )
}

export const ChevronLeftIcon = (props: IconProps) => (
  <Icon size={20} viewBox="0 0 20 20" {...props}>
    <path d="M12.5 15L7.5 10L12.5 5" />
  </Icon>
)

export const MinusIcon = (props: IconProps) => (
  <Icon size={18} viewBox="0 0 18 18" {...props}>
    <path d="M3.75 9H14.25" />
  </Icon>
)

export const PlusIcon = (props: IconProps) => (
  <Icon size={18} viewBox="0 0 18 18" {...props}>
    <path d="M3.75 9H14.25" />
    <path d="M9 3.75V14.25" />
  </Icon>
)

/** A plus whose vertical bar turns flat to become a minus when `open`. */
export const PlusMinusIcon = ({
  open,
  className,
  ...props
}: IconProps & { open: boolean }) => (
  <Icon size={18} viewBox="0 0 18 18" className={className} {...props}>
    <path d="M3.75 9H14.25" />
    <path
      d="M9 3.75V14.25"
      className={`origin-center transition-transform duration-200 ease-emphasized motion-reduce:transition-none [transform-box:fill-box] ${
        open ? "rotate-90" : "rotate-0"
      }`}
    />
  </Icon>
)

export const ArrowRightIcon = (props: IconProps) => (
  <Icon viewBox="0 0 16 16" {...props}>
    <path d="M3.33333 8H12.6667" />
    <path d="M8 3.33333L12.6667 8L8 12.6667" />
  </Icon>
)

export const ArrowUpRightIcon = (props: IconProps) => (
  <Icon viewBox="0 0 16 16" {...props}>
    <path d="M4.66667 11.3333L11.3333 4.66667" />
    <path d="M4.66667 4.66667H11.3333V11.3333" />
  </Icon>
)

export const ArrowLeftIcon = (props: IconProps) => (
  <Icon viewBox="0 0 16 16" {...props}>
    <path d="M12.6667 8H3.33333" />
    <path d="M8 12.6667L3.33333 8L8 3.33333" />
  </Icon>
)

export const CheckIcon = (props: IconProps) => (
  <Icon size={14} viewBox="0 0 14 14" strokeWidth={1.45833} {...props}>
    <path d="M11.6667 3.5L5.25 9.91667L2.33333 7" />
  </Icon>
)

export const SearchIcon = (props: IconProps) => (
  <Icon viewBox="0 0 16 16" {...props}>
    <path d="M12.6667 7.33333C12.6667 10.2789 10.2789 12.6667 7.33333 12.6667C4.38781 12.6667 2 10.2789 2 7.33333C2 4.38781 4.38781 2 7.33333 2C10.2789 2 12.6667 4.38781 12.6667 7.33333Z" />
    <path d="M14 14L11.1333 11.1333" />
  </Icon>
)

export const QuoteIcon = (props: IconProps) => (
  <Icon viewBox="0 0 16 16" {...props}>
    <path d="M10 1.33333H4C3.64638 1.33333 3.30724 1.47381 3.05719 1.72386C2.80714 1.97391 2.66667 2.31304 2.66667 2.66667V13.3333C2.66667 13.687 2.80714 14.0261 3.05719 14.2761C3.30724 14.5262 3.64638 14.6667 4 14.6667H12C12.3536 14.6667 12.6928 14.5262 12.9428 14.2761C13.1929 14.0261 13.3333 13.687 13.3333 13.3333V4.66667L10 1.33333Z" />
    <path d="M9.33333 1.33333V4C9.33333 4.35362 9.47381 4.69276 9.72386 4.94281C9.97391 5.19286 10.313 5.33333 10.6667 5.33333H13.3333" />
    <path d="M10.6667 8.66667H5.33333" />
    <path d="M10.6667 11.3333H5.33333" />
  </Icon>
)

export const UserIcon = (props: IconProps) => (
  <Icon viewBox="0 0 16 16" {...props}>
    <path d="M12.6667 14V12.6667C12.6667 11.9594 12.3857 11.2811 11.8856 10.781C11.3855 10.281 10.7072 10 10 10H6C5.29276 10 4.61448 10.281 4.11438 10.781C3.61428 11.2811 3.33333 11.9594 3.33333 12.6667V14" />
    <path d="M10.6667 4.66667C10.6667 6.13943 9.47276 7.33333 8 7.33333C6.52724 7.33333 5.33333 6.13943 5.33333 4.66667C5.33333 3.19391 6.52724 2 8 2C9.47276 2 10.6667 3.19391 10.6667 4.66667Z" />
  </Icon>
)

export const BagIcon = (props: IconProps) => (
  <Icon viewBox="0 0 16 16" {...props}>
    <path d="M4 1.33333L2 4V13.3333C2 13.687 2.14048 14.0261 2.39052 14.2761C2.64057 14.5262 2.97971 14.6667 3.33333 14.6667H12.6667C13.0203 14.6667 13.3594 14.5262 13.6095 14.2761C13.8595 14.0261 14 13.687 14 13.3333V4L12 1.33333H4Z" />
    <path d="M2 4H14" />
    <path d="M10.6667 6.66667C10.6667 7.37391 10.3857 8.05219 9.88562 8.55228C9.38552 9.05238 8.70724 9.33333 8 9.33333C7.29276 9.33333 6.61448 9.05238 6.11438 8.55228C5.61428 8.05219 5.33333 7.37391 5.33333 6.66667" />
  </Icon>
)

export const MenuIcon = (props: IconProps) => (
  <Icon viewBox="0 0 16 16" {...props}>
    <path d="M2.66667 4H13.3333" />
    <path d="M2.66667 8H13.3333" />
    <path d="M2.66667 12H13.3333" />
  </Icon>
)
