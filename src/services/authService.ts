import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import type { LeaderboardPeriod } from '@orbclash/shared';
import { config } from '../config.js';
import { isDatabaseReady, prisma } from '../db.js';

export interface PublicUser {
  id: string;
  username: string;
  email: string | null;
  role: 'USER' | 'ADMIN';
  rating: number;
  peakRating: number;
  weeklyPoints: number;
  monthlyPoints: number;
  wins: number;
  losses: number;
  gamesPlayed: number;
  coins: number;
  flameSaves: number;
  isPremium: boolean;
  streak: number;
  countryCode: string | null;
  isBanned: boolean;
  equippedOrb1: string;
  equippedOrb2: string;
  equippedWall: string;
  equippedBoard: string;
  equippedCard: string;
  equippedAvatar: string;
  equippedFrame: string;
  createdAt: string;
}

interface MemoryUser extends PublicUser {
  passwordHash: string;
}

const memoryUsers = new Map<string, MemoryUser>();

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(':');
  if (!salt || !keyHex) return false;
  const key = Buffer.from(keyHex, 'hex');
  const derived = crypto.scryptSync(password, salt, 64);
  if (key.length !== derived.length) return false;
  return crypto.timingSafeEqual(key, derived);
}

function seedMemoryUsers() {
  const now = Date.now();
  const baseDefaults = {
    email: null as string | null,
    role: 'USER' as 'USER' | 'ADMIN',
    coins: 650,
    flameSaves: 3,
    isBanned: false,
    equippedOrb1: 'orb-classic-blue',
    equippedOrb2: 'orb-classic-red',
    equippedWall: 'wall-classic',
    equippedBoard: 'board-ivory',
    equippedCard: 'card-ivory',
    equippedAvatar: 'avatar-default',
    equippedFrame: 'frame-none',
  };

  // Seed default Admin
  memoryUsers.set('usr-admin', {
    ...baseDefaults,
    id: 'usr-admin',
    username: 'admin',
    email: 'admin@orbclash.gg',
    role: 'ADMIN',
    rating: 2400,
    peakRating: 2400,
    weeklyPoints: 2100,
    monthlyPoints: 4500,
    wins: 48,
    losses: 6,
    gamesPlayed: 54,
    coins: 50000,
    flameSaves: 99,
    isPremium: true,
    streak: 30,
    countryCode: 'IN',
    equippedFrame: 'frame-diamond',
    passwordHash: hashPassword(config.adminDefaultPassword),
    createdAt: new Date(now - 86_400_000 * 60).toISOString(),
  });

  const seeds = [
    { id: 'seed-1', username: 'ALICEONACID', rating: 2340, peakRating: 2390, weeklyPoints: 1924, monthlyPoints: 4120, wins: 96, losses: 18, countryCode: 'US', isPremium: true, streak: 14, equippedFrame: 'frame-s1-gold' },
    { id: 'seed-2', username: 'Qairy2015', rating: 2185, peakRating: 2220, weeklyPoints: 1859, monthlyPoints: 3890, wins: 82, losses: 24, countryCode: 'MY', isPremium: false, streak: 9, equippedFrame: 'frame-none' },
    { id: 'seed-3', username: 'Boss', rating: 2140, peakRating: 2195, weeklyPoints: 1854, monthlyPoints: 3740, wins: 74, losses: 21, countryCode: 'TR', isPremium: true, streak: 7, equippedFrame: 'frame-s1-gold' },
    { id: 'seed-4', username: 'AgvaanD', rating: 1441, peakRating: 1520, weeklyPoints: 1850, monthlyPoints: 3520, wins: 61, losses: 26, countryCode: 'MN', isPremium: false, streak: 5, equippedFrame: 'frame-none' },
    { id: 'seed-5', username: 'Mohamad', rating: 1388, peakRating: 1440, weeklyPoints: 1843, monthlyPoints: 3340, wins: 49, losses: 31, countryCode: 'EG', isPremium: false, streak: 3, equippedFrame: 'frame-none' },
    { id: 'seed-6', username: 'Salim', rating: 1287, peakRating: 1360, weeklyPoints: 1810, monthlyPoints: 3200, wins: 52, losses: 30, countryCode: 'SA', isPremium: false, streak: 4, equippedFrame: 'frame-none' },
    { id: 'seed-7', username: 'ItsmeVikash', rating: 2266, peakRating: 2310, weeklyPoints: 1803, monthlyPoints: 3910, wins: 89, losses: 20, countryCode: 'IN', isPremium: true, streak: 11, equippedFrame: 'frame-diamond' },
    { id: 'seed-8', username: 'AetherVex', rating: 2110, peakRating: 2165, weeklyPoints: 1765, monthlyPoints: 3650, wins: 64, losses: 22, countryCode: 'DE', isPremium: true, streak: 6, equippedFrame: 'frame-s1-gold' },
  ];

  for (const s of seeds) {
    memoryUsers.set(s.id, {
      ...baseDefaults,
      ...s,
      gamesPlayed: s.wins + s.losses,
      passwordHash: hashPassword('OrbClashSeed2026!'),
      createdAt: new Date(now - 86_400_000 * 14).toISOString(),
    });
  }
}

