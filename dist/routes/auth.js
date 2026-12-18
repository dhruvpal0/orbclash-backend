import { Router } from 'express';
import { z } from 'zod';
import { getUserById, loginOrRegisterWithGoogle, loginUser, patchUser, registerUser, verifyAuthToken, } from '../services/authService.js';
import { getUserMatchAndRatingHistory } from '../services/matchService.js';
import { getAppConfig } from '../services/platformStore.js';
const registerSchema = z.object({
    username: z.string().min(3).max(24),
    password: z.string().min(6).max(72),
    email: z.string().email().optional().or(z.literal('')),
    countryCode: z.string().max(4).optional(),
});
const loginSchema = z.object({
    username: z.string().min(1),
    password: z.string().min(1),
});
const googleAuthSchema = z.object({
    idToken: z.string().optional(),
    accessToken: z.string().optional(),
    email: z.string().email().optional(),
    name: z.string().max(60).optional(),
    preferredUsername: z.string().max(24).optional(),
});
export function createAuthRouter() {
    const router = Router();
    router.post('/google', async (req, res) => {
        const parsed = googleAuthSchema.safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid Google sign-in payload.' });
            return;
        }
        try {
            const cfg = await getAppConfig();
            const result = await loginOrRegisterWithGoogle({
                ...parsed.data,
                startingCoins: cfg.economy.startingCoins,
                startingFlameSaves: cfg.economy.startingFlameSaves,
            });
            res.json(result);
        }
        catch (err) {
            res.status(401).json({ error: err instanceof Error ? err.message : 'Google sign-in failed.' });
        }
    });
    router.post('/register', async (req, res) => {
        const parsed = registerSchema.safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid input.' });
            return;
        }
        try {
            const cfg = await getAppConfig();
            const result = await registerUser(parsed.data.username, parsed.data.password, parsed.data.email || undefined, cfg.economy.startingCoins, cfg.economy.startingFlameSaves, parsed.data.countryCode);
            res.status(201).json(result);
        }
        catch (err) {
            res.status(409).json({ error: err instanceof Error ? err.message : 'Registration failed.' });
        }
    });
    router.post('/login', async (req, res) => {
        const parsed = loginSchema.safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({ error: 'Username and password are required.' });
            return;
        }
        try {
            const result = await loginUser(parsed.data.username, parsed.data.password);
            res.json(result);
        }
        catch (err) {
            res.status(401).json({ error: err instanceof Error ? err.message : 'Invalid credentials.' });
        }
    });
    router.get('/me', async (req, res) => {
        const authHeader = req.headers.authorization;
        const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
        if (!token) {
            res.status(401).json({ error: 'Missing bearer token.' });
            return;
        }
        const decoded = verifyAuthToken(token);
        if (!decoded) {
            res.status(401).json({ error: 'Invalid or expired token.' });
            return;
        }
        const user = await getUserById(decoded.id);
        if (!user) {
            res.status(404).json({ error: 'User not found.' });
            return;
        }
        res.json({ user });
    });
    router.get('/me/history', async (req, res) => {
        const authHeader = req.headers.authorization;
        const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
        const decoded = token ? verifyAuthToken(token) : null;
        if (!decoded) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const user = await getUserById(decoded.id);
        if (!user) {
            res.status(404).json({ error: 'User not found.' });
            return;
        }
        const history = await getUserMatchAndRatingHistory(user.id, user.username);
        res.json(history);
    });
    router.patch('/profile', async (req, res) => {
        const authHeader = req.headers.authorization;
        const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
        const decoded = token ? verifyAuthToken(token) : null;
        if (!decoded) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const countryCode = typeof req.body?.countryCode === 'string'
            ? req.body.countryCode.trim().toUpperCase().slice(0, 2)
            : undefined;
        const updated = await patchUser(decoded.id, { countryCode });
        res.json({ user: updated });
    });
    return router;
}
