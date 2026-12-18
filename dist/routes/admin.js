import { Router } from 'express';
import { selectDailyPuzzlesForDate, } from '@orbclash/shared';
import { isDatabaseReady } from '../db.js';
import { deleteUserById, getUserById, listAllUsers, patchUser, resetLeaderboardSeason, verifyAuthToken, } from '../services/authService.js';
import { getRecentMatches, getTotalMatchCount } from '../services/matchService.js';
import { createBot, createDailyPuzzle, createShopItem, deleteBot, deleteDailyPuzzle, deleteShopItem, getAppConfig, listBots, listDailyPuzzles, listShopItems, normalizePuzzleDateKey, updateAppConfig, updateBot, updateDailyPuzzle, updateShopItem, } from '../services/platformStore.js';
async function requireAdmin(req, res, next) {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) {
        res.status(401).json({ error: 'Admin authentication required.' });
        return;
    }
    const decoded = verifyAuthToken(token);
    if (!decoded) {
        res.status(401).json({ error: 'Invalid or expired admin token.' });
        return;
    }
    const user = await getUserById(decoded.id);
    if (!user || user.role !== 'ADMIN') {
        res.status(403).json({ error: 'Forbidden: Administrator role required.' });
        return;
    }
    next();
}
export function createAdminRouter(io, roomManager) {
    const router = Router();
    router.use(requireAdmin);
    // ── 1. OVERVIEW DASHBOARD ───────────────────────────────────────────────────
    router.get('/overview', async (_req, res) => {
        const [users, bots, shopItems, puzzles, recentMatches, totalMatches, cfg] = await Promise.all([
            listAllUsers(),
            listBots(true),
            listShopItems(true),
            listDailyPuzzles(true),
            getRecentMatches(12),
            getTotalMatchCount(),
            getAppConfig(),
        ]);
        const stats = roomManager.getStats();
        const activeRooms = roomManager.listAllActiveRooms();
        res.json({
            kpis: {
                onlinePlayers: stats.onlinePlayers,
                activeRooms: stats.activeRooms,
                totalUsers: users.length,
                premiumUsers: users.filter((u) => u.isPremium).length,
                bannedUsers: users.filter((u) => u.isBanned).length,
                totalCoinsInEconomy: users.reduce((sum, u) => sum + u.coins, 0),
                totalMatches,
                enabledBots: bots.filter((b) => b.enabled).length,
                totalBots: bots.length,
                enabledShopItems: shopItems.filter((i) => i.enabled).length,
                activePuzzles: puzzles.filter((p) => p.enabled).length,
                databaseMode: isDatabaseReady() ? 'PostgreSQL (Prisma)' : 'In-Memory Fallback',
                maintenanceMode: cfg.maintenanceMode,
            },
            config: cfg,
            activeRooms,
            recentMatches,
        });
    });
    // ── 2. MASTER APP CONFIG & LIVE BROADCAST ───────────────────────────────────
    router.get('/config', async (_req, res) => {
        res.json({ config: await getAppConfig() });
    });
    router.put('/config', async (req, res) => {
        try {
            const updated = await updateAppConfig(req.body ?? {});
            roomManager.syncAgentConfig(updated);
            io.emit('system:config_updated', updated);
            io.emit('system:announcement', {
                message: updated.announcementBanner,
                active: updated.announcementActive,
            });
            res.json({ config: updated });
        }
        catch (err) {
            res.status(400).json({ error: err instanceof Error ? err.message : 'Config update failed.' });
        }
    });
    router.post('/broadcast', async (req, res) => {
        const message = String(req.body?.message ?? '').trim();
        const active = req.body?.active !== false;
        const updated = await updateAppConfig({
            announcementBanner: message,
            announcementActive: active && message.length > 0,
        });
        io.emit('system:announcement', {
            message: updated.announcementBanner,
            active: updated.announcementActive,
        });
        io.emit('system:config_updated', updated);
        res.json({ ok: true, config: updated });
    });
    // ── 3. LIVE ROOMS CONTROL ───────────────────────────────────────────────────
    router.get('/rooms', (_req, res) => {
        res.json({ rooms: roomManager.listAllActiveRooms() });
    });
    router.delete('/rooms/:code', (req, res) => {
        const reason = String(req.body?.reason ?? 'Match closed by OrbClash Admin');
        const closed = roomManager.forceCloseRoom(req.params.code, reason);
        if (!closed) {
            res.status(404).json({ error: 'Room not found.' });
            return;
        }
        res.json({ ok: true, code: req.params.code.toUpperCase() });
    });
    // ── 4. USERS & PLAYER MODERATION ────────────────────────────────────────────
    router.get('/users', async (req, res) => {
        const search = String(req.query.search ?? '');
        res.json({ users: await listAllUsers(search) });
    });
    router.patch('/users/:id', async (req, res) => {
        const allowedKeys = [
            'rating',
            'coins',
            'flameSaves',
            'isPremium',
            'isBanned',
            'role',
            'streak',
            'weeklyPoints',
            'monthlyPoints',
            'countryCode',
        ];
        const patch = {};
        for (const k of allowedKeys) {
            if (req.body?.[k] !== undefined)
                patch[k] = req.body[k];
        }
        const updated = await patchUser(req.params.id, patch);
        if (!updated) {
            res.status(404).json({ error: 'User not found.' });
            return;
        }
        res.json({ user: updated });
    });
    router.delete('/users/:id', async (req, res) => {
        const ok = await deleteUserById(req.params.id);
        if (!ok) {
            res.status(404).json({ error: 'User not found.' });
            return;
        }
        res.json({ ok: true });
    });
    // ── 5. AI BOT ROSTER CRUD ───────────────────────────────────────────────────
    router.get('/bots', async (_req, res) => {
        res.json({ bots: await listBots(true) });
    });
    router.post('/bots', async (req, res) => {
        try {
            const bot = await createBot({
                id: req.body?.id,
                name: String(req.body?.name ?? 'New Bot').trim(),
                title: String(req.body?.title ?? 'Grid Challenger').trim(),
                quote: String(req.body?.quote ?? 'Ready to duel!').trim(),
                elo: Number(req.body?.elo ?? 1200),
                tier: req.body?.tier ?? 'intermediate',
                difficulty: req.body?.difficulty ?? 'tactical',
                avatarEmoji: String(req.body?.avatarEmoji ?? '🤖'),
                avatarColor: String(req.body?.avatarColor ?? '#2563eb'),
                isPremium: Boolean(req.body?.isPremium),
                isLockedByDefault: Boolean(req.body?.isLockedByDefault),
                sortOrder: Number(req.body?.sortOrder ?? 99),
                enabled: req.body?.enabled !== false,
            });
            res.status(201).json({ bot });
        }
        catch (err) {
            res.status(400).json({ error: err instanceof Error ? err.message : 'Create bot failed.' });
        }
    });
    router.patch('/bots/:id', async (req, res) => {
        const updated = await updateBot(req.params.id, req.body ?? {});
        if (!updated) {
            res.status(404).json({ error: 'Bot not found.' });
            return;
        }
        res.json({ bot: updated });
    });
    router.delete('/bots/:id', async (req, res) => {
        const ok = await deleteBot(req.params.id);
        if (!ok) {
            res.status(404).json({ error: 'Bot not found.' });
            return;
        }
        res.json({ ok: true });
    });
    // ── 6. SHOP & COSMETICS CRUD ────────────────────────────────────────────────
    router.get('/shop', async (_req, res) => {
        res.json({ items: await listShopItems(true) });
    });
    router.post('/shop', async (req, res) => {
        try {
            const item = await createShopItem({
                id: req.body?.id,
                sku: String(req.body?.sku ?? `sku_${Date.now()}`),
                name: String(req.body?.name ?? 'Custom Item'),
                category: req.body?.category ?? 'orbs',
                subGroup: String(req.body?.subGroup ?? 'FEATURED'),
                priceCoins: Number(req.body?.priceCoins ?? 300),
                isPremiumOnly: Boolean(req.body?.isPremiumOnly),
                previewColor: String(req.body?.previewColor ?? '#2563eb'),
                previewSecondary: req.body?.previewSecondary,
                previewEmoji: req.body?.previewEmoji,
                countryCode: req.body?.countryCode,
                enabled: req.body?.enabled !== false,
                sortOrder: Number(req.body?.sortOrder ?? 50),
            });
            res.status(201).json({ item });
        }
        catch (err) {
            res.status(400).json({ error: err instanceof Error ? err.message : 'Create shop item failed.' });
        }
    });
    router.patch('/shop/:id', async (req, res) => {
        const updated = await updateShopItem(req.params.id, req.body ?? {});
        if (!updated) {
            res.status(404).json({ error: 'Shop item not found.' });
            return;
        }
        res.json({ item: updated });
    });
    router.delete('/shop/:id', async (req, res) => {
        const ok = await deleteShopItem(req.params.id);
        if (!ok) {
            res.status(404).json({ error: 'Shop item not found.' });
            return;
        }
        res.json({ ok: true });
    });
    // ── 7. DAILY PUZZLES CRUD & ROTATION POOL ──────────────────────────────────
    router.get('/puzzles', async (req, res) => {
        const all = await listDailyPuzzles(true);
        const todayDateKey = normalizePuzzleDateKey(req.query.date);
        const todayIds = selectDailyPuzzlesForDate(all, todayDateKey, 4).map((p) => p.id);
        res.json({ puzzles: all, todayDateKey, todayIds });
    });
    router.post('/puzzles', async (req, res) => {
        try {
            const puzzle = await createDailyPuzzle(req.body);
            res.status(201).json({ puzzle });
        }
        catch (err) {
            res.status(400).json({ error: err instanceof Error ? err.message : 'Create puzzle failed.' });
        }
    });
    router.patch('/puzzles/:id', async (req, res) => {
        const updated = await updateDailyPuzzle(req.params.id, req.body ?? {});
        if (!updated) {
            res.status(404).json({ error: 'Puzzle not found.' });
            return;
        }
        res.json({ puzzle: updated });
    });
    router.delete('/puzzles/:id', async (req, res) => {
        const ok = await deleteDailyPuzzle(req.params.id);
        if (!ok) {
            res.status(404).json({ error: 'Puzzle not found.' });
            return;
        }
        res.json({ ok: true });
    });
    // ── 8. LEADERBOARD SEASON RESET & PRIZE DISTRIBUTION ───────────────────────
    router.post('/leaderboard/reset', async (req, res) => {
        const period = req.body?.period === 'monthly' ? 'monthly' : 'weekly';
        const cfg = await getAppConfig();
        const pool = period === 'monthly'
            ? cfg.leaderboard.monthlyPrizePoolOrbs
            : cfg.leaderboard.weeklyPrizePoolOrbs;
        const result = await resetLeaderboardSeason(period, pool);
        io.emit('system:announcement', {
            message: `${period === 'weekly' ? 'Weekly Sprint' : 'Monthly Championship'} finished! Top players received ${pool.toLocaleString()} Orbs.`,
            active: true,
        });
        res.json({ ok: true, period, prizePoolOrbs: pool, rewardedCount: result.rewardedCount });
    });
    return router;
}
