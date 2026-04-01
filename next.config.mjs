/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ["@dqbd/tiktoken"],
  },
};

export default nextConfig;
