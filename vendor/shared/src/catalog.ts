import { createInitialGameState } from './engine.js';
import {
  AiAgentProfile,
  AppConfig,
  BoardThemeSpec,
  BotProfile,
  CardThemeSpec,
  DailyPuzzle,
  ShopItem,
} from './types.js';

export const BOARD_THEMES: BoardThemeSpec[] = [
  {
    id: 'board-ivory',
    name: 'Classic Ivory',
    subtitle: 'Tournament stone & crisp slate',
    category: 'light',
    isFree: true,
    requiredElo: 0,
    isPremiumOnly: false,
    priceCoins: 0,
    animated: false,
    frameBg: '#DED9CC',
    frameGradientTo: '#CFC8B8',
    cellBg: '#F9F7F1',
    cellAltBg: '#F2EFE6',
    cellStroke: '#D5CFC1',
    topGoalBg: '#D8E7F8',
    bottomGoalBg: '#FADED9',
    kingBoxBg: '#FDE047',
    kingBoxBorder: '#CA8A04',
    wallColor: '#5B564D',
  },
  {
    id: 'board-wood-oak',
    name: 'Warm Oak Wood',
    subtitle: 'Teak border & honey maple tiles',
    category: 'wood',
    isFree: true,
    requiredElo: 0,
    isPremiumOnly: false,
    priceCoins: 0,
    animated: false,
    frameBg: '#7C4D25',
    frameGradientTo: '#5A3415',
    cellBg: '#F4DFBE',
    cellAltBg: '#EAD0A6',
    cellStroke: '#C59A67',
    topGoalBg: '#CBE2F0',
    bottomGoalBg: '#F2CFC3',
    kingBoxBg: '#FACC15',
    kingBoxBorder: '#92400E',
    wallColor: '#582F0E',
  },
  {
    id: 'board-coffee',
    name: 'Espresso Coffee',
    subtitle: 'Dark roast border & oat crema',
    category: 'coffee',
    isFree: false,
    requiredElo: 1300,
    isPremiumOnly: false,
    priceCoins: 350,
    animated: false,
    frameBg: '#2C1811',
    frameGradientTo: '#1A0D09',
    cellBg: '#EAD9C7',
    cellAltBg: '#DCC4AC',
    cellStroke: '#A17C65',
    topGoalBg: '#C8DCE5',
    bottomGoalBg: '#ECC4BC',
    kingBoxBg: '#FBBF24',
    kingBoxBorder: '#78350F',
    wallColor: '#4A2511',
  },
  {
    id: 'board-obsidian',
    name: 'Midnight Dark',
    subtitle: 'Deep obsidian & luminous slate',
    category: 'dark',
    isFree: false,
    requiredElo: 1450,
    isPremiumOnly: false,
    priceCoins: 450,
    animated: false,
    frameBg: '#090F1E',
    frameGradientTo: '#111C33',
    cellBg: '#192642',
    cellAltBg: '#1F2F50',
    cellStroke: '#2E436E',
    topGoalBg: '#113A57',
    bottomGoalBg: '#461C2E',
    kingBoxBg: '#FBBF24',
    kingBoxBorder: '#F59E0B',
    wallColor: '#F59E0B',
    accentGlow: '#38BDF8',
  },
  {
    id: 'board-walnut',
    name: 'Royal Walnut',
    subtitle: 'Rich mahogany & antique brass',
    category: 'wood',
    isFree: false,
    requiredElo: 1600,
    isPremiumOnly: false,
    priceCoins: 500,
    animated: false,
    frameBg: '#3D1D12',
    frameGradientTo: '#241008',
    cellBg: '#DFBC94',
    cellAltBg: '#CFA679',
    cellStroke: '#9B6B43',
    topGoalBg: '#BDD7E6',
    bottomGoalBg: '#EBBFB6',
    kingBoxBg: '#FDE047',
    kingBoxBorder: '#B45309',
    wallColor: '#3B190B',
  },
  {
    id: 'board-aurora',
    name: 'Aurora Gradient',
    subtitle: 'Animated prism teal & sapphire',
    category: 'gradient',
    isFree: false,
    requiredElo: 1750,
    isPremiumOnly: false,
    priceCoins: 650,
    animated: true,
    frameBg: '#0B112B',
    frameGradientTo: '#0E7490',
    cellBg: '#152548',
    cellAltBg: '#1A315A',
    cellStroke: '#22D3EE',
    topGoalBg: '#0D506E',
    bottomGoalBg: '#4F1B48',
    kingBoxBg: '#FDE047',
    kingBoxBorder: '#22D3EE',
    wallColor: '#22D3EE',
    accentGlow: '#22D3EE',
  },
  {
    id: 'board-sunset',
    name: 'Sunset Ember',
    subtitle: 'Animated plum & golden amber',
    category: 'gradient',
    isFree: false,
    requiredElo: 1900,
    isPremiumOnly: false,
    priceCoins: 750,
    animated: true,
    frameBg: '#3D0F29',
    frameGradientTo: '#B45309',
    cellBg: '#581D3B',
    cellAltBg: '#6B2442',
    cellStroke: '#FB7185',
    topGoalBg: '#3B2C66',
    bottomGoalBg: '#83293A',
    kingBoxBg: '#FEF08A',
    kingBoxBorder: '#F97316',
    wallColor: '#FDBA74',
    accentGlow: '#FB7185',
  },
  {
    id: 'board-cyber-neon',
    name: 'Cyber Pulse',
    subtitle: 'Animated indigo & neon magenta',
    category: 'gradient',
    isFree: false,
    requiredElo: 2100,
    isPremiumOnly: true,
    priceCoins: 900,
    animated: true,
    frameBg: '#06071A',
    frameGradientTo: '#4338CA',
    cellBg: '#111738',
    cellAltBg: '#161F4D',
    cellStroke: '#818CF8',
    topGoalBg: '#0B3F63',
    bottomGoalBg: '#571242',
    kingBoxBg: '#FACC15',
    kingBoxBorder: '#E879F9',
    wallColor: '#38BDF8',
    accentGlow: '#C084FC',
  },
  {
    id: 'board-neon-night',
    name: 'Neon Abyss Glow',
    subtitle: 'Deep navy cells with luminous neon aura',
    category: 'dark',
    isFree: false,
    requiredElo: 1350,
    isPremiumOnly: false,
    priceCoins: 380,
    animated: true,
    frameBg: '#090F1A',
    frameGradientTo: '#111C31',
    cellBg: '#1D283E',
    cellAltBg: '#23304A',
    cellStroke: '#2E3F60',
    topGoalBg: '#113A57',
    bottomGoalBg: '#461C2E',
    kingBoxBg: '#FDE047',
    kingBoxBorder: '#38BDF8',
    wallColor: '#38BDF8',
    accentGlow: '#38BDF8',
  },
  {
    id: 'board-ice-glow',
    name: 'Arctic Neon Ice',
    subtitle: 'Frost white grid & electric cyan beams',
    category: 'light',
    isFree: false,
    requiredElo: 1500,
    isPremiumOnly: false,
    priceCoins: 420,
    animated: true,
    frameBg: '#FFFFFF',
    frameGradientTo: '#EEF4FA',
    cellBg: '#EBF1F6',
    cellAltBg: '#E2EBF3',
    cellStroke: '#CBD9E8',
    topGoalBg: '#F3D2DA',
    bottomGoalBg: '#CDE4F7',
    kingBoxBg: '#FEF08A',
    kingBoxBorder: '#38BDF8',
    wallColor: '#0EA5E9',
    accentGlow: '#38BDF8',
  },
  {
    id: 'board-steel-amber',
    name: 'Stealth Amber Carbon',
    subtitle: 'Matte slate charcoal & bronze glow',
    category: 'dark',
    isFree: false,
    requiredElo: 1650,
    isPremiumOnly: false,
    priceCoins: 480,
    animated: false,
    frameBg: '#121318',
    frameGradientTo: '#1B1D24',
    cellBg: '#262A36',
    cellAltBg: '#2D3240',
    cellStroke: '#383E50',
    topGoalBg: '#5C3F28',
    bottomGoalBg: '#1E3C5C',
    kingBoxBg: '#F59E0B',
    kingBoxBorder: '#38BDF8',
    wallColor: '#F59E0B',
    accentGlow: '#F59E0B',
  },
  {
    id: 'board-wood-crown',
    name: 'Nordic Crown Birch',
    subtitle: 'Pale Scandinavian wood & emerald felt',
    category: 'wood',
    isFree: false,
    requiredElo: 1700,
    isPremiumOnly: false,
    priceCoins: 520,
    animated: false,
    frameBg: '#DCC195',
    frameGradientTo: '#C7A674',
    cellBg: '#F8F4EC',
    cellAltBg: '#EFE8D8',
    cellStroke: '#D5C7AE',
    topGoalBg: '#CBE0EA',
    bottomGoalBg: '#E8CDC7',
    kingBoxBg: '#FDE68A',
    kingBoxBorder: '#3D664B',
    wallColor: '#3D664B',
  },
];