seedMemoryUsers();

function toPublicUser(u: {
  id: string;
  username: string;
  email: string | null;
  role: string;
  rating: number;
  peakRating: number;
  weeklyPoints: number;
  monthlyPoints: number;
  wins: number;
  losses: number;
  gamesPlayed: number;
  coins: number;
  flameSaves: number;
  isPremium: boolean;
  streak: number;
  countryCode: string | null;
  isBanned: boolean;
  equippedOrb1: string;
  equippedOrb2: string;
  equippedWall: string;
  equippedBoard: string;
  equippedCard?: string;
  equippedAvatar: string;
  equippedFrame: string;
  createdAt: Date | string;
}): PublicUser {
  return {
    id: u.id,
    username: u.username,
    email: u.email,
    role: u.role === 'ADMIN' ? 'ADMIN' : 'USER',
    rating: u.rating,
    peakRating: u.peakRating,
    weeklyPoints: u.weeklyPoints,
    monthlyPoints: u.monthlyPoints,
    wins: u.wins,
    losses: u.losses,
    gamesPlayed: u.gamesPlayed,
    coins: u.coins,
    flameSaves: u.flameSaves,
    isPremium: u.isPremium,
    streak: u.streak,
    countryCode: u.countryCode,
    isBanned: u.isBanned,
    equippedOrb1: u.equippedOrb1,
    equippedOrb2: u.equippedOrb2,
    equippedWall: u.equippedWall,
    equippedBoard: u.equippedBoard,
    equippedCard: u.equippedCard ?? 'card-ivory',
    equippedAvatar: u.equippedAvatar,
    equippedFrame: u.equippedFrame,
    createdAt: typeof u.createdAt === 'string' ? u.createdAt : u.createdAt.toISOString(),
  };
}

export function signAuthToken(user: { id: string; username: string; role: string }): string {
  return jwt.sign({ sub: user.id, username: user.username, role: user.role }, config.jwtSecret, {
    expiresIn: '14d',
  });
}

export function verifyAuthToken(
  token: string
): { id: string; username: string; role: 'USER' | 'ADMIN' } | null {
  try {
    const decoded = jwt.verify(token, config.jwtSecret) as {
      sub?: string;
      username?: string;
      role?: string;
    };
    if (!decoded.sub || !decoded.username) return null;
    return {
      id: decoded.sub,
      username: decoded.username,
      role: decoded.role === 'ADMIN' ? 'ADMIN' : 'USER',
    };
  } catch {
    return null;
  }
}

