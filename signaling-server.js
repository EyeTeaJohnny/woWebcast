/**
 * WebCast Signaling Server
 * Get ready to BeWell Entertained
 * A WOSTR based WebSocket-based signaling server for WebRTC peer-to-peer connections.
 * This enables the multicast-like streaming functionality across different
 * browsers/devices by facilitating the WebRTC handshake process.
 * 
 * Usage:
 *   node signaling-server.js [port]
 *   Default port: 8080
 * 
 * For production:
 *   - Use WSS (WebSocket Secure) with TLS certificates
 *   - Add rate limiting and authentication
 *   - Deploy behind a reverse proxy like nginx
 */

const WebSocket = require('ws');
const http = require('http');
const url = require('url');

const PORT = process.env.PORT || process.argv[2] || 8080;

// Store sessions and their connected peers
const sessions = new Map(); // sessionId -> Map(peerId -> WebSocket)

// Create HTTP server for health checks
const server = http.createServer((req, res) => {
    const pathname = url.parse(req.url).pathname;
    
    if (pathname === '/health') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
            status: 'healthy',
            sessions: sessions.size,
            uptime: process.uptime()
        }));
    } else if (pathname === '/stats') {
        const stats = {
            totalSessions: sessions.size,
            sessions: []
        };
        sessions.forEach((peers, sessionId) => {
            stats.sessions.push({
                sessionId,
                peerCount: peers.size
            });
        });
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(stats));
    } else {
        res.writeHead(404);
        res.end('Not Found');
    }
});

// BWi Create WebSocket server
const wss = new WebSocket.Server({ server });

// Generate unique peer ID
function generatePeerId() {
    return 'peer_' + Math.random().toString(36).substring(2, 15);
}

// Broadcast to all peers in a session except sender
function broadcastToSession(sessionId, message, excludePeerId = null) {
    const peers = sessions.get(sessionId);
    if (!peers) return;
    
    peers.forEach((ws, peerId) => {
        if (peerId !== excludePeerId && ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify(message));
        }
    });
}

// Send to specific peer
function sendToPeer(sessionId, targetPeerId, message) {
    const peers = sessions.get(sessionId);
    if (!peers) return false;
    
    const ws = peers.get(targetPeerId);
    if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(message));
        return true;
    }
    return false;
}

