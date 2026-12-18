import 'dotenv/config';
import crypto from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import {
  createDefaultAppConfig,
  createDefaultDailyPuzzles,
  DEFAULT_BOTS,
  DEFAULT_SHOP_ITEMS,
} from '@orbclash/shared';

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

async function main() {
  // 1. Seed default Admin account
  await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      email: 'admin@orbclash.gg',
      passwordHash: hashPassword(process.env.ADMIN_DEFAULT_PASSWORD ?? 'OrbClashAdmin2026!'),
      role: 'ADMIN',
      rating: 2400,
      peakRating: 2400,
      weeklyPoints: 2100,
      monthlyPoints: 4500,
      coins: 50000,
      flameSaves: 99,
      isPremium: true,
      streak: 30,
      countryCode: 'IN',
    },
  });

  // 2. Seed Leaderboard Players
  const seedPlayers = [
    { username: 'ALICEONACID', rating: 2340, peakRating: 2390, weeklyPoints: 1924, monthlyPoints: 4120, wins: 96, losses: 18, countryCode: 'US', isPremium: true, streak: 14 },
    { username: 'Qairy2015', rating: 2185, peakRating: 2220, weeklyPoints: 1859, monthlyPoints: 3890, wins: 82, losses: 24, countryCode: 'MY', isPremium: false, streak: 9 },
    { username: 'Boss', rating: 2140, peakRating: 2195, weeklyPoints: 1854, monthlyPoints: 3740, wins: 74, losses: 21, countryCode: 'TR', isPremium: true, streak: 7 },
    { username: 'AgvaanD', rating: 1941, peakRating: 1990, weeklyPoints: 1850, monthlyPoints: 3520, wins: 61, losses: 26, countryCode: 'MN', isPremium: false, streak: 5 },
    { username: 'ItsmeVikash', rating: 2266, peakRating: 2310, weeklyPoints: 1803, monthlyPoints: 3910, wins: 89, losses: 20, countryCode: 'IN', isPremium: true, streak: 11 },
    { username: 'Salim', rating: 1687, peakRating: 1740, weeklyPoints: 1810, monthlyPoints: 3200, wins: 52, losses: 30, countryCode: 'SA', isPremium: false, streak: 4 },
  ];

  for (const p of seedPlayers) {
    await prisma.user.upsert({
      where: { username: p.username },
      update: {},
      create: {
        username: p.username,
        passwordHash: hashPassword('OrbClashSeed2026!'),
        rating: p.rating,
        peakRating: p.peakRating,
        weeklyPoints: p.weeklyPoints,
        monthlyPoints: p.monthlyPoints,
        wins: p.wins,
        losses: p.losses,
        gamesPlayed: p.wins + p.losses,
        coins: 1200,
        isPremium: p.isPremium,
        streak: p.streak,
        countryCode: p.countryCode,
      },
    });
  }

  // 3. Seed 32 Bots
  for (const bot of DEFAULT_BOTS) {
    await prisma.botProfile.upsert({
      where: { id: bot.id },
      update: {},
      create: bot,
    });
  }

  // 4. Seed Shop Items
  for (const item of DEFAULT_SHOP_ITEMS) {
    await prisma.shopItem.upsert({
      where: { id: item.id },
      update: {},
      create: {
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

  // 5. Seed Daily Puzzles
  for (const pz of createDefaultDailyPuzzles()) {
    await prisma.dailyPuzzle.upsert({
      where: { id: pz.id },
      update: {},
      create: {
        id: pz.id,
        title: pz.title,
        description: pz.description,
        difficulty: pz.difficulty,
        rewardCoins: pz.rewardCoins,
        activeDate: pz.activeDate,
        enabled: pz.enabled,
        stateJson: JSON.stringify(pz.initialState),
        hint: pz.hint,
        solutionJson: JSON.stringify(pz.solutionNotations),
      },
    });
  }

  // 6. Seed Master App Config
  await prisma.appSetting.upsert({
    where: { key: 'master_config' },
    update: {},
    create: {
      key: 'master_config',
      valueJson: JSON.stringify(createDefaultAppConfig()),
    },
  });

  console.log('Seeded OrbClash Admin, Leaderboard, 32 Bots, Shop Catalog, Daily Puzzles & Master Config.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
