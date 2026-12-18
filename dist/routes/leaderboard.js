import { Router } from 'express';
import { getLeaderboardUsers } from '../services/authService.js';
import { getRecentMatches } from '../services/matchService.js';
import { getAppConfig } from '../services/platformStore.js';
export function createLeaderboardRouter() {
    const router = Router();
    router.get('/', async (req, res) => {
        const limit = Math.min(50, Math.max(1, Number(req.query.limit ?? 25) || 25));
        const periodRaw = String(req.query.period ?? 'weekly').toLowerCase();
        const period = periodRaw === 'monthly' || periodRaw === 'alltime' ? periodRaw : 'weekly';
        try {
            const [players, recentMatches, cfg] = await Promise.all([
                getLeaderboardUsers(limit, period),
                getRecentMatches(12),
                getAppConfig(),
            ]);
            res.json({
                period,
                seasonName: cfg.leaderboard.seasonName,
                seasonEndsAt: cfg.leaderboard.seasonEndsAt,
                prizePoolOrbs: period === 'monthly'
                    ? cfg.leaderboard.monthlyPrizePoolOrbs
                    : cfg.leaderboard.weeklyPrizePoolOrbs,
                players,
                recentMatches,
            });
        }
        catch (err) {
            res.status(500).json({
                error: err instanceof Error ? err.message : 'Failed to load leaderboard.',
            });
        }
    });
    return router;
}
