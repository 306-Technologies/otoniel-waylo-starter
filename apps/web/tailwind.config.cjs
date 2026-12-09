const plugin = require("tailwindcss/plugin")

// Theme values read the storefront tokens from @waylo-commerce/ui
// (docs/conventions/storefront-ui.md). The semantic names match the
// Tailwind v4 mapping in the package, so classes carry over unchanged.
const token = (name) => `var(--${name})`
// Colours go through color-mix so opacity modifiers (`bg-foreground/50`,
// `bg-opacity-75`) work on variables. Tailwind puts 1 in <alpha-value> when no
// opacity is given.
const colour = (name) =>
  `color-mix(in srgb, var(--${name}) calc(<alpha-value> * 100%), transparent)`

// Shim: the screens inherited from the B2B Starter use Tailwind's neutral and
// gray scales directly. Pointing them at the tokens keeps those screens on
// theme until each one moves to the semantic classes. In dark mode a step used
// as a background next to `text-white` or `bg-white` loses contrast, so replace
// those pairs with semantic classes rather than relying on the shim.
const neutralShim = {
  50: colour("background"),
  100: colour("muted"),
  200: colour("border"),
  300: colour("input"),
  400: colour("muted-foreground"),
  500: colour("muted-foreground"),
  600: colour("muted-foreground"),
  700: colour("foreground"),
  800: colour("foreground"),
  900: colour("foreground"),
  950: colour("foreground"),
}

