import { getAppConfig } from '../services/platformStore.js';
export function registerSocketHandlers(io, roomManager) {
    io.on('connection', async (socket) => {
        let lastEventTs = 0;
        let burstCount = 0;
        const allowEvent = () => {
            const now = Date.now();
            if (now - lastEventTs > 2000) {
                lastEventTs = now;
                burstCount = 0;
            }
            burstCount += 1;
            return burstCount <= 20;
        };
        io.emit('stats:online', roomManager.getStats());
        socket.emit('rooms:public_updated', roomManager.listPublicRooms());
        const cfg = await getAppConfig();
        socket.emit('system:config_updated', cfg);
        if (cfg.announcementActive && cfg.announcementBanner) {
            socket.emit('system:announcement', {
                message: cfg.announcementBanner,
                active: true,
            });
        }
        socket.on('room:create', async (payload, cb) => {
            try {
                const res = await roomManager.createPrivateRoom(socket, payload);
                cb(res);
            }
            catch (err) {
                cb({ ok: false, error: err instanceof Error ? err.message : 'Failed to create room.' });
            }
        });
        socket.on('room:join', async (payload, cb) => {
            try {
                const res = await roomManager.joinRoom(socket, payload);
                cb(res);
            }
            catch (err) {
                cb({ ok: false, error: err instanceof Error ? err.message : 'Failed to join room.' });
            }
        });
        socket.on('room:leave', (_payload, cb) => {
            const res = roomManager.leaveRoom(socket);
            cb?.(res);
        });
        socket.on('matchmaking:join', async (payload, cb) => {
            try {
                const res = await roomManager.joinQuickMatch(socket, payload);
                cb(res);
            }
            catch (err) {
                cb({ ok: false, error: err instanceof Error ? err.message : 'Matchmaking failed.' });
            }
        });
        socket.on('matchmaking:cancel', (cb) => {
            const res = roomManager.cancelQuickMatch(socket);
            cb?.(res);
        });
        socket.on('game:action', async (payload, cb) => {
            if (!allowEvent()) {
                cb({ ok: false, error: 'Rate limit exceeded. Slow down briefly.' });
                return;
            }
            try {
                const res = await roomManager.handleAction(socket, payload.code, payload.action);
                cb(res);
            }
            catch (err) {
                cb({ ok: false, error: err instanceof Error ? err.message : 'Action rejected.' });
            }
        });
        socket.on('game:emoji', async (payload, cb) => {
            if (!allowEvent()) {
                cb?.({ ok: false, error: 'Too many reactions.' });
                return;
            }
            try {
                const res = await roomManager.handleEmoji(socket, payload.code, payload.emoji);
                cb?.(res);
            }
            catch (err) {
                cb?.({ ok: false, error: err instanceof Error ? err.message : 'Emoji rejected.' });
            }
        });
        socket.on('game:resign', async (payload, cb) => {
            try {
                const res = await roomManager.handleResign(socket, payload.code);
                cb?.(res);
            }
            catch (err) {
                cb?.({ ok: false, error: err instanceof Error ? err.message : 'Resign failed.' });
            }
        });
        socket.on('game:rematch_offer', (payload, cb) => {
            const res = roomManager.handleRematchOffer(socket, payload.code);
            cb?.(res);
        });
        socket.on('game:rematch_accept', (payload, cb) => {
            const res = roomManager.handleRematchAccept(socket, payload.code);
            cb?.(res);
        });
        socket.on('disconnect', () => {
            roomManager.handleDisconnect(socket);
        });
    });
}
