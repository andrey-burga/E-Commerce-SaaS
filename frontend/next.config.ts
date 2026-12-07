import path from 'path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  outputFileTracingRoot: path.join(__dirname, '..'),
  serverExternalPackages: [
    'ecommerce-saas-backend',
    '@prisma/client',
    'bcryptjs',
    'cloudinary',
    'multer',
    'jsonwebtoken',
    'helmet',
    'cors',
    'express',
    'zod',
  ],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'res.cloudinary.com' },
    ],
  },
};

export default nextConfig;