module.exports = {
  darkMode: "class",
  content: [
    "./src/routes/**/*.{js,ts,jsx,tsx}",
    "./src/modules/**/*.{js,ts,jsx,tsx}",
    "./src/lib/**/*.{js,ts,jsx,tsx}",
    "../../packages/ui/src/components/**/*.tsx",
  ],
  theme: {
    extend: {
      maxWidth: {
        "8xl": "100rem",
      },
      screens: {
        "2xsmall": "320px",
        xsmall: "512px",
        small: "1024px",
        medium: "1280px",
        large: "1440px",
        xlarge: "1680px",
        "2xlarge": "1920px",
      },
      fontFamily: {
        sans: [token("typeface-body")],
        mono: [token("typeface-mono")],
      },
      // UI text (inputs, buttons, table cells): 13px, between `text-xs` and `text-sm`.
      // `2xs`: 10px mono labels (filter group titles, "Min"/"Max").
      fontSize: {
        ui: ["0.8125rem", { lineHeight: "1.25rem" }],
        "2xs": ["0.625rem", { lineHeight: "0.875rem" }],
      },
      // Hairline outlines and the focus halo for controls (packages/ui components). Box
      // shadows, so they don't shift layout the way a border would.
      boxShadow: {
        outline: "0 0 0 1px var(--input)",
        "outline-active":
          "0 0 0 1px var(--ring), 0 0 0 3px color-mix(in srgb, var(--ring) 25%, transparent)",
        "outline-error":
          "0 0 0 1px var(--destructive), 0 0 0 3px color-mix(in srgb, var(--destructive) 20%, transparent)",
        "outline-focus":
          "0 0 0 1px var(--input), 0 0 0 2px var(--card), 0 0 0 4px var(--ring)",
        focus: "0 0 0 2px var(--card), 0 0 0 4px var(--ring)",
        ring: "0 0 0 1px var(--ring)",
        "ring-focus":
          "0 0 0 1px var(--ring), 0 0 0 2px var(--card), 0 0 0 4px var(--ring)",
        card: "0 0 0 1px var(--border)",
        flyout:
          "0 0 0 1px var(--border), 0 8px 24px color-mix(in srgb, var(--foreground) 12%, transparent)",
        // The search panel under the top bar: a drop shadow only, since its top edge
        // joins the bar and a ring there would double the dividing line.
        panel:
          "0 16px 32px -12px color-mix(in srgb, var(--foreground) 16%, transparent)",
        modal:
          "0 0 0 1px var(--border), 0 16px 40px color-mix(in srgb, var(--foreground) 16%, transparent)",
      },
      // `bg-dots bg-dots-size`: a dotted backdrop on white, e.g. behind the quote conversation.
      backgroundImage: {
        dots: "radial-gradient(circle, color-mix(in srgb, var(--border) 50%, transparent) 1px, transparent 1px)",
      },
      backgroundSize: {
        "dots-size": "20px 20px",
      },
      colors: {
        background: colour("background"),
        foreground: colour("foreground"),
        card: {
          DEFAULT: colour("card"),
          foreground: colour("card-foreground"),
        },
        popover: {
          DEFAULT: colour("popover"),
          foreground: colour("popover-foreground"),
        },
        primary: {
          DEFAULT: colour("primary"),
          foreground: colour("primary-foreground"),
        },
        secondary: {
          DEFAULT: colour("secondary"),
          foreground: colour("secondary-foreground"),
        },
        muted: {
          DEFAULT: colour("muted"),
          foreground: colour("muted-foreground"),
        },
        accent: {
          DEFAULT: colour("accent"),
          foreground: colour("accent-foreground"),
        },
        destructive: {
          DEFAULT: colour("destructive"),
          foreground: colour("destructive-foreground"),
        },
        success: colour("success"),
        warning: colour("warning"),
        border: colour("border"),
        input: colour("input"),
        ring: colour("ring"),
        neutral: neutralShim,
        gray: neutralShim,
      },
      borderRadius: {
        sm: "calc(var(--radius) * 0.5)",
        DEFAULT: token("radius"),
        md: token("radius"),
        lg: "calc(var(--radius) * 1.5)",
        xl: "calc(var(--radius) * 2)",
        "2xl": "calc(var(--radius) * 3)",
        "3xl": "calc(var(--radius) * 4)",
      },
      // Design values Tailwind has no step for. Use these names, not arbitrary values.
      transitionTimingFunction: {
        emphasized: "cubic-bezier(0.32, 0.72, 0, 1)",
      },
      lineHeight: {
        display: "0.9",
      },
      // Items, then the 400px order summary: the cart page and account order detail.
      gridTemplateColumns: {
        cart: "minmax(0, 1fr) 25rem",
        // Account overview: main and side columns.
        overview: "minmax(0, 1fr) 24rem",
      },
      // The sign-in page's two panels: at least 40rem, else the viewport below the header.
      minHeight: {
        auth: "max(40rem, calc(100vh - 8rem))",
      },
      // The search panel under the top bar: the viewport less the bar and a margin.
      maxHeight: {
        "search-panel": "calc(100vh - 6rem)",
      },
      aspectRatio: {
        portrait: "9 / 10",
        card: "5 / 6",
      },
      keyframes: {
        "accordion-open": {
          from: { height: 0 },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-close": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: 0 },
        },
        // The shared Accordion (packages/ui): height and fade together.
        "accordion-down": {
          from: { height: 0, opacity: 0 },
          to: { height: "var(--radix-accordion-content-height)", opacity: 1 },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)", opacity: 1 },
          to: { height: 0, opacity: 0 },
        },
        // The search panel drops open from under the top bar, then its contents settle in.
        "search-open": {
          from: {
            opacity: 0,
            transform: "translateY(-0.5rem)",
            clipPath: "inset(0 0 100% 0)",
          },
          to: { opacity: 1, transform: "none", clipPath: "inset(0 0 0 0)" },
        },
        "search-close": {
          from: { opacity: 1, transform: "none", clipPath: "inset(0 0 0 0)" },
          to: {
            opacity: 0,
            transform: "translateY(-0.5rem)",
            clipPath: "inset(0 0 100% 0)",
          },
        },
        "search-content": {
          from: { opacity: 0, transform: "translateY(-0.25rem)" },
          to: { opacity: 1, transform: "none" },
        },
      },
      animation: {
        "accordion-open": "accordion-open 0.3s ease-out",
        "accordion-close": "accordion-close 0.3s ease-out",
        "accordion-down": "accordion-down 0.4s cubic-bezier(0.32, 0.72, 0, 1)",
        "accordion-up": "accordion-up 0.3s cubic-bezier(0.32, 0.72, 0, 1)",
        "search-open": "search-open 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
        "search-close":
          "search-close 0.14s cubic-bezier(0.4, 0, 1, 1) forwards",
        "search-content":
          "search-content 0.18s cubic-bezier(0.16, 1, 0.3, 1) 0.04s both",
      },
    },
  },
  plugins: [
    require("tailwindcss-animate"),
    // Headings: typeface, weight, tracking and case from the theme. A component, not a utility,
    // so a weight utility next to it (`font-medium`) overrides the theme's display weight.
    plugin(({ addComponents }) => {
      addComponents({
        ".font-display": {
          "font-family": token("typeface-display"),
          "font-weight": token("display-weight"),
          "letter-spacing": token("display-tracking"),
          "text-transform": token("display-case"),
        },
      })
    }),
  ],
}
