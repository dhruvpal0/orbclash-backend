import crypto from 'node:crypto';
import { analyzeMatch, } from '@orbclash/shared';
import { isDatabaseReady, prisma } from '../db.js';
import { updateUserRatingAfterMatch } from './authService.js';
import { calculateElo } from './eloService.js';
import { getAppConfig } from './platformStore.js';
const memoryMatches = [
    {
        id: 'm_seed_1',
        roomCode: 'KXMPRV',
        mode: 'quickmatch',
        gameMode: 'classic_1v1',
        timeControl: 'blitz_3_0',
        player0Name: 'ALICEONACID',
        player0RatingPre: 2328,
        player0RatingPost: 2340,
        player1Name: 'Qairy2015',
        player1RatingPre: 2197,
        player1RatingPost: 2185,
        winnerIndex: 0,
        winReason: 'goal_reached',
        totalPlies: 37,
        finishedAt: new Date(Date.now() - 1000 * 60 * 14).toISOString(),
    },
    {
        id: 'm_seed_2',
        roomCode: 'QVRNTL',
        mode: 'private',
        gameMode: 'center_rush',
        timeControl: 'blitz_5_0',
        player0Name: 'ItsmeVikash',
        player0RatingPre: 2250,
        player0RatingPost: 2266,
        player1Name: 'Boss',
        player1RatingPre: 2156,
        player1RatingPost: 2140,
        winnerIndex: 0,
        winReason: 'goal_reached',
        totalPlies: 32,
        finishedAt: new Date(Date.now() - 1000 * 60 * 48).toISOString(),
    },
];
export async function recordCompletedMatch(input) {
    const cfg = await getAppConfig();
    const p0 = input.players[0];
    const p1 = input.players[1];
    const ratingDelta = input.players.map(() => 0);
    if (p0 && p1 && input.players.length === 2 && (input.winnerIndex === 0 || input.winnerIndex === 1)) {
        const elo = calculateElo(p0.rating, p1.rating, input.winnerIndex);
        ratingDelta[0] = p0.isGuest || p0.isAiAgent ? 0 : elo.deltaA;
        ratingDelta[1] = p1.isGuest || p1.isAiAgent ? 0 : elo.deltaB;
    }
    else {
        // 3-4 player mode flat delta
        for (let i = 0; i < input.players.length; i++) {
            const p = input.players[i];
            if (!p.isGuest && !p.isAiAgent) {
                ratingDelta[i] = i === input.winnerIndex ? 24 : -8;
            }
        }
    }
    const analysis = input.players.length === 2 ? analyzeMatch(input.game) : null;
    const p0Post = (p0?.rating ?? 1200) + (ratingDelta[0] ?? 0);
    const p1Post = (p1?.rating ?? 1200) + (ratingDelta[1] ?? 0);
    if (isDatabaseReady()) {
        try {
            const match = await prisma.match.create({
                data: {
                    roomCode: input.roomCode,
                    mode: input.mode,
                    gameMode: input.gameMode,
                    timeControl: input.timeControlId,
                    wallsPerPlayer: input.wallsPerPlayer,
                    player0Id: p0 && !p0.isGuest && !p0.isAiAgent ? p0.id : null,
                    player0Name: p0?.username ?? 'Player 1',
                    player0RatingPre: p0?.rating ?? 1200,
                    player0RatingPost: p0Post,
                    player1Id: p1 && !p1.isGuest && !p1.isAiAgent ? p1.id : null,
                    player1Name: p1?.username ?? 'Player 2',
                    player1RatingPre: p1?.rating ?? 1200,
                    player1RatingPost: p1Post,
                    winnerIndex: input.winnerIndex,
                    winReason: input.winReason,
                    totalPlies: input.game.history.length,
                    analysisJson: analysis ? JSON.stringify(analysis) : null,
                    finishedAt: new Date(),
                    moves: {
                        create: input.game.history.map((m) => ({
                            ply: m.ply,
                            playerIndex: m.player,
                            actionType: m.action.type,
                            notation: m.notation,
                            payloadJson: JSON.stringify(m.action),
                        })),
                    },
                },
            });
            for (let i = 0; i < input.players.length; i++) {
                const pl = input.players[i];
                if (!pl || pl.isGuest || pl.isAiAgent)
                    continue;
                const won = i === input.winnerIndex;
                const reward = won ? cfg.economy.winRewardCoins : cfg.economy.lossRewardCoins;
                await updateUserRatingAfterMatch(pl.id, Math.max(100, pl.rating + (ratingDelta[i] ?? 0)), ratingDelta[i] ?? 0, won, reward, match.id);
            }
        }
        catch (err) {
            console.error('[MatchService] Failed to persist match to PostgreSQL:', err);
        }
    }
    else {
        memoryMatches.unshift({
            id: `m_${crypto.randomBytes(6).toString('hex')}`,
            roomCode: input.roomCode,
            mode: input.mode,
            gameMode: input.gameMode,
            timeControl: input.timeControlId,
            player0Name: p0?.username ?? 'Player 1',
            player0RatingPre: p0?.rating ?? 1200,
            player0RatingPost: p0Post,
            player1Name: p1?.username ?? 'Player 2',
            player1RatingPre: p1?.rating ?? 1200,
            player1RatingPost: p1Post,
            winnerIndex: input.winnerIndex,
            winReason: input.winReason,
            totalPlies: input.game.history.length,
            finishedAt: new Date().toISOString(),
        });
        if (memoryMatches.length > 100)
            memoryMatches.length = 100;
        for (let i = 0; i < input.players.length; i++) {
            const pl = input.players[i];
            if (!pl || pl.isGuest || pl.isAiAgent)
                continue;
            const won = i === input.winnerIndex;
            const reward = won ? cfg.economy.winRewardCoins : cfg.economy.lossRewardCoins;
            await updateUserRatingAfterMatch(pl.id, Math.max(100, pl.rating + (ratingDelta[i] ?? 0)), ratingDelta[i] ?? 0, won, reward);
        }
    }
    return { ratingDelta };
}
export async function getRecentMatches(limit = 15) {
    if (isDatabaseReady()) {
        const rows = await prisma.match.findMany({
            orderBy: { createdAt: 'desc' },
            take: limit,
        });
        return rows.map((r) => ({
            id: r.id,
            roomCode: r.roomCode,
            mode: r.mode,
            gameMode: r.gameMode,
            timeControl: r.timeControl,
            player0Name: r.player0Name,
            player0RatingPre: r.player0RatingPre,
            player0RatingPost: r.player0RatingPost,
            player1Name: r.player1Name,
            player1RatingPre: r.player1RatingPre,
            player1RatingPost: r.player1RatingPost,
            winnerIndex: r.winnerIndex,
            winReason: r.winReason,
            totalPlies: r.totalPlies,
            finishedAt: (r.finishedAt ?? r.createdAt).toISOString(),
        }));
    }
    return memoryMatches.slice(0, limit);
}
export async function getTotalMatchCount() {
    if (isDatabaseReady()) {
        return prisma.match.count();
    }
    return memoryMatches.length;
}
export async function getUserMatchAndRatingHistory(userId, username) {
    if (isDatabaseReady()) {
        const [ratings, matches] = await Promise.all([
            prisma.ratingHistory.findMany({
                where: { userId },
                orderBy: { createdAt: 'asc' },
                take: 25,
            }),
            prisma.match.findMany({
                where: { OR: [{ player0Id: userId }, { player1Id: userId }] },
                orderBy: { createdAt: 'desc' },
                take: 20,
            }),
        ]);
        return {
            ratingHistory: ratings.map((r) => ({
                rating: r.rating,
                delta: r.delta,
                createdAt: r.createdAt.toISOString(),
            })),
            recentMatches: matches.map((m) => {
                const isP0 = m.player0Id === userId;
                const opponentName = isP0 ? m.player1Name : m.player0Name;
                const opponentRating = isP0 ? m.player1RatingPre : m.player0RatingPre;
                const won = (isP0 && m.winnerIndex === 0) || (!isP0 && m.winnerIndex === 1);
                const delta = isP0
                    ? m.player0RatingPost - m.player0RatingPre
                    : m.player1RatingPost - m.player1RatingPre;
                return {
                    id: m.id,
                    gameMode: m.gameMode,
                    opponentName,
                    opponentRating,
                    won,
                    delta,
                    finishedAt: (m.finishedAt ?? m.createdAt).toISOString(),
                };
            }),
        };
    }
    const lower = username.toLowerCase();
    const matched = memoryMatches
        .filter((m) => m.player0Name.toLowerCase() === lower || m.player1Name.toLowerCase() === lower)
        .slice(0, 20);
    const recentMatches = matched.map((m) => {
        const isP0 = m.player0Name.toLowerCase() === lower;
        const opponentName = isP0 ? m.player1Name : m.player0Name;
        const opponentRating = isP0 ? m.player1RatingPre : m.player0RatingPre;
        const won = (isP0 && m.winnerIndex === 0) || (!isP0 && m.winnerIndex === 1);
        const delta = isP0
            ? m.player0RatingPost - m.player0RatingPre
            : m.player1RatingPost - m.player1RatingPre;
        return {
            id: m.id,
            gameMode: m.gameMode,
            opponentName,
            opponentRating,
            won,
            delta,
            finishedAt: m.finishedAt,
        };
    });
    const ratingHistory = matched
        .slice()
        .reverse()
        .map((m) => {
        const isP0 = m.player0Name.toLowerCase() === lower;
        return {
            rating: isP0 ? m.player0RatingPost : m.player1RatingPost,
            delta: isP0
                ? m.player0RatingPost - m.player0RatingPre
                : m.player1RatingPost - m.player1RatingPre,
            createdAt: m.finishedAt,
        };
    });
    return { ratingHistory, recentMatches };
}
