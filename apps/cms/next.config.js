import { withPayload } from "@payloadcms/next/withPayload"

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Workspace package shipped as TypeScript source.
  transpilePackages: ["@waylo-commerce/ui"],
}

export default withPayload(nextConfig)
