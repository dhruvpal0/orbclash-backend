import crypto from 'node:crypto';
import { BOARD_THEMES, CARD_THEMES, createDefaultAppConfig, createDefaultDailyPuzzlePool, DEFAULT_BOTS, DEFAULT_SHOP_ITEMS, getDailyDateKey, isThemeUnlocked, selectDailyPuzzlesForDate, } from '@orbclash/shared';
import { isDatabaseReady, prisma } from '../db.js';
import { adjustUserCoins, findUserByUsername, getUserById, patchUser } from './authService.js';
// Unified control plane store: uses PostgreSQL when ready, with instant seeded memory fallback
let memoryConfig = createDefaultAppConfig();
let memoryBots = DEFAULT_BOTS.map((b) => ({ ...b }));
let memoryShop = DEFAULT_SHOP_ITEMS.map((i) => ({ ...i }));
let memoryPuzzles = createDefaultDailyPuzzlePool();
const memoryInventory = new Map();
const memoryPuzzleSolves = new Map();
const memoryFriendships = [];
const FREE_DEFAULT_ITEMS = [
    'orb-classic-blue',
    'orb-classic-red',
    'wall-classic',
    'board-ivory',
    'board-wood-oak',
    'card-ivory',
    'card-slate',
    'avatar-default',
    'frame-none',
];
function getMemOwnedSet(userId) {
    let set = memoryInventory.get(userId);
    if (!set) {
        set = new Set(FREE_DEFAULT_ITEMS);
        memoryInventory.set(userId, set);
    }
    return set;
}
// ── APP CONFIG (MASTER SWITCHBOARD) ───────────────────────────────────────────
export async function getAppConfig() {
    const def = createDefaultAppConfig();
    if (isDatabaseReady()) {
        const row = await prisma.appSetting.findUnique({ where: { key: 'master_config' } });
        if (row) {
            try {
                const parsed = JSON.parse(row.valueJson);
                return {
                    ...def,
                    ...parsed,
                    enabledModes: { ...def.enabledModes, ...(parsed.enabledModes ?? {}) },
                    economy: { ...def.economy, ...(parsed.economy ?? {}) },
                    rules: { ...def.rules, ...(parsed.rules ?? {}) },
                    leaderboard: { ...def.leaderboard, ...(parsed.leaderboard ?? {}) },
                };
            }
            catch {
                return def;
            }
        }
        await prisma.appSetting.create({
            data: { key: 'master_config', valueJson: JSON.stringify(def) },
        });
        return def;
    }
    return memoryConfig;
}
export async function updateAppConfig(patch) {
    const current = await getAppConfig();
    const next = {
        ...current,
        ...patch,
        enabledModes: { ...current.enabledModes, ...(patch.enabledModes ?? {}) },
        economy: { ...current.economy, ...(patch.economy ?? {}) },
        rules: { ...current.rules, ...(patch.rules ?? {}) },
        leaderboard: { ...current.leaderboard, ...(patch.leaderboard ?? {}) },
        updatedAt: new Date().toISOString(),
    };
    if (isDatabaseReady()) {
        await prisma.appSetting.upsert({
            where: { key: 'master_config' },
            update: { valueJson: JSON.stringify(next) },
            create: { key: 'master_config', valueJson: JSON.stringify(next) },
        });
    }
    else {
        memoryConfig = next;
    }
    return next;
}
// ── AI BOT ROSTER ─────────────────────────────────────────────────────────────
export async function listBots(includeDisabled = false) {
    if (isDatabaseReady()) {
        const count = await prisma.botProfile.count();
        if (count === 0) {
            await prisma.botProfile.createMany({ data: DEFAULT_BOTS });
        }
        const rows = await prisma.botProfile.findMany({
            where: includeDisabled ? undefined : { enabled: true },
            orderBy: [{ sortOrder: 'asc' }, { elo: 'asc' }],
        });
        return rows.map((r) => ({
            ...r,
            tier: r.tier,
            difficulty: r.difficulty,
        }));
    }
    return memoryBots
        .filter((b) => includeDisabled || b.enabled)
        .sort((a, b) => a.sortOrder - b.sortOrder || a.elo - b.elo);
}
export async function createBot(input) {
    const bot = {
        ...input,
        id: input.id?.trim() || `bot-${crypto.randomBytes(4).toString('hex')}`,
    };
    if (isDatabaseReady()) {
        await prisma.botProfile.create({ data: bot });
    }
    else {
        memoryBots.push(bot);
    }
    return bot;
}
export async function updateBot(id, patch) {
    if (isDatabaseReady()) {
        const existing = await prisma.botProfile.findUnique({ where: { id } });
        if (!existing)
            return null;
        const updated = await prisma.botProfile.update({ where: { id }, data: patch });
        return {
            ...updated,
            tier: updated.tier,
            difficulty: updated.difficulty,
        };
    }
    const idx = memoryBots.findIndex((b) => b.id === id);
    if (idx === -1)
        return null;
    memoryBots[idx] = { ...memoryBots[idx], ...patch, id };
    return memoryBots[idx];
}
export async function deleteBot(id) {
    if (isDatabaseReady()) {
        try {
            await prisma.botProfile.delete({ where: { id } });
            return true;
        }
        catch {
            return false;
        }
    }
    const before = memoryBots.length;
    memoryBots = memoryBots.filter((b) => b.id !== id);
    return memoryBots.length < before;
}
// ── SHOP, INVENTORY & PREMIUM ─────────────────────────────────────────────────
export async function listShopItems(includeDisabled = false) {
    if (isDatabaseReady()) {
        const count = await prisma.shopItem.count();
        if (count === 0) {
            await prisma.shopItem.createMany({
                data: DEFAULT_SHOP_ITEMS.map((i) => ({
                    id: i.id,
                    sku: i.sku,
                    name: i.name,
                    category: i.category,
                    subGroup: i.subGroup,
                    priceCoins: i.priceCoins,
                    isPremiumOnly: i.isPremiumOnly,
                    previewColor: i.previewColor,
                    previewSecondary: i.previewSecondary ?? null,
                    previewEmoji: i.previewEmoji ?? null,
                    countryCode: i.countryCode ?? null,
                    enabled: i.enabled,
                    sortOrder: i.sortOrder,
                })),
            });
        }
        const rows = await prisma.shopItem.findMany({
            where: includeDisabled ? undefined : { enabled: true },
            orderBy: [{ sortOrder: 'asc' }],
        });
        return rows.map((r) => ({
            id: r.id,
            sku: r.sku,
            name: r.name,
            category: r.category,
            subGroup: r.subGroup,
            priceCoins: r.priceCoins,
            isPremiumOnly: r.isPremiumOnly,
            previewColor: r.previewColor,
            previewSecondary: r.previewSecondary ?? undefined,
            previewEmoji: r.previewEmoji ?? undefined,
            countryCode: r.countryCode ?? undefined,
            enabled: r.enabled,
            sortOrder: r.sortOrder,
        }));
    }
    return memoryShop
        .filter((i) => includeDisabled || i.enabled)
        .sort((a, b) => a.sortOrder - b.sortOrder);
}
export async function createShopItem(input) {
    const item = {
        ...input,
        id: input.id?.trim() || `item-${crypto.randomBytes(4).toString('hex')}`,
    };
    if (isDatabaseReady()) {
        await prisma.shopItem.create({
            data: {
                id: item.id,
                sku: item.sku,
                name: item.name,
                category: item.category,
                subGroup: item.subGroup,
                priceCoins: item.priceCoins,
                isPremiumOnly: item.isPremiumOnly,
                previewColor: item.previewColor,
                previewSecondary: item.previewSecondary ?? null,
                previewEmoji: item.previewEmoji ?? null,
                countryCode: item.countryCode ?? null,
                enabled: item.enabled,
                sortOrder: item.sortOrder,
            },
        });
    }
    else {
        memoryShop.push(item);
    }
    return item;
}
export async function updateShopItem(id, patch) {
    if (isDatabaseReady()) {
        const existing = await prisma.shopItem.findUnique({ where: { id } });
        if (!existing)
            return null;
        const updated = await prisma.shopItem.update({ where: { id }, data: patch });
        return {
            id: updated.id,
            sku: updated.sku,
            name: updated.name,
            category: updated.category,
            subGroup: updated.subGroup,
            priceCoins: updated.priceCoins,
            isPremiumOnly: updated.isPremiumOnly,
            previewColor: updated.previewColor,
            previewSecondary: updated.previewSecondary ?? undefined,
            previewEmoji: updated.previewEmoji ?? undefined,
            countryCode: updated.countryCode ?? undefined,
            enabled: updated.enabled,
            sortOrder: updated.sortOrder,
        };
    }
    const idx = memoryShop.findIndex((i) => i.id === id);
    if (idx === -1)
        return null;
    memoryShop[idx] = { ...memoryShop[idx], ...patch, id };
    return memoryShop[idx];
}
export async function deleteShopItem(id) {
    if (isDatabaseReady()) {
        try {
            await prisma.shopItem.delete({ where: { id } });
            return true;
        }
        catch {
            return false;
        }
    }
    const before = memoryShop.length;
    memoryShop = memoryShop.filter((i) => i.id !== id);
    return memoryShop.length < before;
}
export async function getOwnedItemIds(userId) {
    if (isDatabaseReady()) {
        const rows = await prisma.userInventory.findMany({ where: { userId } });
        return Array.from(new Set([...FREE_DEFAULT_ITEMS, ...rows.map((r) => r.itemId)]));
    }
    return Array.from(getMemOwnedSet(userId));
}
export async function buyShopItem(userId, itemId) {
    const user = await getUserById(userId);
    if (!user)
        throw new Error('Account required to buy shop items.');
    const allItems = await listShopItems(false);
    const item = allItems.find((i) => i.id === itemId);
    if (!item)
        throw new Error('Shop item not found or disabled.');
    if (item.isPremiumOnly && !user.isPremium) {
        throw new Error('This item requires OrbClash Premium.');
    }
    const owned = await getOwnedItemIds(userId);
    if (item.category !== 'saves' && owned.includes(item.id)) {
        throw new Error('You already own this item.');
    }
    if (user.coins < item.priceCoins) {
        throw new Error(`Not enough Coins (need ${item.priceCoins}, you have ${user.coins}).`);
    }
    const flameBonus = item.sku === 'flame_save_5' ? 5 : item.sku === 'flame_save_1' ? 1 : 0;
    const updatedUser = await adjustUserCoins(userId, -item.priceCoins, flameBonus);
    if (item.category !== 'saves') {
        if (isDatabaseReady()) {
            await prisma.userInventory.upsert({
                where: { userId_itemId: { userId, itemId: item.id } },
                update: {},
                create: { userId, itemId: item.id },
            });
        }
        else {
            getMemOwnedSet(userId).add(item.id);
        }
    }
    return {
        user: updatedUser,
        ownedIds: await getOwnedItemIds(userId),
    };
}
export async function equipShopItem(userId, itemId, slot) {
    const user = await getUserById(userId);
    if (!user)
        throw new Error('Account required to equip items.');
    const owned = await getOwnedItemIds(userId);
    // Check if it is a Board Theme or Card Theme unlocked by ELO Rating or Premium
    const boardTheme = BOARD_THEMES.find((b) => b.id === itemId);
    const cardTheme = CARD_THEMES.find((c) => c.id === itemId);
    if (boardTheme) {
        if (!isThemeUnlocked(boardTheme, user.rating, user.isPremium, owned)) {
            throw new Error(boardTheme.isPremiumOnly
                ? 'This board theme requires Premium or Coins.'
                : `Unlock at ${boardTheme.requiredElo} ELO, Premium, or buy in Shop.`);
        }
        return patchUser(userId, { equippedBoard: itemId });
    }
    if (cardTheme) {
        if (!isThemeUnlocked(cardTheme, user.rating, user.isPremium, owned)) {
            throw new Error(cardTheme.isPremiumOnly
                ? 'This card theme requires Premium or Coins.'
                : `Unlock at ${cardTheme.requiredElo} ELO, Premium, or buy in Shop.`);
        }
        return patchUser(userId, { equippedCard: itemId });
    }
    if (!owned.includes(itemId)) {
        throw new Error('You must own this item before equipping it.');
    }
    const all = await listShopItems(true);
    const item = all.find((i) => i.id === itemId);
    if (!item)
        throw new Error('Item not found.');
    if (item.category === 'orbs') {
        return patchUser(userId, slot === '2nd' ? { equippedOrb2: itemId } : { equippedOrb1: itemId });
    }
    if (item.category === 'walls')
        return patchUser(userId, { equippedWall: itemId });
    if (item.category === 'boards')
        return patchUser(userId, { equippedBoard: itemId });
    if (item.category === 'cards')
        return patchUser(userId, { equippedCard: itemId });
    if (item.category === 'avatars')
        return patchUser(userId, { equippedAvatar: itemId });
    if (item.category === 'frames')
        return patchUser(userId, { equippedFrame: itemId });
    return getUserById(userId);
}
export async function activateUserPremium(userId) {
    const cfg = await getAppConfig();
    const user = await getUserById(userId);
    if (!user)
        throw new Error('User not found.');
    return patchUser(userId, {
        isPremium: true,
        coins: user.coins + cfg.economy.premiumMonthlyOrbsGrant,
        flameSaves: user.flameSaves + cfg.economy.premiumMonthlyFlameSaves,
    });
}
// ── DAILY PUZZLES ─────────────────────────────────────────────────────────────
export function normalizePuzzleDateKey(raw) {
    if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) {
        return raw.trim();
    }
    return getDailyDateKey();
}
export async function listDailyPuzzles(includeDisabled = false) {
    if (isDatabaseReady()) {
        const defaults = createDefaultDailyPuzzlePool();
        const existingRows = await prisma.dailyPuzzle.findMany({ select: { id: true } });
        const existingIds = new Set(existingRows.map((r) => r.id));
        // Populate full 18-puzzle rotating pool on fresh DB or when upgrading from old 4-puzzle seed
        const hasAnyPoolItem = defaults.some((d) => existingIds.has(d.id));
        if (existingIds.size === 0 || !hasAnyPoolItem) {
            await prisma.dailyPuzzle.createMany({
                data: defaults
                    .filter((p) => !existingIds.has(p.id))
                    .map((p) => ({
                    id: p.id,
                    title: p.title,
                    description: p.description,
                    difficulty: p.difficulty,
                    rewardCoins: p.rewardCoins,
                    activeDate: p.activeDate,
                    enabled: p.enabled,
                    stateJson: JSON.stringify(p.initialState),
                    hint: p.hint,
                    solutionJson: JSON.stringify(p.solutionNotations),
                })),
                skipDuplicates: true,
            });
        }
        const rows = await prisma.dailyPuzzle.findMany({
            where: includeDisabled ? undefined : { enabled: true },
            orderBy: [{ id: 'asc' }],
        });
        return rows.map((r) => ({
            id: r.id,
            title: r.title,
            description: r.description,
            difficulty: r.difficulty,
            rewardCoins: r.rewardCoins,
            activeDate: r.activeDate,
            enabled: r.enabled,
            initialState: JSON.parse(r.stateJson),
            hint: r.hint,
            solutionNotations: JSON.parse(r.solutionJson),
        }));
    }
    return memoryPuzzles.filter((p) => includeDisabled || p.enabled);
}
export async function getDailyPuzzlesForDate(rawDate, count = 4) {
    const dateKey = normalizePuzzleDateKey(rawDate);
    const pool = await listDailyPuzzles(false);
    return {
        dateKey,
        puzzles: selectDailyPuzzlesForDate(pool, dateKey, count),
        totalPoolCount: pool.length,
    };
}
export async function createDailyPuzzle(puzzle) {
    const next = {
        ...puzzle,
        id: puzzle.id?.trim() || `puzzle-${crypto.randomBytes(4).toString('hex')}`,
    };
    if (isDatabaseReady()) {
        await prisma.dailyPuzzle.create({
            data: {
                id: next.id,
                title: next.title,
                description: next.description,
                difficulty: next.difficulty,
                rewardCoins: next.rewardCoins,
                activeDate: next.activeDate,
                enabled: next.enabled,
                stateJson: JSON.stringify(next.initialState),
                hint: next.hint,
                solutionJson: JSON.stringify(next.solutionNotations),
            },
        });
    }
    else {
        memoryPuzzles.push(next);
    }
    return next;
}
export async function updateDailyPuzzle(id, patch) {
    if (isDatabaseReady()) {
        const existing = await prisma.dailyPuzzle.findUnique({ where: { id } });
        if (!existing)
            return null;
        const updated = await prisma.dailyPuzzle.update({
            where: { id },
            data: {
                title: patch.title,
                description: patch.description,
                difficulty: patch.difficulty,
                rewardCoins: patch.rewardCoins,
                activeDate: patch.activeDate,
                enabled: patch.enabled,
                hint: patch.hint,
                stateJson: patch.initialState ? JSON.stringify(patch.initialState) : undefined,
                solutionJson: patch.solutionNotations ? JSON.stringify(patch.solutionNotations) : undefined,
            },
        });
        return {
            id: updated.id,
            title: updated.title,
            description: updated.description,
            difficulty: updated.difficulty,
            rewardCoins: updated.rewardCoins,
            activeDate: updated.activeDate,
            enabled: updated.enabled,
            initialState: JSON.parse(updated.stateJson),
            hint: updated.hint,
            solutionNotations: JSON.parse(updated.solutionJson),
        };
    }
    const idx = memoryPuzzles.findIndex((p) => p.id === id);
    if (idx === -1)
        return null;
    memoryPuzzles[idx] = { ...memoryPuzzles[idx], ...patch, id };
    return memoryPuzzles[idx];
}
export async function deleteDailyPuzzle(id) {
    if (isDatabaseReady()) {
        try {
            await prisma.dailyPuzzle.delete({ where: { id } });
            return true;
        }
        catch {
            return false;
        }
    }
    const before = memoryPuzzles.length;
    memoryPuzzles = memoryPuzzles.filter((p) => p.id !== id);
    return memoryPuzzles.length < before;
}
export async function getSolvedPuzzleIds(userId, rawDate) {
    const dateKey = normalizePuzzleDateKey(rawDate);
    const prefix = `${dateKey}::`;
    let rawIds = [];
    if (isDatabaseReady()) {
        const rows = await prisma.puzzleCompletion.findMany({ where: { userId } });
        rawIds = rows.map((r) => r.puzzleId);
    }
    else {
        rawIds = Array.from(memoryPuzzleSolves.get(userId) ?? []);
    }
    return rawIds
        .filter((id) => id.startsWith(prefix))
        .map((id) => id.slice(prefix.length));
}
export async function solveDailyPuzzle(userId, puzzleId, notation, rawDate) {
    const dateKey = normalizePuzzleDateKey(rawDate);
    const puzzles = await listDailyPuzzles(false);
    const puzzle = puzzles.find((p) => p.id === puzzleId);
    if (!puzzle)
        throw new Error('Puzzle not found.');
    const correct = puzzle.solutionNotations.some((sol) => sol.toLowerCase() === notation.trim().toLowerCase());
    if (!correct) {
        return { solved: false, alreadySolved: false, rewardCoins: 0, dateKey };
    }
    if (!userId) {
        return { solved: true, alreadySolved: false, rewardCoins: puzzle.rewardCoins, dateKey };
    }
    const dailyCompletionId = `${dateKey}::${puzzleId}`;
    const already = (await getSolvedPuzzleIds(userId, dateKey)).includes(puzzleId);
    if (!already) {
        if (isDatabaseReady()) {
            await prisma.puzzleCompletion.create({ data: { userId, puzzleId: dailyCompletionId } });
        }
        else {
            const set = memoryPuzzleSolves.get(userId) ?? new Set();
            set.add(dailyCompletionId);
            memoryPuzzleSolves.set(userId, set);
        }
        await adjustUserCoins(userId, puzzle.rewardCoins);
    }
    return {
        solved: true,
        alreadySolved: already,
        rewardCoins: already ? 0 : puzzle.rewardCoins,
        dateKey,
    };
}
// ── FRIENDS SYSTEM ────────────────────────────────────────────────────────────
export async function listFriendsForUser(userId) {
    let records = [];
    if (isDatabaseReady()) {
        const rows = await prisma.friendship.findMany({
            where: { OR: [{ requesterId: userId }, { addresseeId: userId }] },
        });
        records = rows.map((r) => ({
            id: r.id,
            requesterId: r.requesterId,
            addresseeId: r.addresseeId,
            status: r.status,
            createdAt: r.createdAt.toISOString(),
        }));
    }
    else {
        records = memoryFriendships.filter((f) => f.requesterId === userId || f.addresseeId === userId);
    }
    const enriched = [];
    for (const rec of records) {
        const otherId = rec.requesterId === userId ? rec.addresseeId : rec.requesterId;
        const other = await getUserById(otherId);
        if (!other)
            continue;
        enriched.push({
            id: rec.id,
            status: rec.status,
            direction: rec.requesterId === userId ? 'outgoing' : 'incoming',
            friend: other,
        });
    }
    return enriched;
}
export async function sendFriendRequest(requesterId, targetUsername) {
    const target = await findUserByUsername(targetUsername);
    if (!target)
        throw new Error(`Player "${targetUsername}" not found.`);
    if (target.id === requesterId)
        throw new Error('You cannot add yourself as a friend.');
    if (isDatabaseReady()) {
        const existing = await prisma.friendship.findFirst({
            where: {
                OR: [
                    { requesterId, addresseeId: target.id },
                    { requesterId: target.id, addresseeId: requesterId },
                ],
            },
        });
        if (existing)
            throw new Error('Friend request or friendship already exists.');
        await prisma.friendship.create({
            data: { requesterId, addresseeId: target.id, status: 'pending' },
        });
    }
    else {
        const dup = memoryFriendships.find((f) => (f.requesterId === requesterId && f.addresseeId === target.id) ||
            (f.requesterId === target.id && f.addresseeId === requesterId));
        if (dup)
            throw new Error('Friend request or friendship already exists.');
        memoryFriendships.push({
            id: `fr_${crypto.randomBytes(5).toString('hex')}`,
            requesterId,
            addresseeId: target.id,
            status: 'pending',
            createdAt: new Date().toISOString(),
        });
    }
    return { ok: true, targetUsername: target.username };
}
export async function respondFriendRequest(userId, friendshipId, accept) {
    if (isDatabaseReady()) {
        const row = await prisma.friendship.findUnique({ where: { id: friendshipId } });
        if (!row || (row.addresseeId !== userId && row.requesterId !== userId)) {
            throw new Error('Friend request not found.');
        }
        if (accept) {
            await prisma.friendship.update({ where: { id: friendshipId }, data: { status: 'accepted' } });
        }
        else {
            await prisma.friendship.delete({ where: { id: friendshipId } });
        }
        return { ok: true };
    }
    const idx = memoryFriendships.findIndex((f) => f.id === friendshipId);
    if (idx === -1)
        throw new Error('Friend request not found.');
    if (accept) {
        memoryFriendships[idx].status = 'accepted';
    }
    else {
        memoryFriendships.splice(idx, 1);
    }
    return { ok: true };
}