wss.on('connection', (ws, req) => {
    let peerId = null;
    let currentSessionId = null;
    let role = 'viewer';
    
    console.log(`[${new Date().toISOString()}] New connection`);
    
    ws.on('message', (data) => {
        try {
            const message = JSON.parse(data);
            const { type, sessionId, to, from } = message;
            
            // Use client-provided peerId if available
            if (message.peerId && !peerId) {
                peerId = message.peerId;
                console.log(`[${new Date().toISOString()}] Peer identified as: ${peerId}`);
            }
            
            switch (type) {
                case 'ping':
                    // Heartbeat - respond with pong to keep connection alive
                    ws.send(JSON.stringify({ type: 'pong' }));
                    break;
                    
                case 'join-session':
                    // Both host and viewer use this to join
                    currentSessionId = sessionId;
                    role = message.role || 'viewer';
                    peerId = message.peerId || peerId || generatePeerId();
                    
                    if (!sessions.has(currentSessionId)) {
                        sessions.set(currentSessionId, new Map());
                    }
                    sessions.get(currentSessionId).set(peerId, ws);
                    
                    ws.send(JSON.stringify({
                        type: 'session-joined',
                        sessionId: currentSessionId,
                        peerId: peerId,
                        peerCount: sessions.get(currentSessionId).size
                    }));
                    
                    console.log(`[${new Date().toISOString()}] ${role} ${peerId} joined session ${currentSessionId}`);
                    break;
                    
                case 'create-session':
                    // Host creates a new session (legacy support)
                    currentSessionId = message.sessionId || generateSessionId();
                    role = 'host';
                    if (!sessions.has(currentSessionId)) {
                        sessions.set(currentSessionId, new Map());
                    }
                    sessions.get(currentSessionId).set(peerId, ws);
                    
                    ws.send(JSON.stringify({
                        type: 'session-created',
                        sessionId: currentSessionId,
                        peerId: peerId
                    }));
                    
                    console.log(`[${new Date().toISOString()}] Session created: ${currentSessionId} by ${peerId}`);
                    break;
                    
                case 'leave-session':
                    if (currentSessionId && sessions.has(currentSessionId)) {
                        sessions.get(currentSessionId).delete(peerId);
                        
                        // Clean up empty sessions
                        if (sessions.get(currentSessionId).size === 0) {
                            sessions.delete(currentSessionId);
                            console.log(`[${new Date().toISOString()}] Session ${currentSessionId} closed (empty)`);
                        } else {
                            broadcastToSession(currentSessionId, {
                                type: 'leave',
                                from: peerId,
                                data: {}
                            }, peerId);
                        }
                    }
                    currentSessionId = null;
                    break;
                    
                default:
                    // Forward all other messages (join, offer, answer, ice-candidate, etc.)
                    if (!currentSessionId) {
                        console.log(`[${new Date().toISOString()}] Message received but not in session: ${type} from ${peerId}`);
                        return;
                    }
                    
                    const forwardMessage = {
                        type: type,
                        from: from || peerId,
                        to: to,
                        data: message.data
                    };
                    
                    if (to) {
                        // Send to specific peer
                        console.log(`[${new Date().toISOString()}] Sending ${type} from ${from || peerId} to specific peer: ${to}`);
                        const sent = sendToPeer(currentSessionId, to, forwardMessage);
                        if (!sent) {
                            console.log(`[${new Date().toISOString()}] FAILED to send to ${to} - peer not found in session ${currentSessionId}`);
                            // List available peers
                            const peers = sessions.get(currentSessionId);
                            if (peers) {
                                console.log(`[${new Date().toISOString()}] Available peers in session: ${Array.from(peers.keys()).join(', ')}`);
                            }
                        } else {
                            console.log(`[${new Date().toISOString()}] Successfully sent ${type} to ${to}`);
                        }
                    } else {
                        // Broadcast to all except sender
                        console.log(`[${new Date().toISOString()}] Broadcasting ${type} from ${from || peerId} to all in session ${currentSessionId}`);
                        broadcastToSession(currentSessionId, forwardMessage, from || peerId);
                    }
                    break;
            }
        } catch (err) {
            console.error('Error processing message:', err);
        }
    });
    
    ws.on('close', () => {
        console.log(`[${new Date().toISOString()}] Connection closed: ${peerId}`);
        
        if (currentSessionId && sessions.has(currentSessionId)) {
            sessions.get(currentSessionId).delete(peerId);
            
            // BWi Notify others
            broadcastToSession(currentSessionId, {
                type: 'leave',
                from: peerId,
                data: {}
            });
            
            // Clean up empty sessions
            if (sessions.get(currentSessionId).size === 0) {
                sessions.delete(currentSessionId);
                console.log(`[${new Date().toISOString()}] Session ${currentSessionId} closed (empty)`);
            }
        }
    });
    
    ws.on('error', (err) => {
        console.error(`[${new Date().toISOString()}] WebSocket error for ${peerId}:`, err);
    });
});

function generateSessionId() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let result = '';
    for (let i = 0; i < 8; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

// Periodic cleanup of stale sessions
setInterval(() => {
    sessions.forEach((peers, sessionId) => {
        peers.forEach((ws, peerId) => {
            if (ws.readyState !== WebSocket.OPEN) {
                peers.delete(peerId);
                console.log(`[${new Date().toISOString()}] Cleaned up stale peer: ${peerId}`);
            }
        });
        
        if (peers.size === 0) {
            sessions.delete(sessionId);
            console.log(`[${new Date().toISOString()}] Cleaned up empty session: ${sessionId}`);
        }
    });
}, 60000); // Every minute

server.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════════════════════════╗
║                  WebCast Signaling Server                  ║
╠════════════════════════════════════════════════════════════╣
║  Status:     Running                                       ║
║  Port:       ${PORT.toString().padEnd(45)}║
║  Health:     http://localhost:${PORT}/health${' '.repeat(27 - PORT.toString().length)}║
║  Stats:      http://localhost:${PORT}/stats${' '.repeat(28 - PORT.toString().length)}║
╠════════════════════════════════════════════════════════════╣
║  Usage:                                                    ║
║  • Connect WebSocket clients to ws://localhost:${PORT}${' '.repeat(10 - PORT.toString().length)}║
║  • For HTTPS/WSS, use a reverse proxy like nginx           ║
╚════════════════════════════════════════════════════════════╝
    `);
});

// BWi Graceful shutdown
process.on('SIGTERM', () => {
    console.log('Received SIGTERM, shutting down gracefully...');
    wss.clients.forEach(client => {
        client.close(1001, 'Server shutting down');
    });
    server.close(() => {
        console.log('Server closed');
        process.exit(0);
    });
});

process.on('SIGINT', () => {
    console.log('Received SIGINT, shutting down gracefully...');
    process.exit(0);
});