export async function registerUser(
  usernameRaw: string,
  password: string,
  emailRaw?: string,
  startingCoins = 250,
  startingFlameSaves = 3,
  countryCode?: string
): Promise<{ user: PublicUser; token: string }> {
  const username = usernameRaw.trim();
  const email = emailRaw?.trim() || null;

  if (username.length < 3 || username.length > 24 || !/^[a-zA-Z0-9_-]+$/.test(username)) {
    throw new Error('Username must be 3–24 letters, numbers, underscores, or hyphens.');
  }
  if (password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  const passwordHash = hashPassword(password);

  if (isDatabaseReady()) {
    const existing = await prisma.user.findFirst({
      where: email
        ? { OR: [{ username: { equals: username, mode: 'insensitive' } }, { email }] }
        : { username: { equals: username, mode: 'insensitive' } },
    });
    if (existing) throw new Error('Username or email is already taken.');

    const created = await prisma.user.create({
      data: {
        username,
        email,
        passwordHash,
        coins: startingCoins,
        flameSaves: startingFlameSaves,
        countryCode: countryCode?.toUpperCase() || null,
      },
    });
    const pub = toPublicUser(created);
    return { user: pub, token: signAuthToken(pub) };
  }

  for (const existing of memoryUsers.values()) {
    if (existing.username.toLowerCase() === username.toLowerCase()) {
      throw new Error('Username is already taken.');
    }
    if (email && existing.email?.toLowerCase() === email.toLowerCase()) {
      throw new Error('Email is already registered.');
    }
  }

  const mem: MemoryUser = {
    id: `usr_${crypto.randomBytes(6).toString('hex')}`,
    username,
    email,
    passwordHash,
    role: 'USER',
    rating: 1200,
    peakRating: 1200,
    weeklyPoints: 1000,
    monthlyPoints: 1000,
    wins: 0,
    losses: 0,
    gamesPlayed: 0,
    coins: startingCoins,
    flameSaves: startingFlameSaves,
    isPremium: false,
    streak: 1,
    countryCode: countryCode?.toUpperCase() || null,
    isBanned: false,
    equippedOrb1: 'orb-classic-blue',
    equippedOrb2: 'orb-classic-red',
    equippedWall: 'wall-classic',
    equippedBoard: 'board-ivory',
    equippedCard: 'card-ivory',
    equippedAvatar: 'avatar-default',
    equippedFrame: 'frame-none',
    createdAt: new Date().toISOString(),
  };
  memoryUsers.set(mem.id, mem);
  const pub = toPublicUser(mem);
  return { user: pub, token: signAuthToken(pub) };
}

export async function loginUser(
  usernameRaw: string,
  password: string
): Promise<{ user: PublicUser; token: string }> {
  const username = usernameRaw.trim();

  if (isDatabaseReady()) {
    const found = await prisma.user.findFirst({
      where: { username: { equals: username, mode: 'insensitive' } },
    });
    if (!found || !verifyPassword(password, found.passwordHash)) {
      throw new Error('Invalid username or password.');
    }
    if (found.isBanned) {
      throw new Error('This account has been suspended by an administrator.');
    }
    const pub = toPublicUser(found);
    return { user: pub, token: signAuthToken(pub) };
  }

  let found: MemoryUser | undefined;
  for (const u of memoryUsers.values()) {
    if (u.username.toLowerCase() === username.toLowerCase()) {
      found = u;
      break;
    }
  }
  if (!found || !verifyPassword(password, found.passwordHash)) {
    throw new Error('Invalid username or password.');
  }
  if (found.isBanned) {
    throw new Error('This account has been suspended by an administrator.');
  }
  const pub = toPublicUser(found);
  return { user: pub, token: signAuthToken(pub) };
}

export interface GoogleAuthInput {
  idToken?: string;
  accessToken?: string;
  email?: string;
  name?: string;
  preferredUsername?: string;
  startingCoins?: number;
  startingFlameSaves?: number;
}

async function verifyGoogleCredentials(input: GoogleAuthInput): Promise<{ email: string; name: string }> {
  if (input.idToken) {
    const res = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(input.idToken)}`
    );
    if (!res.ok) throw new Error('Invalid Google ID token.');
    const payload = (await res.json()) as {
      email?: string;
      name?: string;
      aud?: string;
      email_verified?: string | boolean;
    };
    if (
      config.googleClientIds.length > 0 &&
      (!payload.aud || !config.googleClientIds.includes(payload.aud))
    ) {
      throw new Error('Google ID token audience does not match this app.');
    }
    if (payload.email_verified === 'false' || payload.email_verified === false) {
      throw new Error('Google email address is not verified.');
    }
    if (!payload.email) throw new Error('Google account email was not returned.');
    return {
      email: payload.email.toLowerCase(),
      name: payload.name || payload.email.split('@')[0],
    };
  }

  if (input.accessToken) {
    const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${input.accessToken}` },
    });
    if (!res.ok) throw new Error('Invalid Google access token.');
    const payload = (await res.json()) as { email?: string; name?: string; email_verified?: boolean };
    if (payload.email_verified === false) {
      throw new Error('Google email address is not verified.');
    }
    if (!payload.email) throw new Error('Google account email was not returned.');
    return {
      email: payload.email.toLowerCase(),
      name: payload.name || payload.email.split('@')[0],
    };
  }

  // Dev / Expo Go direct Google account flow (disabled in production unless explicitly enabled)
  if (config.nodeEnv === 'production' && !config.allowDevGoogleAuth) {
    throw new Error('Google OAuth token is required in production.');
  }
  const email = (input.email ?? '').trim().toLowerCase();
  if (!email || !email.includes('@')) {
    throw new Error('Please enter a valid Google email address.');
  }
  const name = (input.name ?? email.split('@')[0]).trim();
  return { email, name };
}

