import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared"

export const gitHubUrl = "https://github.com/306-Technologies/waylo-commerce"

export function baseOptions(): BaseLayoutProps {
  return {
    nav: { title: "Waylo Commerce" },
    githubUrl: gitHubUrl,
  }
}