export const CARD_THEMES: CardThemeSpec[] = [
  {
    id: 'card-ivory',
    name: 'Classic Ivory',
    subtitle: 'Warm cream & tournament emerald',
    category: 'light',
    isFree: true,
    requiredElo: 0,
    isPremiumOnly: false,
    priceCoins: 0,
    animated: false,
    lightCardBg: '#FFFFFF',
    lightBorder: '#E4DFD3',
    lightBottomBorder: '#D5CFC0',
    lightBg: '#F6F4EC',
    lightPillBg: '#EAE6DA',
    lightTabBg: '#FCFBF7',
    darkCardBg: '#141D2F',
    darkBorder: '#263552',
    darkBottomBorder: '#0B111E',
    darkBg: '#080D18',
    darkPillBg: '#1A263D',
    darkTabBg: '#0D1424',
    primaryBtn: '#4F9E24',
    primaryBtnDark: '#3A7918',
    accentColor: '#4F9E24',
    badgeBg: '#E9F7E1',
    badgeText: '#387616',
  },
  {
    id: 'card-slate',
    name: 'Ocean Sapphire',
    subtitle: 'Cool sky glass & sapphire blue',
    category: 'light',
    isFree: true,
    requiredElo: 0,
    isPremiumOnly: false,
    priceCoins: 0,
    animated: false,
    lightCardBg: '#FFFFFF',
    lightBorder: '#CFE0F5',
    lightBottomBorder: '#A9C7EB',
    lightBg: '#EDF4FC',
    lightPillBg: '#DFEBFA',
    lightTabBg: '#F7FAFF',
    darkCardBg: '#11223A',
    darkBorder: '#21426E',
    darkBottomBorder: '#091424',
    darkBg: '#071224',
    darkPillBg: '#172E4E',
    darkTabBg: '#0B192E',
    primaryBtn: '#2563EB',
    primaryBtnDark: '#1D4ED8',
    accentColor: '#2563EB',
    badgeBg: '#DBEAFE',
    badgeText: '#1D4ED8',
  },
  {
    id: 'card-coffee',
    name: 'Espresso Mocha',
    subtitle: 'Roasted bean & creamy latte',
    category: 'coffee',
    isFree: false,
    requiredElo: 1300,
    isPremiumOnly: false,
    priceCoins: 300,
    animated: false,
    lightCardBg: '#FFFBF6',
    lightBorder: '#DEC4AA',
    lightBottomBorder: '#BD9674',
    lightBg: '#F3E7DA',
    lightPillBg: '#E8D5C2',
    lightTabBg: '#FAF2E9',
    darkCardBg: '#271914',
    darkBorder: '#4E3328',
    darkBottomBorder: '#160D0A',
    darkBg: '#160E0B',
    darkPillBg: '#322019',
    darkTabBg: '#1E130F',
    primaryBtn: '#C26D2D',
    primaryBtnDark: '#9A4E16',
    accentColor: '#C26D2D',
    badgeBg: '#F6E5D3',
    badgeText: '#7C3E12',
  },
  {
    id: 'card-wood',
    name: 'Cedar Woodcraft',
    subtitle: 'Golden honey timber & forest moss',
    category: 'wood',
    isFree: false,
    requiredElo: 1450,
    isPremiumOnly: false,
    priceCoins: 400,
    animated: false,
    lightCardBg: '#FFFDF7',
    lightBorder: '#E0C090',
    lightBottomBorder: '#BD8F4E',
    lightBg: '#F5EBD7',
    lightPillBg: '#EBDAC0',
    lightTabBg: '#FAF3E4',
    darkCardBg: '#281C11',
    darkBorder: '#573B22',
    darkBottomBorder: '#171009',
    darkBg: '#18110A',
    darkPillBg: '#332416',
    darkTabBg: '#1F160D',
    primaryBtn: '#B45309',
    primaryBtnDark: '#854D0E',
    accentColor: '#D97706',
    badgeBg: '#FEF3C7',
    badgeText: '#92400E',
  },
  {
    id: 'card-midnight',
    name: 'Midnight Carbon',
    subtitle: 'OLED stealth black & electric cyan',
    category: 'dark',
    isFree: false,
    requiredElo: 1550,
    isPremiumOnly: false,
    priceCoins: 450,
    animated: false,
    lightCardBg: '#FFFFFF',
    lightBorder: '#CBD5E1',
    lightBottomBorder: '#94A3B8',
    lightBg: '#E8EDF5',
    lightPillBg: '#DCE3EE',
    lightTabBg: '#F5F8FC',
    darkCardBg: '#0E1526',
    darkBorder: '#243554',
    darkBottomBorder: '#050811',
    darkBg: '#050810',
    darkPillBg: '#141E35',
    darkTabBg: '#080C17',
    primaryBtn: '#0284C7',
    primaryBtnDark: '#0369A1',
    accentColor: '#0EA5E9',
    badgeBg: '#E0F2FE',
    badgeText: '#0369A1',
  },
  {
    id: 'card-emerald',
    name: 'Tournament Felt',
    subtitle: 'Championship emerald velvet & gold',
    category: 'light',
    isFree: false,
    requiredElo: 1650,
    isPremiumOnly: false,
    priceCoins: 500,
    animated: false,
    lightCardBg: '#F8FFFB',
    lightBorder: '#9AE6C4',
    lightBottomBorder: '#34D399',
    lightBg: '#E8F7EE',
    lightPillBg: '#D3EFE0',
    lightTabBg: '#F2FCF6',
    darkCardBg: '#0A291F',
    darkBorder: '#155E47',
    darkBottomBorder: '#04140F',
    darkBg: '#051711',
    darkPillBg: '#0F382B',
    darkTabBg: '#071F17',
    primaryBtn: '#059669',
    primaryBtnDark: '#047857',
    accentColor: '#10B981',
    badgeBg: '#D1FAE5',
    badgeText: '#065F46',
  },
  {
    id: 'card-royal-gold',
    name: 'Royal Amethyst',
    subtitle: 'Velvet plum & champion gold',
    category: 'gradient',
    isFree: false,
    requiredElo: 1800,
    isPremiumOnly: false,
    priceCoins: 650,
    animated: true,
    lightCardBg: '#FFFFFF',
    lightBorder: '#D8B4FE',
    lightBottomBorder: '#A855F7',
    lightBg: '#F4EEFC',
    lightPillBg: '#E9DDF9',
    lightTabBg: '#FAF7FF',
    darkCardBg: '#1D1233',
    darkBorder: '#5B21B6',
    darkBottomBorder: '#0F081E',
    darkBg: '#110921',
    darkPillBg: '#291947',
    darkTabBg: '#160D2A',
    primaryBtn: '#7C3AED',
    primaryBtnDark: '#5B21B6',
    accentColor: '#9333EA',
    badgeBg: '#F3E8FF',
    badgeText: '#6B21A8',
  },
  {
    id: 'card-aurora',
    name: 'Aurora Cyber',
    subtitle: 'Animated neon indigo & rose glow',
    category: 'gradient',
    isFree: false,
    requiredElo: 2000,
    isPremiumOnly: true,
    priceCoins: 850,
    animated: true,
    lightCardBg: '#FFFFFF',
    lightBorder: '#A5B4FC',
    lightBottomBorder: '#6366F1',
    lightBg: '#EDF0FF',
    lightPillBg: '#E0E6FF',
    lightTabBg: '#F7F8FF',
    darkCardBg: '#111636',
    darkBorder: '#4338CA',
    darkBottomBorder: '#080A1C',
    darkBg: '#07091C',
    darkPillBg: '#19214D',
    darkTabBg: '#0B0E26',
    primaryBtn: '#4F46E5',
    primaryBtnDark: '#3730A3',
    accentColor: '#EC4899',
    badgeBg: '#FCE7F3',
    badgeText: '#BE185D',
  },
  {
    id: 'card-neon-ice',
    name: 'Arctic Neon',
    subtitle: 'Crisp glacier ice & glowing cyan',
    category: 'light',
    isFree: false,
    requiredElo: 1400,
    isPremiumOnly: false,
    priceCoins: 380,
    animated: true,
    lightCardBg: '#FFFFFF',
    lightBorder: '#BAE6FD',
    lightBottomBorder: '#38BDF8',
    lightBg: '#F1F7FC',
    lightPillBg: '#E0EFFB',
    lightTabBg: '#FFFFFF',
    darkCardBg: '#121A2A',
    darkBorder: '#1E3A5F',
    darkBottomBorder: '#090F1A',
    darkBg: '#090E17',
    darkPillBg: '#192438',
    darkTabBg: '#0C121E',
    primaryBtn: '#0EA5E9',
    primaryBtnDark: '#0284C7',
    accentColor: '#38BDF8',
    badgeBg: '#E0F2FE',
    badgeText: '#0369A1',
  },
  {
    id: 'card-wood-crown',
    name: 'Crown Birch',
    subtitle: 'Sand birch & forest emerald',
    category: 'wood',
    isFree: false,
    requiredElo: 1700,
    isPremiumOnly: false,
    priceCoins: 520,
    animated: false,
    lightCardBg: '#FCF9F2',
    lightBorder: '#DECAA6',
    lightBottomBorder: '#BFA374',
    lightBg: '#EFE2C8',
    lightPillBg: '#E5D3B0',
    lightTabBg: '#FAF5EB',
    darkCardBg: '#1E2A22',
    darkBorder: '#3D664B',
    darkBottomBorder: '#101813',
    darkBg: '#141B16',
    darkPillBg: '#27382D',
    darkTabBg: '#18211B',
    primaryBtn: '#3D664B',
    primaryBtnDark: '#294934',
    accentColor: '#4D7C5D',
    badgeBg: '#DCFCE7',
    badgeText: '#166534',
  },
];