function sanitizeBaseUsername(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 18);
  return cleaned.length >= 3 ? cleaned : `OrbPlayer`;
}

export async function loginOrRegisterWithGoogle(
  input: GoogleAuthInput
): Promise<{ user: PublicUser; token: string; isNewUser: boolean }> {
  const { email, name } = await verifyGoogleCredentials(input);
  const startingCoins = input.startingCoins ?? 250;
  const startingFlameSaves = input.startingFlameSaves ?? 3;

  if (isDatabaseReady()) {
    const existing = await prisma.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
    });
    if (existing) {
      if (existing.isBanned) throw new Error('This account has been suspended by an administrator.');
      const pub = toPublicUser(existing);
      return { user: pub, token: signAuthToken(pub), isNewUser: false };
    }

    const base = sanitizeBaseUsername(input.preferredUsername || name);
    let candidate = base;
    for (let i = 0; i < 10; i++) {
      const taken = await prisma.user.findFirst({
        where: { username: { equals: candidate, mode: 'insensitive' } },
      });
      if (!taken) break;
      candidate = `${base.slice(0, 14)}${Math.floor(100 + Math.random() * 899)}`;
    }

    const created = await prisma.user.create({
      data: {
        username: candidate,
        email,
        passwordHash: hashPassword(crypto.randomBytes(24).toString('hex')),
        coins: startingCoins,
        flameSaves: startingFlameSaves,
      },
    });
    const pub = toPublicUser(created);
    return { user: pub, token: signAuthToken(pub), isNewUser: true };
  }

  for (const existing of memoryUsers.values()) {
    if (existing.email && existing.email.toLowerCase() === email) {
      if (existing.isBanned) throw new Error('This account has been suspended by an administrator.');
      const pub = toPublicUser(existing);
      return { user: pub, token: signAuthToken(pub), isNewUser: false };
    }
  }

  const base = sanitizeBaseUsername(input.preferredUsername || name);
  let candidate = base;
  const isTaken = (u: string) =>
    Array.from(memoryUsers.values()).some((m) => m.username.toLowerCase() === u.toLowerCase());
  while (isTaken(candidate)) {
    candidate = `${base.slice(0, 14)}${Math.floor(100 + Math.random() * 899)}`;
  }

  const mem: MemoryUser = {
    id: `usr_${crypto.randomBytes(6).toString('hex')}`,
    username: candidate,
    email,
    passwordHash: hashPassword(crypto.randomBytes(24).toString('hex')),
    role: 'USER',
    rating: 1200,
    peakRating: 1200,
    weeklyPoints: 1000,
    monthlyPoints: 1000,
    wins: 0,
    losses: 0,
    gamesPlayed: 0,
    coins: startingCoins,
    flameSaves: startingFlameSaves,
    isPremium: false,
    streak: 1,
    countryCode: null,
    isBanned: false,
    equippedOrb1: 'orb-classic-blue',
    equippedOrb2: 'orb-classic-red',
    equippedWall: 'wall-classic',
    equippedBoard: 'board-ivory',
    equippedCard: 'card-ivory',
    equippedAvatar: 'avatar-default',
    equippedFrame: 'frame-none',
    createdAt: new Date().toISOString(),
  };
  memoryUsers.set(mem.id, mem);
  const pub = toPublicUser(mem);
  return { user: pub, token: signAuthToken(pub), isNewUser: true };
}

