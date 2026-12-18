import crypto from 'node:crypto';
import { applyAction, chooseBotAction, createInitialGameState, LIVE_AI_AGENTS, TIME_CONTROLS, UNLIMITED_WALLS, } from '@orbclash/shared';
import { resolvePlayerIdentity } from './authService.js';
import { recordCompletedMatch } from './matchService.js';
import { getAppConfig } from './platformStore.js';
const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export class RoomManager {
    io;
    rooms = new Map();
    socketRoomMap = new Map();
    queues = new Map();
    busyAiAgentIds = new Set();
    onlineAiAgentCount = LIVE_AI_AGENTS.length;
    clockInterval;
    constructor(io) {
        this.io = io;
        this.clockInterval = setInterval(() => this.tickClocks(), 500);
        void getAppConfig().then((cfg) => this.syncAgentConfig(cfg)).catch(() => { });
    }
    syncAgentConfig(cfg) {
        const enabled = cfg.rules?.aiAgentsEnabled !== false;
        const desired = Math.max(0, Math.min(LIVE_AI_AGENTS.length, cfg.rules?.aiAgentCount ?? LIVE_AI_AGENTS.length));
        this.onlineAiAgentCount = enabled ? desired : 0;
        this.broadcastStats();
    }
    dispose() {
        clearInterval(this.clockInterval);
        for (const queue of this.queues.values()) {
            for (const entry of queue) {
                if (entry.fallbackTimer)
                    clearTimeout(entry.fallbackTimer);
            }
        }
        this.queues.clear();
        for (const room of this.rooms.values()) {
            this.clearRoomTimers(room);
        }
        this.busyAiAgentIds.clear();
    }
    getStats() {
        return {
            onlinePlayers: this.io.engine.clientsCount + this.onlineAiAgentCount,
            activeRooms: this.rooms.size,
            aiAgentsOnline: this.onlineAiAgentCount,
        };
    }
    listPublicRooms() {
        const out = [];
        for (const room of this.rooms.values()) {
            if (!room.isPublic || room.status !== 'waiting')
                continue;
            const seated = room.players.filter(Boolean).length;
            if (seated >= room.maxPlayers)
                continue;
            out.push({
                code: room.code,
                name: room.name,
                hostName: room.players[0]?.username ?? 'Host',
                hostRating: room.players[0]?.rating ?? 1200,
                gameMode: room.gameMode,
                timeControlLabel: room.timeControl.label,
                timeControlShort: room.timeControl.shortLabel,
                wallsPerPlayer: room.wallsPerPlayer,
                playerCount: seated,
                maxPlayers: room.maxPlayers,
                isRanked: room.mode === 'quickmatch',
                createdAt: room.createdAt,
            });
        }
        return out.sort((a, b) => b.createdAt - a.createdAt);
    }
    listAllActiveRooms() {
        return Array.from(this.rooms.values())
            .map((r) => this.serializeRoom(r))
            .sort((a, b) => b.createdAt - a.createdAt);
    }
    forceCloseRoom(codeRaw, reason = 'Closed by administrator') {
        const code = codeRaw.trim().toUpperCase();
        const room = this.rooms.get(code);
        if (!room)
            return false;
        this.io.to(code).emit('room:force_closed', { code, reason });
        this.clearRoomTimers(room);
        this.releaseRoomAiAgents(room);
        for (const p of room.players) {
            if (!p)
                continue;
            if (p.socketId) {
                this.socketRoomMap.delete(p.socketId);
                this.io.sockets.sockets.get(p.socketId)?.leave(code);
            }
        }
        this.rooms.delete(code);
        this.broadcastStats();
        return true;
    }
    clearRoomTimers(room) {
        if (room.aiTurnTimer) {
            clearTimeout(room.aiTurnTimer);
            room.aiTurnTimer = null;
        }
        for (const p of room.players) {
            if (p?.disconnectTimer) {
                clearTimeout(p.disconnectTimer);
                p.disconnectTimer = null;
            }
        }
    }
    releaseRoomAiAgents(room) {
        for (const p of room.players) {
            if (p?.isAiAgent) {
                this.busyAiAgentIds.delete(p.id);
            }
        }
    }
    pickIdleAiAgents(count, targetElo) {
        const poolSize = Math.max(1, this.onlineAiAgentCount || LIVE_AI_AGENTS.length);
        const activeRoster = LIVE_AI_AGENTS.slice(0, poolSize);
        const idle = activeRoster.filter((a) => !this.busyAiAgentIds.has(a.id));
        const source = idle.length >= count ? idle : activeRoster;
        const scored = [...source].sort((a, b) => {
            const diffA = Math.abs(a.rating - targetElo) + crypto.randomInt(0, 140);
            const diffB = Math.abs(b.rating - targetElo) + crypto.randomInt(0, 140);
            return diffA - diffB;
        });
        return scored.slice(0, count);
    }
    generateRoomCode() {
        for (let attempt = 0; attempt < 25; attempt++) {
            let code = '';
            for (let i = 0; i < 6; i++) {
                code += ROOM_ALPHABET[crypto.randomInt(0, ROOM_ALPHABET.length)];
            }
            if (!this.rooms.has(code))
                return code;
        }
        return crypto.randomBytes(3).toString('hex').toUpperCase();
    }
    serializeRoom(room) {
        const strip = (p) => p
            ? {
                index: p.index,
                id: p.id,
                username: p.username,
                rating: p.rating,
                connected: p.connected,
                timeRemainingMs: Math.max(0, Math.round(p.timeRemainingMs)),
                isGuest: p.isGuest,
                isAiAgent: Boolean(p.isAiAgent),
                isPremium: p.isPremium,
                countryCode: p.countryCode,
                equippedOrb: p.equippedOrb,
            }
            : null;
        return {
            code: room.code,
            name: room.name,
            isPublic: room.isPublic,
            mode: room.mode,
            gameMode: room.gameMode,
            maxPlayers: room.maxPlayers,
            status: room.status,
            timeControl: room.timeControl,
            wallsPerPlayer: room.wallsPerPlayer,
            players: room.players.map(strip),
            game: room.game,
            rematchOfferedBy: room.rematchOfferedBy,
            ratingDelta: room.ratingDelta,
            lastTickAt: room.lastTickAt,
            createdAt: room.createdAt,
        };
    }
    broadcastRoom(room) {
        this.io.to(room.code).emit('room:state', this.serializeRoom(room));
    }
    broadcastStats() {
        this.io.emit('stats:online', this.getStats());
        this.io.emit('rooms:public_updated', this.listPublicRooms());
    }
    clearSocketFromQueue(socketId) {
        for (const list of this.queues.values()) {
            const idx = list.findIndex((e) => e.socket.id === socketId);
            if (idx !== -1) {
                const [removed] = list.splice(idx, 1);
                if (removed?.fallbackTimer) {
                    clearTimeout(removed.fallbackTimer);
                    removed.fallbackTimer = null;
                }
                for (const rem of list) {
                    rem.socket.emit('matchmaking:status', {
                        queued: true,
                        queueSize: list.length,
                        neededPlayers: rem.maxPlayers,
                        timeControlId: rem.timeControlId,
                        gameMode: rem.gameMode,
                    });
                }
            }
        }
    }
    detachSocketFromCurrentRoom(socket, isIntentionalLeave) {
        const binding = this.socketRoomMap.get(socket.id);
        if (!binding)
            return;
        this.socketRoomMap.delete(socket.id);
        socket.leave(binding.code);
        const room = this.rooms.get(binding.code);
        if (!room)
            return;
        const player = room.players[binding.playerIndex];
        if (!player || player.socketId !== socket.id)
            return;
        player.socketId = null;
        player.connected = false;
        if (room.status === 'waiting') {
            if (isIntentionalLeave) {
                if (binding.playerIndex === 0) {
                    this.rooms.delete(room.code);
                }
                else {
                    room.players[binding.playerIndex] = null;
                    this.broadcastRoom(room);
                }
                this.broadcastStats();
            }
            else {
                player.disconnectTimer = setTimeout(() => {
                    const r = this.rooms.get(room.code);
                    if (r && r.status === 'waiting' && !r.players[0]?.connected) {
                        this.rooms.delete(room.code);
                        this.broadcastStats();
                    }
                }, 45_000);
            }
            return;
        }
        if (room.status === 'playing') {
            if (isIntentionalLeave) {
                const remainingHuman = room.players.find((p) => p && !p.isAiAgent && p.index !== binding.playerIndex && p.connected);
                const remainingAny = room.players.find((p) => p && p.index !== binding.playerIndex && p.connected);
                if (!remainingHuman) {
                    // No connected humans remain in AI room -> close cleanly
                    const winner = (remainingAny?.index ?? (binding.playerIndex === 0 ? 1 : 0));
                    awaitConcludeCleanup: {
                        void this.concludeRoom(room, winner, 'resign');
                        break awaitConcludeCleanup;
                    }
                    return;
                }
                const winner = remainingHuman.index;
                void this.concludeRoom(room, winner, 'resign');
                return;
            }
            this.io.to(room.code).emit('room:notice', {
                message: `${player.username} disconnected. Waiting up to 45s to reconnect...`,
                tone: 'warn',
            });
            this.broadcastRoom(room);
            player.disconnectTimer = setTimeout(() => {
                const activeRoom = this.rooms.get(room.code);
                if (!activeRoom || activeRoom.status !== 'playing')
                    return;
                const p = activeRoom.players[binding.playerIndex];
                if (p && !p.connected) {
                    const remaining = activeRoom.players.find((x) => x && x.index !== binding.playerIndex && x.connected);
                    const winner = (remaining?.index ?? (binding.playerIndex === 0 ? 1 : 0));
                    void this.concludeRoom(activeRoom, winner, 'disconnect');
                }
            }, 45_000);
        }
        else {
            this.broadcastRoom(room);
            if (room.players.every((p) => !p || p.isAiAgent || !p.connected)) {
                setTimeout(() => {
                    const r = this.rooms.get(room.code);
                    if (r && r.players.every((p) => !p || p.isAiAgent || !p.connected)) {
                        this.clearRoomTimers(r);
                        this.releaseRoomAiAgents(r);
                        this.rooms.delete(room.code);
                        this.broadcastStats();
                    }
                }, 5_000);
            }
        }
    }
    async createPrivateRoom(socket, payload) {
        const cfg = await getAppConfig();
        if (cfg.maintenanceMode) {
            return { ok: false, error: cfg.maintenanceMessage, code: 'MAINTENANCE' };
        }
        const gameMode = payload.gameMode ?? 'classic_1v1';
        if (!cfg.enabledModes[gameMode]) {
            return { ok: false, error: `Game mode "${gameMode}" is currently disabled by Admin.` };
        }
        this.clearSocketFromQueue(socket.id);
        this.detachSocketFromCurrentRoom(socket, true);
        const timeControl = TIME_CONTROLS[payload.timeControlId] ?? TIME_CONTROLS[cfg.rules.defaultTimeControl];
        const maxPlayers = gameMode === 'classic_1v1' ? 2 : Math.max(2, Math.min(4, payload.maxPlayers ?? 2));
        const rawWalls = payload.wallsPerPlayer ?? cfg.rules.defaultWalls;
        const wallsPerPlayer = rawWalls === UNLIMITED_WALLS
            ? UNLIMITED_WALLS
            : Math.max(4, Math.min(20, Math.floor(rawWalls)));
        const identity = await resolvePlayerIdentity(payload.identity);
        const code = this.generateRoomCode();
        const sessionToken = crypto.randomBytes(16).toString('hex');
        const p0 = {
            index: 0,
            id: identity.id,
            username: identity.username,
            rating: identity.rating,
            isGuest: identity.isGuest,
            isPremium: identity.isPremium,
            countryCode: identity.countryCode,
            equippedOrb: identity.equippedOrb,
            connected: true,
            timeRemainingMs: timeControl.initialMs,
            socketId: socket.id,
            sessionToken,
            disconnectTimer: null,
        };
        const seats = Array.from({ length: maxPlayers }, (_, idx) => idx === 0 ? p0 : null);
        const isPublic = Boolean(payload.isPublic);
        const room = {
            code,
            name: payload.roomName?.trim().slice(0, 32) || `${identity.username}'s Arena`,
            isPublic,
            mode: isPublic ? 'public' : 'private',
            gameMode,
            maxPlayers,
            status: 'waiting',
            timeControl,
            wallsPerPlayer,
            players: seats,
            game: createInitialGameState(wallsPerPlayer, gameMode, maxPlayers),
            rematchOfferedBy: null,
            ratingDelta: null,
            lastTickAt: Date.now(),
            createdAt: Date.now(),
            recorded: false,
            aiTurnTimer: null,
        };
        this.rooms.set(code, room);
        this.socketRoomMap.set(socket.id, { code, playerIndex: 0 });
        socket.join(code);
        this.broadcastStats();
        return {
            ok: true,
            room: this.serializeRoom(room),
            playerIndex: 0,
            sessionToken,
        };
    }
    async joinRoom(socket, payload) {
        const code = payload.code.trim().toUpperCase();
        const room = this.rooms.get(code);
        if (!room) {
            return { ok: false, error: `Room "${code}" not found or expired.`, code: 'ROOM_NOT_FOUND' };
        }
        // Reconnect check via sessionToken
        if (payload.sessionToken) {
            for (let idx = 0; idx < room.players.length; idx++) {
                const seat = room.players[idx];
                if (seat && seat.sessionToken === payload.sessionToken) {
                    this.clearSocketFromQueue(socket.id);
                    if (seat.disconnectTimer) {
                        clearTimeout(seat.disconnectTimer);
                        seat.disconnectTimer = null;
                    }
                    if (seat.socketId && seat.socketId !== socket.id) {
                        this.socketRoomMap.delete(seat.socketId);
                    }
                    seat.socketId = socket.id;
                    seat.connected = true;
                    this.socketRoomMap.set(socket.id, { code, playerIndex: idx });
                    socket.join(code);
                    this.io.to(code).emit('room:notice', {
                        message: `${seat.username} reconnected!`,
                        tone: 'success',
                    });
                    this.broadcastRoom(room);
                    return {
                        ok: true,
                        room: this.serializeRoom(room),
                        playerIndex: idx,
                        sessionToken: seat.sessionToken,
                    };
                }
            }
        }
        // Already seated?
        const existingSeat = room.players.find((p) => p?.socketId === socket.id);
        if (existingSeat) {
            return {
                ok: true,
                room: this.serializeRoom(room),
                playerIndex: existingSeat.index,
                sessionToken: existingSeat.sessionToken,
            };
        }
        const openIdx = room.players.findIndex((p) => p === null);
        if (openIdx === -1 || room.status !== 'waiting') {
            return { ok: false, error: `Room "${code}" is already full.`, code: 'ROOM_FULL' };
        }
        this.clearSocketFromQueue(socket.id);
        this.detachSocketFromCurrentRoom(socket, true);
        const identity = await resolvePlayerIdentity(payload.identity);
        const sessionToken = crypto.randomBytes(16).toString('hex');
        const newPlayer = {
            index: openIdx,
            id: identity.id,
            username: identity.username,
            rating: identity.rating,
            isGuest: identity.isGuest,
            isPremium: identity.isPremium,
            countryCode: identity.countryCode,
            equippedOrb: identity.equippedOrb,
            connected: true,
            timeRemainingMs: room.timeControl.initialMs,
            socketId: socket.id,
            sessionToken,
            disconnectTimer: null,
        };
        room.players[openIdx] = newPlayer;
        this.socketRoomMap.set(socket.id, { code, playerIndex: openIdx });
        socket.join(code);
        const isFull = room.players.every((p) => p !== null);
        if (isFull) {
            room.status = 'playing';
            room.lastTickAt = Date.now();
        }
        this.broadcastRoom(room);
        if (room.isPublic)
            this.broadcastStats();
        this.io.to(code).emit('room:notice', {
            message: isFull
                ? `${newPlayer.username} joined — match is LIVE!`
                : `${newPlayer.username} joined (${room.players.filter(Boolean).length}/${room.maxPlayers}).`,
            tone: 'success',
        });
        return {
            ok: true,
            room: this.serializeRoom(room),
            playerIndex: openIdx,
            sessionToken,
        };
    }
    async joinQuickMatch(socket, payload) {
        const cfg = await getAppConfig();
        this.syncAgentConfig(cfg);
        if (cfg.maintenanceMode) {
            return { ok: false, error: cfg.maintenanceMessage, code: 'MAINTENANCE' };
        }
        const gameMode = payload.gameMode ?? 'classic_1v1';
        if (!cfg.enabledModes[gameMode]) {
            return { ok: false, error: `Mode "${gameMode}" is currently disabled.` };
        }
        this.clearSocketFromQueue(socket.id);
        this.detachSocketFromCurrentRoom(socket, true);
        const tcId = TIME_CONTROLS[payload.timeControlId]
            ? payload.timeControlId
            : cfg.rules.defaultTimeControl;
        const maxPlayers = gameMode === 'classic_1v1' ? 2 : Math.max(2, Math.min(4, payload.maxPlayers ?? 2));
        const rawWalls = payload.wallsPerPlayer ?? cfg.rules.defaultWalls;
        const walls = rawWalls === UNLIMITED_WALLS
            ? UNLIMITED_WALLS
            : Math.max(4, Math.min(20, Math.floor(rawWalls)));
        const identity = await resolvePlayerIdentity(payload.identity);
        const key = `${gameMode}:${maxPlayers}:${tcId}:${walls}`;
        const rawQueue = this.queues.get(key) ?? [];
        const activeQueue = rawQueue.filter((entry) => entry.socket.connected && entry.socket.id !== socket.id);
        this.queues.set(key, activeQueue);
        if (activeQueue.length >= maxPlayers - 1) {
            const opponents = activeQueue.splice(0, maxPlayers - 1);
            for (const opp of opponents) {
                if (opp.fallbackTimer) {
                    clearTimeout(opp.fallbackTimer);
                    opp.fallbackTimer = null;
                }
            }
            this.launchMatchRoom([
                { socket, identity },
                ...opponents.map((o) => ({ socket: o.socket, identity: o.identity })),
            ], [], gameMode, maxPlayers, tcId, walls);
            for (const rem of activeQueue) {
                rem.socket.emit('matchmaking:status', {
                    queued: true,
                    queueSize: activeQueue.length,
                    neededPlayers: maxPlayers,
                    timeControlId: tcId,
                    gameMode,
                });
            }
            this.broadcastStats();
            return { ok: true, queueSize: activeQueue.length };
        }
        const aiFallbackEnabled = cfg.rules.aiAgentsEnabled !== false &&
            Math.max(0, cfg.rules.aiAgentCount ?? LIVE_AI_AGENTS.length) > 0;
        const fallbackDelayMs = Math.max(1500, cfg.rules.aiFallbackDelayMs ?? 3000);
        const entry = {
            socket,
            key,
            timeControlId: tcId,
            gameMode,
            maxPlayers,
            wallsPerPlayer: walls,
            identity,
            joinedAt: Date.now(),
            fallbackTimer: null,
        };
        if (aiFallbackEnabled) {
            entry.fallbackTimer = setTimeout(() => {
                void this.fillQueueWithAiAgents(entry);
            }, fallbackDelayMs);
        }
        activeQueue.push(entry);
        for (const q of activeQueue) {
            q.socket.emit('matchmaking:status', {
                queued: true,
                queueSize: activeQueue.length,
                neededPlayers: maxPlayers,
                timeControlId: tcId,
                gameMode,
            });
        }
        return { ok: true, queueSize: activeQueue.length };
    }
    async fillQueueWithAiAgents(triggerEntry) {
        const rawQueue = this.queues.get(triggerEntry.key);
        if (!rawQueue || rawQueue.length === 0)
            return;
        const stillQueued = rawQueue.some((e) => e.socket.id === triggerEntry.socket.id);
        if (!stillQueued || !triggerEntry.socket.connected)
            return;
        const cfg = await getAppConfig();
        this.syncAgentConfig(cfg);
        if (cfg.rules.aiAgentsEnabled === false || this.onlineAiAgentCount <= 0)
            return;
        // Clean any disconnected sockets before matching
        const valid = rawQueue.filter((e) => e.socket.connected);
        this.queues.set(triggerEntry.key, valid);
        if (!valid.some((e) => e.socket.id === triggerEntry.socket.id))
            return;
        const humans = valid.splice(0, triggerEntry.maxPlayers);
        for (const h of humans) {
            if (h.fallbackTimer) {
                clearTimeout(h.fallbackTimer);
                h.fallbackTimer = null;
            }
        }
        const neededAi = Math.max(0, triggerEntry.maxPlayers - humans.length);
        const avgElo = humans.reduce((sum, h) => sum + h.identity.rating, 0) / Math.max(1, humans.length);
        const aiAgents = neededAi > 0 ? this.pickIdleAiAgents(neededAi, avgElo) : [];
        this.launchMatchRoom(humans.map((h) => ({ socket: h.socket, identity: h.identity })), aiAgents, triggerEntry.gameMode, triggerEntry.maxPlayers, triggerEntry.timeControlId, triggerEntry.wallsPerPlayer);
        for (const rem of valid) {
            rem.socket.emit('matchmaking:status', {
                queued: true,
                queueSize: valid.length,
                neededPlayers: rem.maxPlayers,
                timeControlId: rem.timeControlId,
                gameMode: rem.gameMode,
            });
        }
        this.broadcastStats();
    }
    launchMatchRoom(humans, aiAgents, gameMode, maxPlayers, tcId, walls) {
        const candidates = [
            ...humans.map((h) => ({ kind: 'human', socket: h.socket, identity: h.identity })),
            ...aiAgents.map((a) => ({ kind: 'ai', agent: a })),
        ];
        // Shuffle seats fairly
        for (let i = candidates.length - 1; i > 0; i--) {
            const j = crypto.randomInt(0, i + 1);
            const tmp = candidates[i];
            candidates[i] = candidates[j];
            candidates[j] = tmp;
        }
        const timeControl = TIME_CONTROLS[tcId];
        const code = this.generateRoomCode();
        const internalPlayers = candidates.map((seat, idx) => {
            if (seat.kind === 'human') {
                return {
                    index: idx,
                    id: seat.identity.id,
                    username: seat.identity.username,
                    rating: seat.identity.rating,
                    isGuest: seat.identity.isGuest,
                    isAiAgent: false,
                    isPremium: seat.identity.isPremium,
                    countryCode: seat.identity.countryCode,
                    equippedOrb: seat.identity.equippedOrb,
                    connected: true,
                    timeRemainingMs: timeControl.initialMs,
                    socketId: seat.socket.id,
                    sessionToken: crypto.randomBytes(16).toString('hex'),
                    disconnectTimer: null,
                };
            }
            this.busyAiAgentIds.add(seat.agent.id);
            return {
                index: idx,
                id: seat.agent.id,
                username: seat.agent.username,
                rating: seat.agent.rating,
                isGuest: false,
                isAiAgent: true,
                isPremium: false,
                countryCode: seat.agent.countryCode,
                equippedOrb: seat.agent.equippedOrb,
                connected: true,
                timeRemainingMs: timeControl.initialMs,
                socketId: null,
                sessionToken: '',
                disconnectTimer: null,
                aiDifficulty: seat.agent.difficulty,
            };
        });
        const room = {
            code,
            name: gameMode === 'center_rush'
                ? `Center King ${maxPlayers}P (${timeControl.shortLabel})`
                : gameMode === 'race_mode'
                    ? `Race ${maxPlayers}P (${timeControl.shortLabel})`
                    : `Quick Match (${timeControl.shortLabel})`,
            isPublic: false,
            mode: 'quickmatch',
            gameMode,
            maxPlayers,
            status: 'playing',
            timeControl,
            wallsPerPlayer: walls,
            players: internalPlayers,
            game: createInitialGameState(walls, gameMode, maxPlayers),
            rematchOfferedBy: null,
            ratingDelta: null,
            lastTickAt: Date.now(),
            createdAt: Date.now(),
            recorded: false,
            aiTurnTimer: null,
        };
        this.rooms.set(code, room);
        const snapshot = this.serializeRoom(room);
        candidates.forEach((seat, idx) => {
            if (seat.kind !== 'human')
                return;
            const p = internalPlayers[idx];
            this.socketRoomMap.set(seat.socket.id, { code, playerIndex: p.index });
            seat.socket.join(code);
            seat.socket.emit('matchmaking:matched', {
                room: snapshot,
                playerIndex: p.index,
                sessionToken: p.sessionToken,
            });
        });
        this.scheduleAiTurnIfNeeded(room);
    }
    scheduleAiTurnIfNeeded(room) {
        if (room.aiTurnTimer) {
            clearTimeout(room.aiTurnTimer);
            room.aiTurnTimer = null;
        }
        if (room.status !== 'playing' || room.game.winner !== null)
            return;
        const activeIdx = room.game.currentTurn;
        const activePlayer = room.players[activeIdx];
        if (!activePlayer || !activePlayer.isAiAgent)
            return;
        const isBullet = room.timeControl.initialMs > 0 && room.timeControl.initialMs <= 60_000;
        const delayMs = isBullet ? crypto.randomInt(550, 950) : crypto.randomInt(850, 1650);
        room.aiTurnTimer = setTimeout(() => {
            void this.executeAiTurn(room.code, activeIdx);
        }, delayMs);
    }
    async executeAiTurn(code, expectedTurn) {
        const room = this.rooms.get(code);
        if (!room || room.status !== 'playing' || room.game.winner !== null)
            return;
        if (room.game.currentTurn !== expectedTurn)
            return;
        const activePlayer = room.players[expectedTurn];
        if (!activePlayer || !activePlayer.isAiAgent)
            return;
        const now = Date.now();
        if (room.timeControl.initialMs > 0) {
            const elapsed = Math.max(0, now - room.lastTickAt);
            activePlayer.timeRemainingMs -= elapsed;
            room.lastTickAt = now;
            if (activePlayer.timeRemainingMs <= 0) {
                activePlayer.timeRemainingMs = 0;
                const winner = ((expectedTurn + 1) % room.players.length);
                await this.concludeRoom(room, winner, 'timeout');
                return;
            }
        }
        const act = chooseBotAction(room.game, activePlayer.aiDifficulty ?? 'tactical');
        if (!act)
            return;
        const res = applyAction(room.game, expectedTurn, act, now);
        if (!res.ok)
            return;
        room.game = res.state;
        room.lastTickAt = now;
        if (room.timeControl.initialMs > 0 && room.game.winner === null) {
            activePlayer.timeRemainingMs += room.timeControl.incrementMs;
        }
        // Subtle organic emoji from live AI agent (opening greeting or sharp wall reaction)
        const ply = room.game.history.length;
        if (ply <= 2 && crypto.randomInt(0, 100) < 35) {
            this.io.to(code).emit('game:emoji', {
                code,
                playerIndex: expectedTurn,
                username: activePlayer.username,
                emoji: '👋',
                timestamp: now,
            });
        }
        else if (act.type === 'wall' && crypto.randomInt(0, 100) < 12) {
            this.io.to(code).emit('game:emoji', {
                code,
                playerIndex: expectedTurn,
                username: activePlayer.username,
                emoji: '🔥',
                timestamp: now,
            });
        }
        if (room.game.winner !== null) {
            await this.concludeRoom(room, room.game.winner, room.game.winReason ?? 'goal_reached');
        }
        else {
            this.broadcastRoom(room);
            this.scheduleAiTurnIfNeeded(room);
        }
    }
    cancelQuickMatch(socket) {
        this.clearSocketFromQueue(socket.id);
        socket.emit('matchmaking:status', { queued: false, queueSize: 0 });
        return { ok: true };
    }
    leaveRoom(socket) {
        this.clearSocketFromQueue(socket.id);
        this.detachSocketFromCurrentRoom(socket, true);
        return { ok: true };
    }
    handleDisconnect(socket) {
        this.clearSocketFromQueue(socket.id);
        this.detachSocketFromCurrentRoom(socket, false);
        this.broadcastStats();
    }
    async handleEmoji(socket, codeRaw, emoji) {
        const cfg = await getAppConfig();
        if (!cfg.rules.allowEmojiReactions) {
            return { ok: false, error: 'Emoji reactions are disabled by administrator.' };
        }
        const code = codeRaw.trim().toUpperCase();
        const binding = this.socketRoomMap.get(socket.id);
        if (!binding || binding.code !== code)
            return { ok: false, error: 'Not in room.' };
        const room = this.rooms.get(code);
        if (!room)
            return { ok: false, error: 'Room missing.' };
        const sender = room.players[binding.playerIndex];
        this.io.to(code).emit('game:emoji', {
            code,
            playerIndex: binding.playerIndex,
            username: sender?.username ?? 'Player',
            emoji: emoji.slice(0, 8),
            timestamp: Date.now(),
        });
        return { ok: true };
    }
    async handleAction(socket, codeRaw, action) {
        const code = codeRaw.trim().toUpperCase();
        const binding = this.socketRoomMap.get(socket.id);
        if (!binding || binding.code !== code)
            return { ok: false, error: 'Not seated in room.' };
        const room = this.rooms.get(code);
        if (!room || room.status !== 'playing')
            return { ok: false, error: 'Match is not active.' };
        const activeIdx = room.game.currentTurn;
        if (binding.playerIndex !== activeIdx) {
            return { ok: false, error: 'Wait for your turn.', code: 'NOT_YOUR_TURN' };
        }
        const now = Date.now();
        const activePlayer = room.players[activeIdx];
        if (room.timeControl.initialMs > 0 && activePlayer) {
            const elapsed = Math.max(0, now - room.lastTickAt);
            activePlayer.timeRemainingMs -= elapsed;
            room.lastTickAt = now;
            if (activePlayer.timeRemainingMs <= 0) {
                activePlayer.timeRemainingMs = 0;
                const winner = ((activeIdx + 1) % room.players.length);
                await this.concludeRoom(room, winner, 'timeout');
                return { ok: false, error: 'Time expired!', code: 'TIMEOUT' };
            }
        }
        const result = applyAction(room.game, activeIdx, action, now);
        if (!result.ok) {
            return { ok: false, error: result.reason, code: result.code };
        }
        room.game = result.state;
        room.lastTickAt = now;
        if (room.timeControl.initialMs > 0 && activePlayer && room.game.winner === null) {
            activePlayer.timeRemainingMs += room.timeControl.incrementMs;
        }
        if (room.game.winner !== null) {
            await this.concludeRoom(room, room.game.winner, room.game.winReason ?? 'goal_reached');
        }
        else {
            this.broadcastRoom(room);
            this.scheduleAiTurnIfNeeded(room);
        }
        return { ok: true };
    }
    async handleResign(socket, codeRaw) {
        const code = codeRaw.trim().toUpperCase();
        const binding = this.socketRoomMap.get(socket.id);
        if (!binding || binding.code !== code)
            return { ok: false, error: 'Not in room.' };
        const room = this.rooms.get(code);
        if (!room || room.status !== 'playing')
            return { ok: false, error: 'Match not active.' };
        const remaining = room.players.find((p) => p && p.index !== binding.playerIndex);
        const winner = (remaining?.index ?? (binding.playerIndex === 0 ? 1 : 0));
        await this.concludeRoom(room, winner, 'resign');
        return { ok: true };
    }
    handleRematchOffer(socket, codeRaw) {
        const code = codeRaw.trim().toUpperCase();
        const binding = this.socketRoomMap.get(socket.id);
        if (!binding || binding.code !== code)
            return { ok: false, error: 'Not in room.' };
        const room = this.rooms.get(code);
        if (!room || room.status !== 'finished')
            return { ok: false, error: 'Match still active.' };
        if (room.players.some((p) => !p || (!p.isAiAgent && !p.connected))) {
            return { ok: false, error: 'Opponent has left the room.' };
        }
        // If all other opponents are AI agents, accept rematch immediately!
        const otherHumans = room.players.filter((p) => p && !p.isAiAgent && p.index !== binding.playerIndex);
        if (otherHumans.length === 0) {
            return this.startRematch(room);
        }
        if (room.rematchOfferedBy !== null && room.rematchOfferedBy !== binding.playerIndex) {
            return this.startRematch(room);
        }
        room.rematchOfferedBy = binding.playerIndex;
        this.broadcastRoom(room);
        if (room.isPublic)
            this.broadcastStats();
        this.io.to(code).emit('room:notice', {
            message: `${room.players[binding.playerIndex]?.username ?? 'Opponent'} offered a rematch!`,
            tone: 'info',
        });
        return { ok: true };
    }
    handleRematchAccept(socket, codeRaw) {
        const code = codeRaw.trim().toUpperCase();
        const binding = this.socketRoomMap.get(socket.id);
        if (!binding || binding.code !== code)
            return { ok: false, error: 'Not in room.' };
        const room = this.rooms.get(code);
        if (!room || room.status !== 'finished')
            return { ok: false, error: 'No pending rematch.' };
        return this.startRematch(room);
    }
    startRematch(room) {
        if (room.players.some((p) => !p || (!p.isAiAgent && !p.connected))) {
            return { ok: false, error: 'All players must remain connected for rematch.' };
        }
        // Rotate seating fairly on rematch
        const rotated = [...room.players.slice(1), room.players[0]];
        rotated.forEach((p, idx) => {
            if (!p)
                return;
            p.index = idx;
            p.timeRemainingMs = room.timeControl.initialMs;
            if (p.socketId) {
                this.socketRoomMap.set(p.socketId, { code: room.code, playerIndex: idx });
            }
        });
        room.players = rotated;
        room.game = createInitialGameState(room.wallsPerPlayer, room.gameMode, room.maxPlayers);
        room.status = 'playing';
        room.rematchOfferedBy = null;
        room.ratingDelta = null;
        room.recorded = false;
        room.lastTickAt = Date.now();
        const snapshot = this.serializeRoom(room);
        for (const p of room.players) {
            if (p?.socketId) {
                this.io.to(p.socketId).emit('matchmaking:matched', {
                    room: snapshot,
                    playerIndex: p.index,
                    sessionToken: p.sessionToken,
                });
            }
        }
        this.io.to(room.code).emit('room:notice', {
            message: 'Rematch started — sides rotated!',
            tone: 'success',
        });
        this.scheduleAiTurnIfNeeded(room);
        return { ok: true };
    }
    async concludeRoom(room, winner, reason) {
        if (room.status === 'finished')
            return;
        room.status = 'finished';
        room.game = { ...room.game, winner, winReason: reason };
        this.clearRoomTimers(room);
        this.releaseRoomAiAgents(room);
        const seated = room.players.filter((p) => p !== null);
        if (!room.recorded && seated.length >= 2) {
            room.recorded = true;
            const { ratingDelta } = await recordCompletedMatch({
                roomCode: room.code,
                mode: room.mode,
                gameMode: room.gameMode,
                timeControlId: room.timeControl.id,
                wallsPerPlayer: room.wallsPerPlayer,
                players: seated,
                game: room.game,
                winnerIndex: winner,
                winReason: reason,
            });
            room.ratingDelta = ratingDelta;
            seated.forEach((p, idx) => {
                p.rating += ratingDelta[idx] ?? 0;
            });
        }
        this.broadcastRoom(room);
    }
    tickClocks() {
        const now = Date.now();
        for (const room of this.rooms.values()) {
            if (room.status !== 'playing' || room.timeControl.initialMs <= 0)
                continue;
            const activeIdx = room.game.currentTurn;
            const activePlayer = room.players[activeIdx];
            if (!activePlayer)
                continue;
            const elapsed = now - room.lastTickAt;
            if (elapsed <= 0)
                continue;
            activePlayer.timeRemainingMs -= elapsed;
            room.lastTickAt = now;
            if (activePlayer.timeRemainingMs <= 0) {
                activePlayer.timeRemainingMs = 0;
                const winner = ((activeIdx + 1) % room.players.length);
                void this.concludeRoom(room, winner, 'timeout');
            }
        }
    }
}
