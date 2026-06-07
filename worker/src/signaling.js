/**
 * SwiftShare - Durable Object for Signaling & Discovery
 * File: worker/src/signaling.js
 * Description: Maintains WebSocket connections for all peers under the same 
 * public IP. Broadcasts when peers join or leave the local network.
 */

export class SignalRoom {
    constructor(state, env) {
        this.state = state;
        this.env = env;
        
        // In-memory map to store connected peers in this specific IP room
        // Format: Map { 'peerId' => WebSocket instance }
        this.sessions = new Map();
    }

    // This method is called by the router (index.js) for every new connection
    async fetch(request) {
        // Ensure it's a WebSocket upgrade request
        if (request.headers.get("Upgrade") !== "websocket") {
            return new Response("Expected Upgrade: websocket", { status: 426 });
        }

        const url = new URL(request.url);
        const peerId = url.searchParams.get("peerId");

        if (!peerId) {
            return new Response("Missing peerId parameter", { status: 400 });
        }

        // Create the WebSocket pair (client side and server side)
        const { 0: client, 1: server } = new WebSocketPair();
        
        // Accept the server side of the connection
        server.accept();

        // Handle the session logic (broadcasting, disconnects)
        this.handleSession(peerId, server);

        // Return the client side to the browser
        return new Response(null, { 
            status: 101, 
            webSocket: client 
        });
    }

    handleSession(peerId, ws) {
        // 1. Add the new peer to our active sessions list
        this.sessions.set(peerId, ws);
        console.log(`[Durable Object] Peer joined: ${peerId}. Total in room: ${this.sessions.size}`);

        // 2. Notify everyone else in the room that a new device has joined
        this.broadcast({
            type: 'PEER_JOINED',
            peerId: peerId
        }, peerId); // Exclude the newly joined peer from this specific broadcast

        // 3. Send the current list of active peers to the newly joined device
        const activePeers = Array.from(this.sessions.keys()).filter(id => id !== peerId);
        ws.send(JSON.stringify({
            type: 'PEER_LIST',
            peers: activePeers
        }));

        // 4. Handle incoming messages (Optional: if we want to route direct messages through the server)
        ws.addEventListener("message", (event) => {
            try {
                const payload = JSON.parse(event.data);
                
                // If a targetId is provided, route it directly to that peer
                if (payload.targetId && this.sessions.has(payload.targetId)) {
                    this.sessions.get(payload.targetId).send(JSON.stringify({
                        ...payload,
                        senderId: peerId // Inject sender ID for security/context
                    }));
                }
            } catch (err) {
                console.error("[Durable Object] Message parsing error:", err);
            }
        });

        // 5. Handle Disconnects (Cleanup and notify others)
        const closeHandler = () => {
            this.sessions.delete(peerId);
            console.log(`[Durable Object] Peer left: ${peerId}. Remaining: ${this.sessions.size}`);
            
            // Broadcast the departure so clients can remove the device from their UI
            this.broadcast({
                type: 'PEER_LEFT',
                peerId: peerId
            });
        };

        ws.addEventListener("close", closeHandler);
        ws.addEventListener("error", closeHandler);
    }

    /**
     * Utility method to broadcast a message to all connected websockets
     * @param {Object} messageObj - The data to send
     * @param {String|null} excludePeerId - (Optional) ID to exclude from broadcast
     */
    broadcast(messageObj, excludePeerId = null) {
        const messageStr = JSON.stringify(messageObj);
        
        this.sessions.forEach((ws, id) => {
            if (id !== excludePeerId && ws.readyState === WebSocket.OPEN) {
                try {
                    ws.send(messageStr);
                } catch (err) {
                    console.error(`[Durable Object] Failed to send to ${id}:`, err);
                }
            }
        });
    }
}