import { Router } from 'express';
import { BOARD_THEMES, CARD_THEMES, getNextDailyResetAt } from '@orbclash/shared';
import { verifyAuthToken } from '../services/authService.js';
import { activateUserPremium, buyShopItem, equipShopItem, getAppConfig, getDailyPuzzlesForDate, getOwnedItemIds, getSolvedPuzzleIds, listBots, listFriendsForUser, listShopItems, respondFriendRequest, sendFriendRequest, solveDailyPuzzle, } from '../services/platformStore.js';
function getOptionalUserId(authHeader) {
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token)
        return null;
    return verifyAuthToken(token)?.id ?? null;
}
export function createPublicRouter(roomManager) {
    const router = Router();
    // Live master configuration controlled by Admin Panel
    router.get('/config', async (_req, res) => {
        const cfg = await getAppConfig();
        res.json({ config: cfg, stats: roomManager.getStats() });
    });
    // Public open rooms browser
    router.get('/rooms/public', (_req, res) => {
        res.json({ rooms: roomManager.listPublicRooms() });
    });
    // 32+ AI Bot roster controlled by Admin Panel
    router.get('/bots', async (_req, res) => {
        const bots = await listBots(false);
        res.json({ bots });
    });
    // Daily Puzzles + Automatic Daily Rotation & Solve verification
    router.get('/puzzles', async (req, res) => {
        const userId = getOptionalUserId(req.headers.authorization);
        const [daily, solvedIds] = await Promise.all([
            getDailyPuzzlesForDate(req.query.date, 4),
            userId ? getSolvedPuzzleIds(userId, req.query.date) : Promise.resolve([]),
        ]);
        res.json({
            dateKey: daily.dateKey,
            nextResetAt: getNextDailyResetAt(daily.dateKey),
            totalPoolCount: daily.totalPoolCount,
            puzzles: daily.puzzles,
            solvedIds,
        });
    });
    router.post('/puzzles/:id/solve', async (req, res) => {
        const userId = getOptionalUserId(req.headers.authorization);
        const notation = String(req.body?.notation ?? '');
        try {
            const result = await solveDailyPuzzle(userId, req.params.id, notation, req.body?.date);
            res.json(result);
        }
        catch (err) {
            res.status(400).json({ error: err instanceof Error ? err.message : 'Puzzle check failed.' });
        }
    });
    // Shop, Inventory, Equip & Premium Subscription
    router.get('/shop', async (req, res) => {
        const userId = getOptionalUserId(req.headers.authorization);
        const [items, ownedIds, cfg] = await Promise.all([
            listShopItems(false),
            userId ? getOwnedItemIds(userId) : Promise.resolve([
                'orb-classic-blue',
                'orb-classic-red',
                'wall-classic',
                'board-ivory',
                'avatar-default',
                'frame-none',
            ]),
            getAppConfig(),
        ]);
        res.json({
            items,
            boardThemes: BOARD_THEMES,
            cardThemes: CARD_THEMES,
            ownedIds,
            premium: {
                monthlyPriceInr: cfg.economy.premiumMonthlyPriceInr,
                yearlyPriceInr: cfg.economy.premiumYearlyPriceInr,
                monthlyOrbsGrant: cfg.economy.premiumMonthlyOrbsGrant,
                monthlyFlameSaves: cfg.economy.premiumMonthlyFlameSaves,
            },
        });
    });
    // Dedicated Themes catalog endpoint (Board Themes + Card Themes)
    router.get('/themes', async (req, res) => {
        const userId = getOptionalUserId(req.headers.authorization);
        const ownedIds = userId
            ? await getOwnedItemIds(userId)
            : ['board-ivory', 'board-wood-oak', 'card-ivory', 'card-slate'];
        res.json({
            boardThemes: BOARD_THEMES,
            cardThemes: CARD_THEMES,
            ownedIds,
        });
    });
    router.post('/shop/buy', async (req, res) => {
        const userId = getOptionalUserId(req.headers.authorization);
        if (!userId) {
            res.status(401).json({ error: 'Please sign in to buy items from the shop.' });
            return;
        }
        try {
            const result = await buyShopItem(userId, String(req.body?.itemId ?? ''));
            res.json(result);
        }
        catch (err) {
            res.status(400).json({ error: err instanceof Error ? err.message : 'Purchase failed.' });
        }
    });
    router.post('/shop/equip', async (req, res) => {
        const userId = getOptionalUserId(req.headers.authorization);
        if (!userId) {
            res.status(401).json({ error: 'Please sign in to equip cosmetics.' });
            return;
        }
        try {
            const user = await equipShopItem(userId, String(req.body?.itemId ?? ''), req.body?.slot === '2nd' ? '2nd' : '1st');
            res.json({ user });
        }
        catch (err) {
            res.status(400).json({ error: err instanceof Error ? err.message : 'Equip failed.' });
        }
    });
    router.post('/shop/subscribe', async (req, res) => {
        const userId = getOptionalUserId(req.headers.authorization);
        if (!userId) {
            res.status(401).json({ error: 'Please sign in to activate Premium.' });
            return;
        }
        try {
            const user = await activateUserPremium(userId);
            res.json({ user });
        }
        catch (err) {
            res.status(400).json({ error: err instanceof Error ? err.message : 'Subscription failed.' });
        }
    });
    // Friends
    router.get('/friends', async (req, res) => {
        const userId = getOptionalUserId(req.headers.authorization);
        if (!userId) {
            res.status(401).json({ error: 'Sign in to manage friends.' });
            return;
        }
        const friends = await listFriendsForUser(userId);
        res.json({ friends });
    });
    router.post('/friends/request', async (req, res) => {
        const userId = getOptionalUserId(req.headers.authorization);
        if (!userId) {
            res.status(401).json({ error: 'Sign in to add friends.' });
            return;
        }
        try {
            const out = await sendFriendRequest(userId, String(req.body?.username ?? ''));
            res.json(out);
        }
        catch (err) {
            res.status(400).json({ error: err instanceof Error ? err.message : 'Request failed.' });
        }
    });
    router.post('/friends/respond', async (req, res) => {
        const userId = getOptionalUserId(req.headers.authorization);
        if (!userId) {
            res.status(401).json({ error: 'Sign in required.' });
            return;
        }
        try {
            const out = await respondFriendRequest(userId, String(req.body?.friendshipId ?? ''), Boolean(req.body?.accept));
            res.json(out);
        }
        catch (err) {
            res.status(400).json({ error: err instanceof Error ? err.message : 'Action failed.' });
        }
    });
    return router;
}
