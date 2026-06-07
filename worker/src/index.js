/**
 * SwiftShare - Backend Entry Point
 * File: worker/src/index.js
 * Description: Cloudflare Worker router. Handles CORS, health checks, 
 * extracts the user's Public IP, and routes WebRTC signaling to the Durable Object.
 */

// Import the Durable Object class (We will create this in the next step)
import { SignalRoom } from './signaling.js';

// We must export the Durable Object class so Cloudflare can bind it
export { SignalRoom };

// Global CORS Headers for browser compatibility
const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Upgrade',
};

export default {
    async fetch(request, env) {
        return await handleRequest(request, env);
    }
};

async function handleRequest(request, env) {
    // 1. Handle CORS Preflight Requests automatically
    if (request.method === 'OPTIONS') {
        return new Response(null, { headers: corsHeaders });
    }

    const url = new URL(request.url);

    // 2. Route: WebRTC Signaling
    if (url.pathname === '/signal') {
        
        // Extract the Public IP provided by Cloudflare's edge network
        // If testing locally (localhost), it defaults to 'local-network'
        const clientIP = request.headers.get('CF-Connecting-IP') || 'local-network';
        
        console.log(`[Router] Connection request from IP: ${clientIP}`);

        // IMPORTANT: We use the Public IP as the "Room Name". 
        // This ensures that all devices on the same Wi-Fi (sharing the same router IP) 
        // will connect to the exact same Durable Object instance.
        const roomId = env.SIGNAL_ROOM.idFromName(clientIP);
        const roomObject = env.SIGNAL_ROOM.get(roomId);

        // Forward the WebSocket request to the specific Durable Object
        return roomObject.fetch(request);
    }

    // 3. Route: Default Health Check
    return new Response('🚀 SwiftShare Signaling Server is Online and Active.', {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'text/plain' }
    });
}