/**
 * 20 Live AI Matchmaking Agents that appear in Online Count when live traffic is light
 * and automatically step into Online Quick Match if a player waits >3 seconds without a human match.
 */
export const LIVE_AI_AGENTS: AiAgentProfile[] = [
  { id: 'ai-agent-01', username: 'AaravStrike', rating: 1120, countryCode: 'IN', difficulty: 'casual', equippedOrb: 'orb-flag-in' },
  { id: 'ai-agent-02', username: 'KaitoGrid', rating: 1245, countryCode: 'JP', difficulty: 'tactical', equippedOrb: 'orb-flag-jp' },
  { id: 'ai-agent-03', username: 'ZanePulse', rating: 1360, countryCode: 'US', difficulty: 'tactical', equippedOrb: 'orb-flag-us' },
  { id: 'ai-agent-04', username: 'MayaWall', rating: 1040, countryCode: 'GB', difficulty: 'casual', equippedOrb: 'orb-classic-red' },
  { id: 'ai-agent-05', username: 'RohanApex', rating: 1490, countryCode: 'IN', difficulty: 'tactical', equippedOrb: 'orb-flag-in' },
  { id: 'ai-agent-06', username: 'ElenaMaze', rating: 1620, countryCode: 'DE', difficulty: 'tactical', equippedOrb: 'orb-flag-de' },
  { id: 'ai-agent-07', username: 'TariqPro', rating: 1740, countryCode: 'TR', difficulty: 'master', equippedOrb: 'orb-flag-tr' },
  { id: 'ai-agent-08', username: 'SoraDash', rating: 1185, countryCode: 'KR', difficulty: 'casual', equippedOrb: 'orb-flag-kr' },
  { id: 'ai-agent-09', username: 'NoraVault', rating: 1410, countryCode: 'CA', difficulty: 'tactical', equippedOrb: 'orb-classic-blue' },
  { id: 'ai-agent-10', username: 'VikramEdge', rating: 1860, countryCode: 'IN', difficulty: 'master', equippedOrb: 'orb-flag-in' },
  { id: 'ai-agent-11', username: 'LucasOrb', rating: 1290, countryCode: 'BR', difficulty: 'tactical', equippedOrb: 'orb-flag-br' },
  { id: 'ai-agent-12', username: 'ChloeTactic', rating: 1540, countryCode: 'FR', difficulty: 'tactical', equippedOrb: 'orb-flag-fr' },
  { id: 'ai-agent-13', username: 'OmarGate', rating: 1680, countryCode: 'EG', difficulty: 'master', equippedOrb: 'orb-flag-eg' },
  { id: 'ai-agent-14', username: 'HanaLeap', rating: 1095, countryCode: 'SG', difficulty: 'casual', equippedOrb: 'orb-classic-red' },
  { id: 'ai-agent-15', username: 'DevKnight', rating: 1325, countryCode: 'IN', difficulty: 'tactical', equippedOrb: 'orb-flag-in' },
  { id: 'ai-agent-16', username: 'MinaBlock', rating: 1950, countryCode: 'KR', difficulty: 'master', equippedOrb: 'orb-flag-kr' },
  { id: 'ai-agent-17', username: 'KaiCenter', rating: 1465, countryCode: 'MY', difficulty: 'tactical', equippedOrb: 'orb-classic-blue' },
  { id: 'ai-agent-18', username: 'RehanBlitz', rating: 1795, countryCode: 'AE', difficulty: 'master', equippedOrb: 'orb-flag-sa' },
  { id: 'ai-agent-19', username: 'AriaRow', rating: 980, countryCode: 'AU', difficulty: 'casual', equippedOrb: 'orb-classic-blue' },
  { id: 'ai-agent-20', username: 'YukiCross', rating: 2080, countryCode: 'JP', difficulty: 'master', equippedOrb: 'orb-flag-jp' },
];

export function isThemeUnlocked(
  theme: { isFree: boolean; requiredElo: number; isPremiumOnly: boolean; id: string },
  userRating: number,
  isPremium: boolean,
  ownedIds: readonly string[] = []
): boolean {
  if (theme.isFree || isPremium || ownedIds.includes(theme.id)) return true;
  if (!theme.isPremiumOnly && theme.requiredElo > 0 && userRating >= theme.requiredElo) {
    return true;
  }
  return false;
}

/**
 * 32 DuoOrb-inspired AI Bot Personalities across Beginner (9), Intermediate (13), and Master (10).
 * Admin Panel can add, edit, lock/unlock, change ELO, or toggle any bot live!
 */
