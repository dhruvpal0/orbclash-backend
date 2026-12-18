import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();
export const DEV_DEFAULT_JWT_SECRET = 'orbclash-dev-secret-change-in-production';
export const DEV_DEFAULT_ADMIN_PASSWORD = 'OrbClashAdmin2026!';
export const config = {
    port: Number(process.env.PORT ?? 4000),
    nodeEnv: process.env.NODE_ENV ?? 'development',
    databaseUrl: process.env.DATABASE_URL ?? '',
    requireDatabase: process.env.REQUIRE_DATABASE === 'true',
    jwtSecret: process.env.JWT_SECRET ?? DEV_DEFAULT_JWT_SECRET,
    adminDefaultPassword: process.env.ADMIN_DEFAULT_PASSWORD ?? DEV_DEFAULT_ADMIN_PASSWORD,
    googleClientIds: (process.env.GOOGLE_CLIENT_IDS ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    allowDevGoogleAuth: process.env.ALLOW_DEV_GOOGLE_AUTH === 'true',
    corsOrigins: (process.env.CORS_ORIGINS ??
        'http://localhost:5173,http://localhost:5174,http://localhost:5175,http://localhost:8081')
        .split(',')
        .map((o) => o.trim())
        .filter(Boolean),
};
export function validateProductionConfig() {
    if (config.nodeEnv !== 'production')
        return;
    if (!config.jwtSecret || config.jwtSecret === DEV_DEFAULT_JWT_SECRET || config.jwtSecret.length < 32) {
        throw new Error('[SECURITY] Production boot blocked: set a strong JWT_SECRET (32+ chars) in environment variables.');
    }
    if (!config.adminDefaultPassword ||
        config.adminDefaultPassword === DEV_DEFAULT_ADMIN_PASSWORD ||
        config.adminDefaultPassword.length < 12) {
        throw new Error('[SECURITY] Production boot blocked: set a strong ADMIN_DEFAULT_PASSWORD (12+ chars).');
    }
    if (config.requireDatabase && !config.databaseUrl) {
        throw new Error('[DATABASE] Production boot blocked: REQUIRE_DATABASE=true but DATABASE_URL is missing.');
    }
}