export async function getUserById(id: string): Promise<PublicUser | null> {
  if (isDatabaseReady()) {
    const u = await prisma.user.findUnique({ where: { id } });
    return u ? toPublicUser(u) : null;
  }
  const mem = memoryUsers.get(id);
  return mem ? toPublicUser(mem) : null;
}

export async function findUserByUsername(username: string): Promise<PublicUser | null> {
  if (isDatabaseReady()) {
    const u = await prisma.user.findFirst({
      where: { username: { equals: username.trim(), mode: 'insensitive' } },
    });
    return u ? toPublicUser(u) : null;
  }
  for (const u of memoryUsers.values()) {
    if (u.username.toLowerCase() === username.trim().toLowerCase()) {
      return toPublicUser(u);
    }
  }
  return null;
}

export async function listAllUsers(search = ''): Promise<PublicUser[]> {
  const q = search.trim().toLowerCase();
  if (isDatabaseReady()) {
    const rows = await prisma.user.findMany({
      where: q
        ? {
            OR: [
              { username: { contains: q, mode: 'insensitive' } },
              { email: { contains: q, mode: 'insensitive' } },
            ],
          }
        : undefined,
      orderBy: [{ rating: 'desc' }],
      take: 200,
    });
    return rows.map(toPublicUser);
  }

  return Array.from(memoryUsers.values())
    .filter(
      (u) =>
        !q ||
        u.username.toLowerCase().includes(q) ||
        (u.email && u.email.toLowerCase().includes(q))
    )
    .sort((a, b) => b.rating - a.rating)
    .map(toPublicUser);
}

export type AdminUserPatch = Partial<{
  rating: number;
  coins: number;
  flameSaves: number;
  isPremium: boolean;
  isBanned: boolean;
  role: 'USER' | 'ADMIN';
  streak: number;
  weeklyPoints: number;
  monthlyPoints: number;
  countryCode: string | null;
  equippedOrb1: string;
  equippedOrb2: string;
  equippedWall: string;
  equippedBoard: string;
  equippedCard: string;
  equippedAvatar: string;
  equippedFrame: string;
}>;

export async function patchUser(userId: string, patch: AdminUserPatch): Promise<PublicUser | null> {
  if (isDatabaseReady()) {
    const existing = await prisma.user.findUnique({ where: { id: userId } });
    if (!existing) return null;
    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        ...patch,
        peakRating:
          patch.rating !== undefined ? Math.max(existing.peakRating, patch.rating) : undefined,
      },
    });
    return toPublicUser(updated);
  }

  const mem = memoryUsers.get(userId);
  if (!mem) return null;
  Object.assign(mem, patch);
  if (patch.rating !== undefined) {
    mem.peakRating = Math.max(mem.peakRating, patch.rating);
  }
  return toPublicUser(mem);
}

export async function deleteUserById(userId: string): Promise<boolean> {
  if (isDatabaseReady()) {
    try {
      await prisma.user.delete({ where: { id: userId } });
      return true;
    } catch {
      return false;
    }
  }
  return memoryUsers.delete(userId);
}

export async function adjustUserCoins(
  userId: string,
  coinDelta: number,
  flameSaveDelta = 0
): Promise<PublicUser | null> {
  const current = await getUserById(userId);
  if (!current) return null;
  return patchUser(userId, {
    coins: Math.max(0, current.coins + coinDelta),
    flameSaves: Math.max(0, current.flameSaves + flameSaveDelta),
  });
}

