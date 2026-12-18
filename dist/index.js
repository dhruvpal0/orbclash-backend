import http from 'node:http';
import cors from 'cors';
import express from 'express';
import { Server } from 'socket.io';
import { config, validateProductionConfig } from './config.js';
import { initDatabase } from './db.js';
import { createRateLimiter, securityHeaders } from './middleware/security.js';
import { createAdminRouter } from './routes/admin.js';
import { createAuthRouter } from './routes/auth.js';
import { createHealthRouter } from './routes/health.js';
import { createLeaderboardRouter } from './routes/leaderboard.js';
import { createPublicRouter } from './routes/public.js';
import { RoomManager } from './services/roomManager.js';
import { registerSocketHandlers } from './socket/handlers.js';
async function bootstrap() {
    validateProductionConfig();
    const dbConnected = await initDatabase();
    if (config.requireDatabase && !dbConnected) {
        throw new Error('[DATABASE] REQUIRE_DATABASE=true but PostgreSQL could not be reached.');
    }
    const app = express();
    app.disable('x-powered-by');
    app.set('trust proxy', 1);
    app.use(securityHeaders(config.nodeEnv === 'production'));
    const apiLimiter = createRateLimiter({
        windowMs: 60_000,
        maxRequests: 240,
        message: 'Too many API requests. Please slow down briefly.',
    });
    const authLimiter = createRateLimiter({
        windowMs: 5 * 60_000,
        maxRequests: 30,
        message: 'Too many authentication attempts. Please wait a few minutes.',
    });
    app.use(cors({
        origin: (origin, callback) => {
            if (!origin) {
                callback(null, true);
                return;
            }
            if (config.nodeEnv === 'development' || config.corsOrigins.includes(origin) || config.corsOrigins.includes('*')) {
                callback(null, true);
                return;
            }
            callback(new Error(`Origin ${origin} not allowed by CORS`));
        },
        credentials: true,
    }));
    app.use(express.json({ limit: '512kb' }));
    app.use('/api', apiLimiter);
    const server = http.createServer(app);
    const io = new Server(server, {
        cors: {
            origin: config.nodeEnv === 'development' ? true : config.corsOrigins,
            credentials: true,
        },
    });
    const roomManager = new RoomManager(io);
    registerSocketHandlers(io, roomManager);
    app.use('/api/health', createHealthRouter(roomManager));
    app.use('/api/auth', authLimiter, createAuthRouter());
    app.use('/api/leaderboard', createLeaderboardRouter());
    app.use('/api', createPublicRouter(roomManager));
    app.use('/api/admin', createAdminRouter(io, roomManager));
    app.get('/', (_req, res) => {
        res.json({
            name: 'OrbClash API, Real-Time Engine & Admin Control Plane',
            endpoints: {
                health: '/api/health',
                config: '/api/config',
                bots: '/api/bots',
                puzzles: '/api/puzzles',
                shop: '/api/shop',
                leaderboard: '/api/leaderboard',
                admin: '/api/admin/overview',
            },
        });
    });
    // Never expose stack traces on unexpected HTTP errors
    app.use((err, _req, res, _next) => {
        const message = err instanceof Error ? err.message : 'Internal server error';
        const status = message.includes('CORS') ? 403 : 500;
        if (config.nodeEnv !== 'production') {
            console.error('[HTTP Error]', err);
        }
        res.status(status).json({ error: config.nodeEnv === 'production' && status === 500 ? 'Internal server error' : message });
    });
    let shuttingDown = false;
    const shutdown = (signal) => {
        if (shuttingDown)
            return;
        shuttingDown = true;
        roomManager.dispose();
        void io.close();
        if (typeof server.closeAllConnections === 'function') {
            server.closeAllConnections();
        }
        const forceTimer = setTimeout(() => process.exit(0), 500);
        forceTimer.unref();
        server.close(() => {
            clearTimeout(forceTimer);
            if (signal === 'SIGUSR2') {
                process.kill(process.pid, 'SIGUSR2');
            }
            else {
                process.exit(0);
            }
        });
    };
    server.on('error', (err) => {
        if (err.code === 'EADDRINUSE') {
            console.error(`[OrbClash Backend] Port ${config.port} is already in use (another OrbClash server or app is running on 0.0.0.0:${config.port}).`);
            console.error(`[OrbClash Backend] Fix in PowerShell: Get-NetTCPConnection -LocalPort ${config.port} -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }`);
            roomManager.dispose();
            process.exit(1);
        }
        console.error('[OrbClash Backend] Server error:', err);
        roomManager.dispose();
        process.exit(1);
    });
    server.listen(config.port, '0.0.0.0', () => {
        console.log(`[OrbClash Backend] Listening on http://0.0.0.0:${config.port} (LAN & localhost ready)`);
        console.log(`[OrbClash Admin] Default Admin Login -> username: "admin" / password: "${config.adminDefaultPassword}"`);
    });
    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGHUP', () => shutdown('SIGHUP'));
    process.once('SIGUSR2', () => shutdown('SIGUSR2'));
}
bootstrap().catch((err) => {
    console.error('[OrbClash Backend] Fatal boot error:', err);
    process.exit(1);
});
