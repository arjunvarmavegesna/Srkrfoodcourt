import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@srkr/shared'],
  outputFileTracingRoot: join(__dirname, '../../'),
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
};

export default nextConfig;
