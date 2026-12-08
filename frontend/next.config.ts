import path from 'path';
import type { NextConfig } from 'next';

const isVercel = Boolean(process.env.VERCEL);

const nextConfig: NextConfig = {
  ...(isVercel ? {} : { output: 'standalone', outputFileTracingRoot: path.join(__dirname, '..') }),
  serverExternalPackages: [
    'ecommerce-saas-backend',
    '@prisma/client',
    'express',
    'multer',
    'helmet',
    'cors',
    'bcryptjs',
    'jsonwebtoken',
    'cloudinary',
    'zod',
    'dotenv',
  ],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'https', hostname: '**' },
    ],
  },
};

export default nextConfig;