export const DEFAULT_BOTS: BotProfile[] = [
  // Beginner (9)
  { id: 'bot-martin', name: 'Martin', title: 'The Friendly Dad', quote: "I just love playing the game! Let's have a great match.", elo: 800, tier: 'beginner', difficulty: 'casual', avatarEmoji: '👨🏻‍🦰', avatarColor: '#f97316', isPremium: false, isLockedByDefault: false, sortOrder: 1, enabled: true },
  { id: 'bot-toby', name: 'Toby', title: 'Rookie Runner', quote: 'Walls are tricky, I mostly race straight ahead!', elo: 850, tier: 'beginner', difficulty: 'casual', avatarEmoji: '🧑🏼', avatarColor: '#22c55e', isPremium: false, isLockedByDefault: false, sortOrder: 2, enabled: true },
  { id: 'bot-dev', name: 'Dev', title: 'Grid Student', quote: 'Learning when to save my last 3 walls.', elo: 900, tier: 'beginner', difficulty: 'casual', avatarEmoji: '🧑🏽‍🎓', avatarColor: '#3b82f6', isPremium: true, isLockedByDefault: false, sortOrder: 3, enabled: true },
  { id: 'bot-barnaby', name: 'Barnaby', title: 'The Baker', quote: 'Slow and steady wins the maze, friend.', elo: 950, tier: 'beginner', difficulty: 'casual', avatarEmoji: '👴🏻', avatarColor: '#d97706', isPremium: false, isLockedByDefault: true, sortOrder: 4, enabled: true },
  { id: 'bot-fennec', name: 'Fennec', title: 'Desert Fox', quote: 'Quick paws! Watch out for surprise jumps.', elo: 1000, tier: 'beginner', difficulty: 'casual', avatarEmoji: '🦊', avatarColor: '#f59e0b', isPremium: false, isLockedByDefault: true, sortOrder: 5, enabled: true },
  { id: 'bot-maya', name: 'Maya', title: 'Maze Explorer', quote: 'Every detour is a puzzle waiting to be solved.', elo: 1040, tier: 'beginner', difficulty: 'casual', avatarEmoji: '👩🏽', avatarColor: '#ec4899', isPremium: true, isLockedByDefault: false, sortOrder: 6, enabled: true },
  { id: 'bot-leo', name: 'Leo', title: 'Arcade Kid', quote: 'Speedrun time! Ready for a fast race?', elo: 1080, tier: 'beginner', difficulty: 'casual', avatarEmoji: '🧢', avatarColor: '#06b6d4', isPremium: true, isLockedByDefault: false, sortOrder: 7, enabled: true },
  { id: 'bot-elias', name: 'Elias', title: 'Club Mentor', quote: 'Remember: never burn walls without gaining tempo.', elo: 1120, tier: 'beginner', difficulty: 'casual', avatarEmoji: '🧔🏻‍♂️', avatarColor: '#8b5cf6', isPremium: true, isLockedByDefault: false, sortOrder: 8, enabled: true },
  { id: 'bot-kenji', name: 'Kenji', title: 'Calm Novice', quote: 'Clean lines, calm mind. Let us begin.', elo: 1160, tier: 'beginner', difficulty: 'casual', avatarEmoji: '🧑🏻', avatarColor: '#14b8a6', isPremium: true, isLockedByDefault: false, sortOrder: 9, enabled: true },

  // Intermediate (13)
  { id: 'bot-bjorn', name: 'Bjorn', title: 'Northern Shield', quote: 'My walls stand like mountain granite.', elo: 1220, tier: 'intermediate', difficulty: 'tactical', avatarEmoji: '🧔🏼', avatarColor: '#b91c1c', isPremium: false, isLockedByDefault: false, sortOrder: 10, enabled: true },
  { id: 'bot-marco', name: 'Marco', title: 'Tempo Hunter', quote: 'One misstep and I will turn your path into a spiral.', elo: 1280, tier: 'intermediate', difficulty: 'tactical', avatarEmoji: '😎', avatarColor: '#2563eb', isPremium: false, isLockedByDefault: true, sortOrder: 11, enabled: true },
  { id: 'bot-vex', name: 'Vex', title: 'Trickster', quote: 'Think you are 2 steps away? Think again!', elo: 1330, tier: 'intermediate', difficulty: 'tactical', avatarEmoji: '😈', avatarColor: '#7c3aed', isPremium: false, isLockedByDefault: true, sortOrder: 12, enabled: true },
  { id: 'bot-jamal', name: 'Jamal', title: 'Wall Architect', quote: 'Parity and corridor control decide every match.', elo: 1380, tier: 'intermediate', difficulty: 'tactical', avatarEmoji: '🧑🏾', avatarColor: '#0ea5e9', isPremium: true, isLockedByDefault: false, sortOrder: 13, enabled: true },
  { id: 'bot-rafi', name: 'Rafi', title: 'Blitz Specialist', quote: 'Play fast, punish slow walls.', elo: 1420, tier: 'intermediate', difficulty: 'tactical', avatarEmoji: '⚡', avatarColor: '#eab308', isPremium: false, isLockedByDefault: true, sortOrder: 14, enabled: true },
  { id: 'bot-darius', name: 'Darius', title: 'Beat Tactician', quote: 'Feel the rhythm of the 9×9 grid.', elo: 1460, tier: 'intermediate', difficulty: 'tactical', avatarEmoji: '🎧', avatarColor: '#6366f1', isPremium: false, isLockedByDefault: true, sortOrder: 15, enabled: true },
  { id: 'bot-archimedes', name: 'Archimedes', title: 'The Wise Owl', quote: 'Shortest path calculated. Your detour awaits.', elo: 1510, tier: 'intermediate', difficulty: 'tactical', avatarEmoji: '🦉', avatarColor: '#0f766e', isPremium: false, isLockedByDefault: true, sortOrder: 16, enabled: true },
  { id: 'bot-clara', name: 'Clara', title: 'Labyrinth Weaver', quote: 'I love forcing diagonal jumps in tight corridors.', elo: 1550, tier: 'intermediate', difficulty: 'tactical', avatarEmoji: '👩🏻‍🦰', avatarColor: '#ea580c', isPremium: true, isLockedByDefault: false, sortOrder: 17, enabled: true },
  { id: 'bot-bruno', name: 'Bruno', title: 'Iron Gate', quote: 'Try getting past row 5 without spending 4 walls.', elo: 1590, tier: 'intermediate', difficulty: 'tactical', avatarEmoji: '🛡️', avatarColor: '#475569', isPremium: true, isLockedByDefault: false, sortOrder: 18, enabled: true },
  { id: 'bot-amira', name: 'Amira', title: 'Star Strategist', quote: 'Patience in the opening wins the endgame sprint.', elo: 1630, tier: 'intermediate', difficulty: 'tactical', avatarEmoji: '👩🏽‍💼', avatarColor: '#10b981', isPremium: true, isLockedByDefault: false, sortOrder: 19, enabled: true },
  { id: 'bot-mateo', name: 'Mateo', title: 'Flank Master', quote: 'Look left, break through on the right.', elo: 1670, tier: 'intermediate', difficulty: 'tactical', avatarEmoji: '🧭', avatarColor: '#0284c7', isPremium: true, isLockedByDefault: false, sortOrder: 20, enabled: true },
  { id: 'bot-hana', name: 'Hana', title: 'Precision Blade', quote: 'No wasted walls. Every barrier earns 2+ tempo.', elo: 1710, tier: 'intermediate', difficulty: 'tactical', avatarEmoji: '🌸', avatarColor: '#db2777', isPremium: true, isLockedByDefault: false, sortOrder: 21, enabled: true },
  { id: 'bot-zuri', name: 'Zuri', title: 'Endgame Ace', quote: 'Let us see how you handle zero walls left.', elo: 1750, tier: 'intermediate', difficulty: 'tactical', avatarEmoji: '👑', avatarColor: '#ca8a04', isPremium: true, isLockedByDefault: false, sortOrder: 22, enabled: true },

  // Master (10)
  { id: 'bot-viktor', name: 'Viktor', title: 'Grand Tactician', quote: 'Your path looks open—until move 14.', elo: 1850, tier: 'master', difficulty: 'master', avatarEmoji: '♟️', avatarColor: '#334155', isPremium: false, isLockedByDefault: true, sortOrder: 23, enabled: true },
  { id: 'bot-marcus', name: 'Marcus', title: 'Cold Calculator', quote: 'Two-ply parity verified. Make your move.', elo: 1940, tier: 'master', difficulty: 'master', avatarEmoji: '🧊', avatarColor: '#0284c7', isPremium: false, isLockedByDefault: true, sortOrder: 24, enabled: true },
  { id: 'bot-prof', name: 'Prof. Klein', title: 'Graph Theorist', quote: 'Min-cut max-flow on a 9×9 lattice.', elo: 2020, tier: 'master', difficulty: 'master', avatarEmoji: '🧐', avatarColor: '#4f46e5', isPremium: false, isLockedByDefault: true, sortOrder: 25, enabled: true },
  { id: 'bot-ren', name: 'Ren', title: 'Shadow Runner', quote: 'Fastest line through any maze.', elo: 2100, tier: 'master', difficulty: 'master', avatarEmoji: '🥷', avatarColor: '#0f172a', isPremium: false, isLockedByDefault: true, sortOrder: 26, enabled: true },
  { id: 'bot-nadia', name: 'Nadia', title: 'Championship Finalist', quote: 'Keep your wall reserve balanced or fall behind.', elo: 2200, tier: 'master', difficulty: 'master', avatarEmoji: '🏆', avatarColor: '#be185d', isPremium: true, isLockedByDefault: false, sortOrder: 27, enabled: true },
  { id: 'bot-soren', name: 'Soren', title: 'Fortress King', quote: 'I build puzzles opponents cannot unwind.', elo: 2320, tier: 'master', difficulty: 'master', avatarEmoji: '🏰', avatarColor: '#1e3a8a', isPremium: true, isLockedByDefault: false, sortOrder: 28, enabled: true },
  { id: 'bot-achref', name: 'Achref', title: 'Elite Duelist', quote: 'Every wall counts. Zero inaccuracies forgiven.', elo: 2450, tier: 'master', difficulty: 'master', avatarEmoji: '⚔️', avatarColor: '#991b1b', isPremium: true, isLockedByDefault: false, sortOrder: 29, enabled: true },
  { id: 'bot-milo', name: 'Milo', title: 'Quantum Solver', quote: 'Computing the optimal crossing junction.', elo: 2600, tier: 'master', difficulty: 'master', avatarEmoji: '🤖', avatarColor: '#0891b2', isPremium: true, isLockedByDefault: false, sortOrder: 30, enabled: true },
  { id: 'bot-nova', name: 'Nova-X', title: 'Apex Engine', quote: 'Shortest path differential locked at +4.', elo: 2750, tier: 'master', difficulty: 'master', avatarEmoji: '🌟', avatarColor: '#7c3aed', isPremium: true, isLockedByDefault: false, sortOrder: 31, enabled: true },
  { id: 'bot-nexus9', name: 'Nexus9', title: 'Supreme Grandmaster', quote: 'Welcome to the pinnacle of the 9×9 arena.', elo: 2900, tier: 'master', difficulty: 'master', avatarEmoji: '💎', avatarColor: '#06b6d4', isPremium: true, isLockedByDefault: false, sortOrder: 32, enabled: true },
];

