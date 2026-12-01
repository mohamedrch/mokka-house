import 'dotenv/config';
import { z } from 'zod';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]', '0.0.0.0']);

export function isLocalUrl(value: string): boolean {
  try {
    const host = new URL(value).hostname;
    return LOCAL_HOSTS.has(host) || host.endsWith('.localhost') || /^192\.168\.|^10\./.test(host);
  } catch {
    return false;
  }
}

const emptyToUndefined = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? undefined : v);

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  /** Optional override that wins over PORT (useful when tooling injects PORT for the frontend). */
  API_PORT: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional()),
  MONGODB_URI: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  EMBEDDED_DB_PATH: z.string().default('.data/db'),
  EMBEDDED_DB_PORT: z.coerce.number().int().positive().default(27027),
  JWT_SECRET: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  JWT_EXPIRES_IN: z.string().default('7d'),
  COOKIE_SECURE: z.preprocess(emptyToUndefined, z.enum(['true', 'false']).optional()),
  COOKIE_SAMESITE: z.preprocess(emptyToUndefined, z.enum(['lax', 'strict', 'none']).default('lax')),
  PUBLIC_MENU_URL: z.preprocess(emptyToUndefined, z.string().trim().url().optional()),
  CORS_ORIGIN: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  TRUST_PROXY: z.preprocess(emptyToUndefined, z.enum(['true', 'false']).default('false')),
  UPLOAD_DIR: z.string().default('uploads'),
  CLIENT_DIST_DIR: z.string().default('../client/dist'),
});

const parsed = schema.parse(process.env);
const isProd = parsed.NODE_ENV === 'production';

const problems: string[] = [];
if (isProd) {
  if (!parsed.MONGODB_URI) problems.push('MONGODB_URI is required in production.');
  if (!parsed.JWT_SECRET || parsed.JWT_SECRET.length < 32)
    problems.push('JWT_SECRET must be set to at least 32 characters in production.');
  if (!parsed.PUBLIC_MENU_URL) problems.push('PUBLIC_MENU_URL is required in production (it is encoded in the QR code).');
  else if (isLocalUrl(parsed.PUBLIC_MENU_URL))
    problems.push('PUBLIC_MENU_URL must be the public deployed URL, not a local address, in production.');
}
if (problems.length) {
  throw new Error(`Invalid environment configuration:\n  - ${problems.join('\n  - ')}`);
}

const publicMenuUrl = new URL(parsed.PUBLIC_MENU_URL ?? 'http://localhost:5173').toString();

export const env = {
  ...parsed,
  port: parsed.API_PORT ?? parsed.PORT,
  isProd,
  isTest: parsed.NODE_ENV === 'test',
  jwtSecret: parsed.JWT_SECRET ?? 'dev-only-insecure-secret-never-use-in-production',
  cookieSecure: parsed.COOKIE_SECURE ? parsed.COOKIE_SECURE === 'true' : isProd,
  corsOrigins: parsed.CORS_ORIGIN?.split(',').map((o) => o.trim()).filter(Boolean) ?? [],
  publicMenuUrl,
  publicMenuUrlConfigured: Boolean(parsed.PUBLIC_MENU_URL),
};
