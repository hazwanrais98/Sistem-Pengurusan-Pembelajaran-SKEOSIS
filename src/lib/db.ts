import { PrismaClient } from '@prisma/client'

// Safety net: explicitly load .env and override any stale inherited env vars
// (e.g. the sandbox may inject a stale DATABASE_URL from a previous SQLite setup;
//  Next.js won't override existing process.env vars, so we do it here.)
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { config } = require('dotenv')
  config({ path: '.env', override: true })
} catch {
  // dotenv not available — rely on Next.js env loading
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: ['query'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