const FLAG_ORBS: Array<{ code: string; name: string; emoji: string; color: string }> = [
  { code: 'IN', name: 'In', emoji: '🇮🇳', color: '#f97316' },
  { code: 'US', name: 'Us', emoji: '🇺🇸', color: '#2563eb' },
  { code: 'TR', name: 'Tr', emoji: '🇹🇷', color: '#dc2626' },
  { code: 'TN', name: 'Tn', emoji: '🇹🇳', color: '#b91c1c' },
  { code: 'IR', name: 'Ir', emoji: '🇮🇷', color: '#16a34a' },
  { code: 'SA', name: 'Sa', emoji: '🇸🇦', color: '#15803d' },
  { code: 'DE', name: 'De', emoji: '🇩🇪', color: '#eab308' },
  { code: 'UZ', name: 'Uz', emoji: '🇺🇿', color: '#0284c7' },
  { code: 'KR', name: 'Kr', emoji: '🇰🇷', color: '#3b82f6' },
  { code: 'BR', name: 'Br', emoji: '🇧🇷', color: '#22c55e' },
  { code: 'ID', name: 'Id', emoji: '🇮🇩', color: '#ef4444' },
  { code: 'MA', name: 'Ma', emoji: '🇲🇦', color: '#991b1b' },
  { code: 'EG', name: 'Eg', emoji: '🇪🇬', color: '#b91c1c' },
  { code: 'DZ', name: 'Dz', emoji: '🇩🇿', color: '#16a34a' },
  { code: 'FR', name: 'Fr', emoji: '🇫🇷', color: '#1d4ed8' },
  { code: 'ES', name: 'Es', emoji: '🇪🇸', color: '#dc2626' },
  { code: 'JP', name: 'Jp', emoji: '🇯🇵', color: '#f43f5e' },
  { code: 'PK', name: 'Pk', emoji: '🇵🇰', color: '#15803d' },
];

