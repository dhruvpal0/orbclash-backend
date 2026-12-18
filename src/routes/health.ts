import { Router } from 'express';
import { isDatabaseReady } from '../db.js';
import type { RoomManager } from '../services/roomManager.js';

export function createHealthRouter(roomManager: RoomManager) {
  const router = Router();

  router.get('/', (_req, res) => {
    const stats = roomManager.getStats();
    res.json({
      status: 'ok',
      service: 'orbclash-backend',
      environment: process.env.NODE_ENV ?? 'development',
      uptimeSeconds: Math.floor(process.uptime()),
      database: isDatabaseReady() ? 'postgresql' : 'memory-fallback',
      onlinePlayers: stats.onlinePlayers,
      aiAgentsOnline: stats.aiAgentsOnline,
      activeRooms: stats.activeRooms,
      timestamp: new Date().toISOString(),
    });
  });

  return router;
}