export async function updateUserRatingAfterMatch(
  userId: string,
  newRating: number,
  delta: number,
  won: boolean,
  rewardCoins: number,
  matchId?: string
): Promise<void> {
  const pointsGain = won ? 32 : 8;

  if (isDatabaseReady()) {
    const current = await prisma.user.findUnique({ where: { id: userId } });
    if (!current) return;
    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: {
          rating: newRating,
          peakRating: Math.max(current.peakRating, newRating),
          wins: { increment: won ? 1 : 0 },
          losses: { increment: won ? 0 : 1 },
          gamesPlayed: { increment: 1 },
          coins: { increment: rewardCoins },
          weeklyPoints: { increment: pointsGain },
          monthlyPoints: { increment: pointsGain },
        },
      }),
      prisma.ratingHistory.create({
        data: {
          userId,
          matchId: matchId ?? null,
          rating: newRating,
          delta,
        },
      }),
    ]);
    return;
  }

  const mem = memoryUsers.get(userId);
  if (!mem) return;
  mem.rating = newRating;
  mem.peakRating = Math.max(mem.peakRating, newRating);
  mem.wins += won ? 1 : 0;
  mem.losses += won ? 0 : 1;
  mem.gamesPlayed += 1;
  mem.coins += rewardCoins;
  mem.weeklyPoints += pointsGain;
  mem.monthlyPoints += pointsGain;
}

export async function resetLeaderboardSeason(
  period: 'weekly' | 'monthly',
  prizePoolOrbs: number
): Promise<{ rewardedCount: number }> {
  const topUsers = await getLeaderboardUsers(10, period);
  const weights = [0.35, 0.2, 0.15, 0.08, 0.06, 0.04, 0.04, 0.03, 0.03, 0.02];

  for (let i = 0; i < topUsers.length; i++) {
    const prize = Math.round(prizePoolOrbs * (weights[i] ?? 0.01));
    await adjustUserCoins(topUsers[i].id, prize);
  }

  if (isDatabaseReady()) {
    await prisma.user.updateMany({
      data: period === 'weekly' ? { weeklyPoints: 1000 } : { monthlyPoints: 1000 },
    });
  } else {
    for (const u of memoryUsers.values()) {
      if (period === 'weekly') u.weeklyPoints = 1000;
      else u.monthlyPoints = 1000;
    }
  }

  return { rewardedCount: topUsers.length };
}

export async function getLeaderboardUsers(
  limit = 25,
  period: LeaderboardPeriod = 'alltime'
): Promise<PublicUser[]> {
  if (isDatabaseReady()) {
    const orderBy =
      period === 'weekly'
        ? [{ weeklyPoints: 'desc' as const }, { rating: 'desc' as const }]
        : period === 'monthly'
        ? [{ monthlyPoints: 'desc' as const }, { rating: 'desc' as const }]
        : [{ rating: 'desc' as const }, { wins: 'desc' as const }];

    const rows = await prisma.user.findMany({
      where: { isBanned: false },
      orderBy,
      take: limit,
    });
    return rows.map(toPublicUser);
  }

  return Array.from(memoryUsers.values())
    .filter((u) => !u.isBanned)
    .sort((a, b) => {
      if (period === 'weekly') return b.weeklyPoints - a.weeklyPoints || b.rating - a.rating;
      if (period === 'monthly') return b.monthlyPoints - a.monthlyPoints || b.rating - a.rating;
      return b.rating - a.rating || b.wins - a.wins;
    })
    .slice(0, limit)
    .map(toPublicUser);
}

export async function resolvePlayerIdentity(payload: {
  username?: string;
  token?: string | null;
}): Promise<{
  id: string;
  username: string;
  rating: number;
  isGuest: boolean;
  isPremium: boolean;
  countryCode: string | null;
  equippedOrb: string;
}> {
  if (payload.token) {
    const decoded = verifyAuthToken(payload.token);
    if (decoded) {
      const user = await getUserById(decoded.id);
      if (user) {
        if (user.isBanned) {
          throw new Error('Your account is suspended.');
        }
        return {
          id: user.id,
          username: user.username,
          rating: user.rating,
          isGuest: false,
          isPremium: user.isPremium,
          countryCode: user.countryCode,
          equippedOrb: user.equippedOrb1,
        };
      }
    }
  }

  const cleaned = (payload.username ?? '')
    .trim()
    .replace(/[^a-zA-Z0-9 _-]/g, '')
    .slice(0, 20);
  const fallbackName =
    cleaned.length >= 2 ? cleaned : `Orb_${Math.floor(1000 + Math.random() * 8999)}`;

  return {
    id: `guest_${crypto.randomBytes(5).toString('hex')}`,
    username: fallbackName,
    rating: 1200,
    isGuest: true,
    isPremium: false,
    countryCode: null,
    equippedOrb: 'orb-classic-blue',
  };
}