export const DEFAULT_SHOP_ITEMS: ShopItem[] = [
  // Standard & Premium Orbs
  { id: 'orb-classic-blue', sku: 'orb_classic_blue', name: 'Classic', category: 'orbs', subGroup: 'STANDARD DUO', priceCoins: 0, isPremiumOnly: false, previewColor: '#2563eb', previewSecondary: '#93c5fd', enabled: true, sortOrder: 1 },
  { id: 'orb-classic-red', sku: 'orb_classic_red', name: 'Classic Red', category: 'orbs', subGroup: 'STANDARD DUO', priceCoins: 0, isPremiumOnly: false, previewColor: '#ef4444', previewSecondary: '#fca5a5', enabled: true, sortOrder: 2 },
  { id: 'orb-gold-royal', sku: 'orb_gold_royal', name: 'Solar Gold', category: 'orbs', subGroup: 'MEMBERS EXCLUSIVE', priceCoins: 800, isPremiumOnly: true, previewColor: '#eab308', previewSecondary: '#fef08a', enabled: true, sortOrder: 3 },
  { id: 'orb-emerald-pulse', sku: 'orb_emerald_pulse', name: 'Emerald Pulse', category: 'orbs', subGroup: 'ELEMENTAL', priceCoins: 450, isPremiumOnly: false, previewColor: '#10b981', previewSecondary: '#a7f3d0', enabled: true, sortOrder: 4 },
  { id: 'orb-amethyst', sku: 'orb_amethyst', name: 'Amethyst Core', category: 'orbs', subGroup: 'ELEMENTAL', priceCoins: 500, isPremiumOnly: false, previewColor: '#8b5cf6', previewSecondary: '#ddd6fe', enabled: true, sortOrder: 5 },
  ...FLAG_ORBS.map((f, idx) => ({
    id: `orb-flag-${f.code.toLowerCase()}`,
    sku: `orb_flag_${f.code.toLowerCase()}`,
    name: f.name,
    category: 'orbs' as const,
    subGroup: 'COUNTRY FLAGS',
    priceCoins: 300,
    isPremiumOnly: false,
    previewColor: f.color,
    previewEmoji: f.emoji,
    countryCode: f.code,
    enabled: true,
    sortOrder: 10 + idx,
  })),

  // Walls
  { id: 'wall-classic', sku: 'wall_classic', name: 'Classic Slate', category: 'walls', subGroup: 'STANDARD', priceCoins: 0, isPremiumOnly: false, previewColor: '#78716c', enabled: true, sortOrder: 40 },
  { id: 'wall-walnut', sku: 'wall_walnut', name: 'Warm Walnut', category: 'walls', subGroup: 'WOODCRAFT', priceCoins: 350, isPremiumOnly: false, previewColor: '#92400e', enabled: true, sortOrder: 41 },
  { id: 'wall-molten', sku: 'wall_molten', name: 'Molten Gold', category: 'walls', subGroup: 'MEMBERS EXCLUSIVE', priceCoins: 750, isPremiumOnly: true, previewColor: '#f59e0b', previewSecondary: '#1c1917', enabled: true, sortOrder: 42 },
  { id: 'wall-neon-cyan', sku: 'wall_neon_cyan', name: 'Laser Barrier', category: 'walls', subGroup: 'CYBER', priceCoins: 500, isPremiumOnly: false, previewColor: '#06b6d4', enabled: true, sortOrder: 43 },

  // Boards (synced with BOARD_THEMES)
  { id: 'board-ivory', sku: 'board_ivory', name: 'Classic Ivory', category: 'boards', subGroup: 'STANDARD (FREE)', priceCoins: 0, isPremiumOnly: false, previewColor: '#f6f5f0', previewSecondary: '#e7e4dc', enabled: true, sortOrder: 50 },
  { id: 'board-wood-oak', sku: 'board_wood_oak', name: 'Warm Oak Wood', category: 'boards', subGroup: 'WOOD (FREE)', priceCoins: 0, isPremiumOnly: false, previewColor: '#9C6635', previewSecondary: '#E7C59A', enabled: true, sortOrder: 51 },
  { id: 'board-coffee', sku: 'board_coffee', name: 'Espresso Coffee', category: 'boards', subGroup: 'COFFEE · 1300 ELO', priceCoins: 350, isPremiumOnly: false, previewColor: '#3E2723', previewSecondary: '#6D4C41', enabled: true, sortOrder: 52 },
  { id: 'board-obsidian', sku: 'board_obsidian', name: 'Midnight Dark', category: 'boards', subGroup: 'DARK · 1450 ELO', priceCoins: 450, isPremiumOnly: false, previewColor: '#0f172a', previewSecondary: '#1e293b', enabled: true, sortOrder: 53 },
  { id: 'board-walnut', sku: 'board_walnut', name: 'Royal Walnut', category: 'boards', subGroup: 'WOOD · 1600 ELO', priceCoins: 500, isPremiumOnly: false, previewColor: '#4A2C18', previewSecondary: '#8A5634', enabled: true, sortOrder: 54 },
  { id: 'board-aurora', sku: 'board_aurora', name: 'Aurora Gradient', category: 'boards', subGroup: 'ANIMATED · 1750 ELO', priceCoins: 650, isPremiumOnly: false, previewColor: '#0F172A', previewSecondary: '#22D3EE', enabled: true, sortOrder: 55 },
  { id: 'board-sunset', sku: 'board_sunset', name: 'Sunset Ember', category: 'boards', subGroup: 'ANIMATED · 1900 ELO', priceCoins: 750, isPremiumOnly: false, previewColor: '#7C2D12', previewSecondary: '#FB7185', enabled: true, sortOrder: 56 },
  { id: 'board-cyber-neon', sku: 'board_cyber_neon', name: 'Cyber Pulse', category: 'boards', subGroup: 'ANIMATED · MEMBERS', priceCoins: 900, isPremiumOnly: true, previewColor: '#050814', previewSecondary: '#A855F7', enabled: true, sortOrder: 57 },

  // Card Themes (2 Free + ELO/Premium unlockable)
  ...CARD_THEMES.map((ct, idx) => ({
    id: ct.id,
    sku: ct.id.replace(/-/g, '_'),
    name: ct.name,
    category: 'cards' as const,
    subGroup: ct.isFree ? 'FREE STARTER' : ct.isPremiumOnly ? 'MEMBERS EXCLUSIVE' : `UNLOCK AT ${ct.requiredElo} ELO`,
    priceCoins: ct.priceCoins,
    isPremiumOnly: ct.isPremiumOnly,
    previewColor: ct.lightCardBg,
    previewSecondary: ct.accentColor,
    enabled: true,
    sortOrder: 58 + idx,
  })),

  // Avatars & Frames & Flame Saves
  { id: 'avatar-default', sku: 'avatar_default', name: 'Initial Tile', category: 'avatars', subGroup: 'STANDARD', priceCoins: 0, isPremiumOnly: false, previewColor: '#1e293b', previewEmoji: '⚡', enabled: true, sortOrder: 60 },
  { id: 'avatar-wolf', sku: 'avatar_wolf', name: 'Silver Wolf', category: 'avatars', subGroup: 'EMBLEMS', priceCoins: 400, isPremiumOnly: false, previewColor: '#334155', previewEmoji: '🐺', enabled: true, sortOrder: 61 },
  { id: 'avatar-crown', sku: 'avatar_crown', name: 'Grand Crown', category: 'avatars', subGroup: 'EMBLEMS', priceCoins: 600, isPremiumOnly: false, previewColor: '#b45309', previewEmoji: '👑', enabled: true, sortOrder: 62 },
  { id: 'frame-none', sku: 'frame_none', name: 'Clean Edge', category: 'frames', subGroup: 'STANDARD', priceCoins: 0, isPremiumOnly: false, previewColor: '#cbd5e1', enabled: true, sortOrder: 70 },
  { id: 'frame-s1-gold', sku: 'frame_s1_gold', name: 'Season 1 Gold', category: 'frames', subGroup: 'SEASONAL', priceCoins: 550, isPremiumOnly: false, previewColor: '#eab308', enabled: true, sortOrder: 71 },
  { id: 'frame-diamond', sku: 'frame_diamond', name: 'Diamond Crest', category: 'frames', subGroup: 'MEMBERS EXCLUSIVE', priceCoins: 900, isPremiumOnly: true, previewColor: '#38bdf8', enabled: true, sortOrder: 72 },
  { id: 'save-pack-1', sku: 'flame_save_1', name: '1× Flame Save', category: 'saves', subGroup: 'STREAK PROTECTION', priceCoins: 150, isPremiumOnly: false, previewColor: '#f97316', previewEmoji: '🔥', enabled: true, sortOrder: 80 },
  { id: 'save-pack-5', sku: 'flame_save_5', name: '5× Flame Saves', category: 'saves', subGroup: 'STREAK PROTECTION', priceCoins: 600, isPremiumOnly: false, previewColor: '#ea580c', previewEmoji: '🔥', enabled: true, sortOrder: 81 },
];

export function getDailyDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getNextDailyResetAt(dateKey: string = getDailyDateKey()): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) {
    const tomorrow = new Date();
    tomorrow.setHours(24, 0, 0, 0);
    return tomorrow.toISOString();
  }
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  return new Date(y, m - 1, d + 1, 0, 0, 0, 0).toISOString();
}

function parseDateDayIndex(dateKey: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return Math.floor(Date.now() / 86_400_000);
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

/**
 * Full 17-puzzle handcrafted tactical bank covering straight vaults, diagonal jumps,
 * back-rank wall cutoffs, "+" wall junctions, Center King Box claims & Race sprints.
 */
export function createDefaultDailyPuzzlePool(): DailyPuzzle[] {
  const makeClassic = (
    p0: [number, number],
    p1: [number, number],
    walls: Array<[number, number, 'H' | 'V', 0 | 1]>
  ) => {
    const s = createInitialGameState(10, 'classic_1v1', 2);
    s.players[0].position = { row: p0[0], col: p0[1] };
    s.players[1].position = { row: p1[0], col: p1[1] };
    s.walls = walls.map(([row, col, orientation, placedBy]) => ({
      row,
      col,
      orientation,
      placedBy,
    }));
    return s;
  };

  const makeCenter4P = (
    positions: Array<[number, number]>,
    walls: Array<[number, number, 'H' | 'V', 0 | 1 | 2 | 3]>
  ) => {
    const s = createInitialGameState(10, 'center_rush', 4);
    positions.forEach(([row, col], idx) => {
      if (s.players[idx]) s.players[idx].position = { row, col };
    });
    s.walls = walls.map(([row, col, orientation, placedBy]) => ({
      row,
      col,
      orientation,
      placedBy,
    }));
    return s;
  };

  const makeRace3P = (
    positions: Array<[number, number]>,
    walls: Array<[number, number, 'H' | 'V', 0 | 1 | 2]>
  ) => {
    const s = createInitialGameState(10, 'race_mode', 3);
    positions.forEach(([row, col], idx) => {
      if (s.players[idx]) s.players[idx].position = { row, col };
    });
    s.walls = walls.map(([row, col, orientation, placedBy]) => ({
      row,
      col,
      orientation,
      placedBy,
    }));
    return s;
  };

  return [
    // ── BUCKET 1: EASY STRAIGHT VAULTS (4) ──────────────────────────────────
    {
      id: 'puzzle-pool-01',
      title: 'Corridor Vault',
      description: 'Red blocks the center alley. Vault straight over Red onto the goal line in 1 move!',
      difficulty: 'easy',
      rewardCoins: 50,
      activeDate: 'rotation',
      enabled: true,
      initialState: makeClassic([2, 4], [1, 4], [
        [1, 3, 'V', 1],
        [1, 4, 'V', 1],
      ]),
      hint: 'Tap e9 directly behind the Red orb to leap across the top baseline.',
      solutionNotations: ['e9'],
    },
    {
      id: 'puzzle-pool-02',
      title: 'West Wing Vault',
      description: 'Side walls trap the c-file. Leap straight over Red to claim victory on rank 9!',
      difficulty: 'easy',
      rewardCoins: 50,
      activeDate: 'rotation',
      enabled: true,
      initialState: makeClassic([2, 2], [1, 2], [
        [1, 1, 'V', 1],
        [1, 2, 'V', 1],
      ]),
      hint: 'Tap c9 directly behind Red at c8 to jump onto the winning row.',
      solutionNotations: ['c9'],
    },
    {
      id: 'puzzle-pool-03',
      title: 'Left Rail Leap',
      description: 'Sprint up the b-file! Jump straight over Red to touch the goal line first.',
      difficulty: 'easy',
      rewardCoins: 50,
      activeDate: 'rotation',
      enabled: true,
      initialState: makeClassic([2, 1], [1, 1], [
        [1, 0, 'V', 1],
        [1, 1, 'V', 1],
      ]),
      hint: 'Tap b9 to vault right over Red onto the goal baseline.',
      solutionNotations: ['b9'],
    },
    {
      id: 'puzzle-pool-04',
      title: 'East Flank Strike',
      description: 'A narrow corridor runs along the h-file. Leap past Red onto h9!',
      difficulty: 'easy',
      rewardCoins: 50,
      activeDate: 'rotation',
      enabled: true,
      initialState: makeClassic([2, 7], [1, 7], [
        [1, 6, 'V', 1],
        [1, 7, 'V', 1],
      ]),
      hint: 'Tap h9 straight over Red in column h.',
      solutionNotations: ['h9'],
    },

    // ── BUCKET 2: MEDIUM DIAGONAL & PRECISION JUMPS (5) ─────────────────────
    {
      id: 'puzzle-pool-05',
      title: 'Baseline Side-Step',
      description: 'Red guards e9 on the goal edge. Use a diagonal jump to land on rank 9!',
      difficulty: 'medium',
      rewardCoins: 75,
      activeDate: 'rotation',
      enabled: true,
      initialState: makeClassic([1, 4], [0, 4], [[1, 2, 'H', 1]]),
      hint: 'Jump diagonally past Red onto either d9 or f9.',
      solutionNotations: ['d9', 'f9'],
    },
    {
      id: 'puzzle-pool-06',
      title: 'Corner Diagonal Strike',
      description: 'Red guards g9 and a vertical wall seals f9. Find the only winning diagonal jump!',
      difficulty: 'medium',
      rewardCoins: 75,
      activeDate: 'rotation',
      enabled: true,
      initialState: makeClassic([1, 6], [0, 6], [[0, 5, 'V', 1]]),
      hint: 'Left side f9 is walled off — diagonal jump to h9!',
      solutionNotations: ['h9'],
    },
    {
      id: 'puzzle-pool-07',
      title: 'Split Alley Jump',
      description: 'Red sits at c9 with a wall blocking b9. Side-step onto the open goal square!',
      difficulty: 'medium',
      rewardCoins: 75,
      activeDate: 'rotation',
      enabled: true,
      initialState: makeClassic([1, 2], [0, 2], [[0, 1, 'V', 1]]),
      hint: 'Only d9 is open beside Red — tap d9 to win cleanly!',
      solutionNotations: ['d9'],
    },
    {
      id: 'puzzle-pool-08',
      title: 'Mirrored Ambush',
      description: 'Red blocks f9 and a vertical wall cuts g9. Slip diagonally left to claim e9!',
      difficulty: 'medium',
      rewardCoins: 75,
      activeDate: 'rotation',
      enabled: true,
      initialState: makeClassic([1, 5], [0, 5], [[0, 5, 'V', 1]]),
      hint: 'The wall sits between f9 and g9, leaving e9 open for a diagonal win.',
      solutionNotations: ['e9'],
    },
    {
      id: 'puzzle-pool-09',
      title: 'Edge Deflection',
      description: 'Red stands at b9 right next to the left wall on a9. Pivot diagonally right!',
      difficulty: 'medium',
      rewardCoins: 75,
      activeDate: 'rotation',
      enabled: true,
      initialState: makeClassic([1, 1], [0, 1], [[0, 0, 'V', 1]]),
      hint: 'Tap c9 next to Red to finish via diagonal vault.',
      solutionNotations: ['c9'],
    },

    // ── BUCKET 3: HARD WALL TACTICS & "+" JUNCTIONS (5) ─────────────────────
    {
      id: 'puzzle-pool-10',
      title: 'Emergency Gate',
      description: 'Red is 1 step away from winning on e1! Place a horizontal wall below Red to force a huge detour.',
      difficulty: 'hard',
      rewardCoins: 100,
      activeDate: 'rotation',
      enabled: true,
      initialState: makeClassic([5, 4], [7, 4], [
        [6, 2, 'V', 1],
        [6, 5, 'V', 1],
        [7, 1, 'H', 1],
        [7, 5, 'H', 1],
      ]),
      hint: 'Place a horizontal wall at d1h directly blocking Red from rank 1.',
      solutionNotations: ['d1h'],
    },
    {
      id: 'puzzle-pool-11',
      title: 'Plus Junction Lock',
      description: 'Two walls meet end-to-end above Red at d2! Cross RIGHT through the seam to seal Red in!',
      difficulty: 'hard',
      rewardCoins: 110,
      activeDate: 'rotation',
      enabled: true,
      initialState: makeClassic([4, 4], [7, 3], [
        [6, 2, 'H', 1],
        [6, 4, 'H', 1],
        [7, 2, 'H', 1],
        [7, 0, 'H', 1],
      ]),
      hint: 'Select Vertical wall (║) and place it at d2v to form a "+" junction crossing!',
      solutionNotations: ['d2v'],
    },
    {
      id: 'puzzle-pool-12',
      title: 'Back-Rank Seal',
      description: 'Red at g2 threatens to finish on the next turn. Drop a horizontal wall to lock the bottom corridor!',
      difficulty: 'hard',
      rewardCoins: 100,
      activeDate: 'rotation',
      enabled: true,
      initialState: makeClassic([4, 2], [7, 6], [
        [6, 4, 'V', 1],
        [6, 7, 'V', 1],
        [7, 3, 'H', 1],
        [7, 7, 'H', 1],
      ]),
      hint: 'Drop a Horizontal wall at f1h right beneath g2.',
      solutionNotations: ['f1h'],
    },
    {
      id: 'puzzle-pool-13',
      title: 'Twin Gate Lock',
      description: 'Red sprints down the c-file to c2. Slam the gate along rank 1 before it is too late!',
      difficulty: 'hard',
      rewardCoins: 100,
      activeDate: 'rotation',
      enabled: true,
      initialState: makeClassic([5, 6], [7, 2], [
        [6, 0, 'V', 1],
        [6, 3, 'V', 1],
        [7, 3, 'H', 1],
      ]),
      hint: 'Place a Horizontal wall at b1h to block c2 -> c1.',
      solutionNotations: ['b1h'],
    },
    {
      id: 'puzzle-pool-14',
      title: 'West Cross Cutoff',
      description: 'Red on c2 tries to slip right toward d1. Slice cleanly through the two horizontal walls at c2v!',
      difficulty: 'hard',
      rewardCoins: 110,
      activeDate: 'rotation',
      enabled: true,
      initialState: makeClassic([4, 6], [7, 2], [
        [6, 1, 'H', 1],
        [6, 3, 'H', 1],
        [7, 1, 'H', 1],
      ]),
      hint: 'Drop a Vertical wall (║) at c2v straight across the horizontal wall seam.',
      solutionNotations: ['c2v'],
    },

    // ── BUCKET 4: CENTER KING BOX & RACE SPECIALS (3) ───────────────────────
    {
      id: 'puzzle-pool-15',
      title: 'Center King Claim',
      description: '4 players battle for the Golden Center King Box (e5)! Step directly into the Crown to win.',
      difficulty: 'easy',
      rewardCoins: 65,
      activeDate: 'rotation',
      enabled: true,
      initialState: makeCenter4P(
        [
          [5, 4],
          [3, 4],
          [4, 2],
          [4, 6],
        ],
        [
          [3, 3, 'H', 0],
          [4, 2, 'V', 2],
        ]
      ),
      hint: 'Tap the glowing golden Crown tile in the exact center (e5)!',
      solutionNotations: ['e5'],
    },
    {
      id: 'puzzle-pool-16',
      title: 'Crown Vault Over Rival',
      description: 'Red stands between you and the Center King Box! Vault straight over Red onto e5!',
      difficulty: 'medium',
      rewardCoins: 85,
      activeDate: 'rotation',
      enabled: true,
      initialState: makeCenter4P(
        [
          [6, 4],
          [5, 4],
          [4, 1],
          [4, 7],
        ],
        [
          [5, 3, 'V', 1],
          [5, 4, 'V', 1],
        ]
      ),
      hint: 'Tap e5 to vault cleanly over Red directly onto the Golden Center Crown!',
      solutionNotations: ['e5'],
    },
    {
      id: 'puzzle-pool-17',
      title: 'Diagonal Crown Theft',
      description: 'Green defends f5 with a wall behind! Use a diagonal jump off Green to steal the Center King Crown (e5)!',
      difficulty: 'hard',
      rewardCoins: 115,
      activeDate: 'rotation',
      enabled: true,
      initialState: makeCenter4P(
        [
          [5, 5],
          [1, 4],
          [4, 5],
          [4, 1],
        ],
        [[3, 4, 'H', 2]]
      ),
      hint: 'The wall behind Green unlocks a diagonal leap — tap e5 to steal the Crown!',
      solutionNotations: ['e5'],
    },
    {
      id: 'puzzle-pool-18',
      title: '3P Race Photo-Finish',
      description: '3-Player Race Mode: Vault over rival on g8 to hit the top edge first!',
      difficulty: 'medium',
      rewardCoins: 80,
      activeDate: 'rotation',
      enabled: true,
      initialState: makeRace3P(
        [
          [2, 6],
          [1, 6],
          [3, 2],
        ],
        [
          [1, 5, 'V', 1],
          [1, 6, 'V', 1],
        ]
      ),
      hint: 'Tap g9 directly over the rival orb to finish first!',
      solutionNotations: ['g9'],
    },
  ];
}

/**
 * Selects today's Daily Puzzles (default 4) deterministically from the pool so every day
 * surfaces a brand-new mix (Easy, Medium, Hard, Center King/Race) without repeating
 * puzzles from yesterday. Admin-pinned puzzles matching `activeDate === dateKey` always come first.
 */
export function selectDailyPuzzlesForDate(
  pool: readonly DailyPuzzle[],
  dateKey: string = getDailyDateKey(),
  count: number = 4
): DailyPuzzle[] {
  const enabled = pool.filter((p) => p.enabled);
  if (enabled.length === 0) return [];

  const pinned = enabled
    .filter((p) => p.activeDate === dateKey)
    .map((p) => ({ ...p, activeDate: dateKey }));

  const chosenIds = new Set(pinned.map((p) => p.id));
  const result: DailyPuzzle[] = pinned.slice(0, count);
  if (result.length >= count) return result;

  // Exclude puzzles scheduled explicitly for a *different* calendar date unless pool is small
  const rotatable = enabled.filter(
    (p) =>
      !chosenIds.has(p.id) &&
      (p.activeDate === 'rotation' || !/^\d{4}-\d{2}-\d{2}$/.test(p.activeDate))
  );
  const candidates =
    rotatable.length >= count - result.length
      ? rotatable
      : enabled.filter((p) => !chosenIds.has(p.id));

  const dayIdx = parseDateDayIndex(dateKey);

  // Split into 4 balanced buckets so every day mixes difficulties + Center King / Race!
  const isSpecial = (p: DailyPuzzle) =>
    p.initialState.gameMode === 'center_rush' || p.initialState.gameMode === 'race_mode';

  const buckets: DailyPuzzle[][] = [
    candidates.filter((p) => !isSpecial(p) && p.difficulty === 'easy'),
    candidates.filter((p) => !isSpecial(p) && p.difficulty === 'medium'),
    candidates.filter((p) => !isSpecial(p) && p.difficulty === 'hard'),
    candidates.filter((p) => isSpecial(p)),
  ];

  // Pick 1 puzzle per bucket advancing every day -> zero consecutive repeats when bucket len >= 2,
  // and coprime lengths (4, 5, 5, 4 -> or shifting offset) produce fresh combinations daily.
  buckets.forEach((bucket, bIdx) => {
    if (result.length >= count || bucket.length === 0) return;
    // Slight cycle shift so even buckets of length 4 pair freshly with length-5 buckets
    const cycleOffset = bIdx === 2 ? Math.floor(dayIdx / 5) : bIdx === 3 ? Math.floor(dayIdx / 4) : 0;
    const idx = (((dayIdx + cycleOffset) % bucket.length) + bucket.length) % bucket.length;
    const pick = bucket[idx];
    if (!chosenIds.has(pick.id)) {
      chosenIds.add(pick.id);
      result.push({ ...pick, activeDate: dateKey });
    }
  });

  // Fallback fill if any bucket was empty (e.g. custom admin subset)
  let guard = 0;
  while (result.length < count && guard < candidates.length) {
    const pick = candidates[(dayIdx + guard) % candidates.length];
    guard++;
    if (pick && !chosenIds.has(pick.id)) {
      chosenIds.add(pick.id);
      result.push({ ...pick, activeDate: dateKey });
    }
  }

  return result;
}

export function createDefaultDailyPuzzles(dateKey: string = getDailyDateKey()): DailyPuzzle[] {
  return selectDailyPuzzlesForDate(createDefaultDailyPuzzlePool(), dateKey, 4);
}

export function createDefaultAppConfig(): AppConfig {
  const nextWeek = new Date(Date.now() + 5 * 86_400_000 + 18 * 3_600_000).toISOString();
  return {
    appName: 'OrbClash',
    maintenanceMode: false,
    maintenanceMessage: 'OrbClash Arena is undergoing scheduled upgrades. Back in a few minutes!',
    announcementBanner: 'Season 1 Weekly Sprint is LIVE — Top 1,000 win Coin Prizes!',
    announcementActive: true,
    enabledModes: {
      classic_1v1: true,
      center_rush: true,
      race_mode: true,
      daily_puzzles: true,
      pass_and_play: true,
      bots: true,
    },
    economy: {
      startingCoins: 250,
      startingFlameSaves: 3,
      winRewardCoins: 40,
      lossRewardCoins: 10,
      puzzleRewardCoins: 75,
      premiumMonthlyPriceInr: 450,
      premiumYearlyPriceInr: 2850,
      premiumMonthlyOrbsGrant: 1000,
      premiumMonthlyFlameSaves: 5,
    },
    rules: {
      defaultWalls: 10,
      defaultTimeControl: 'blitz_3_0',
      allowEmojiReactions: true,
      maxPublicRooms: 50,
      aiAgentsEnabled: true,
      aiFallbackDelayMs: 3000,
      aiAgentCount: 20,
    },
    leaderboard: {
      weeklyPrizePoolOrbs: 50000,
      monthlyPrizePoolOrbs: 200000,
      seasonName: 'Season 1 · Weekly Sprint',
      seasonEndsAt: nextWeek,
    },
    updatedAt: new Date().toISOString(),
  };
}
