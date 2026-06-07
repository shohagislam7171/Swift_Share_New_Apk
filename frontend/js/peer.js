/**
 * SwiftShare - WebRTC Peer Engine
 * File: frontend/js/peer.js
 * Description: Manages P2P connections, signaling via Cloudflare Workers, 
 * and data transfer (files/text) using WebRTC and PeerJS.
 */

// We assume PeerJS is loaded globally via CDN in index.html
// e.g., <script src="https://unpkg.com/peerjs@1.5.2/dist/peerjs.min.js"></script>

export class PeerManager {
    /**
     * @param {Object} callbacks - Functions injected from main.js to update the UI
     */
    constructor(callbacks) {
        this.callbacks = callbacks;
        
        // State variables
        this.peer = null;
        this.myId = null;
        this.connections = new Map(); // Store active DataConnections
        this.fileReceiveBuffers = new Map(); // Buffer for incoming file chunks
        this.pendingFiles = new Map(); // Store file offers waiting for user acceptance

        // Configuration for WebRTC
        this.peerConfig = {
            // We use standard Google STUN servers to help peers find each other across NATs
            config: {
                'iceServers': [
                    { urls: 'stun:stun.l.google.com:19302' },
                    { urls: 'stun:stun1.l.google.com:19302' }
                ]
            },
            // We can optionally pass signaling server details here if we run our own PeerServer
            // host: 'your-custom-signaling.workers.dev', 
            // secure: true
            debug: 2 // Show warnings/errors in console
        };

        this.init();
    }

    // ==========================================
    // 1. INITIALIZATION & SIGNALING
    // ==========================================
    
    init() {
        // Generate a random, readable ID (e.g., SwiftShare-abcd12)
        const randomStr = Math.random().toString(36).substring(2, 8);
        const requestedId = `SwiftShare-${randomStr}`;

        // Initialize PeerJS instance
        this.peer = new Peer(requestedId, this.peerConfig);

        // When successfully connected to the signaling server
        this.peer.on('open', (id) => {
            this.myId = id;
            console.log('[PeerJS] Connected to signaling server. My ID:', id);
            
            if (this.callbacks.onReady) {
                this.callbacks.onReady(id);
            }

            // TODO: In a real environment, we would now register this ID with our 
            // Cloudflare Worker signaling server to broadcast our presence on the local network.
            this.broadcastPresenceToNetwork();
        });

        // Handle incoming connections from other peers
        this.peer.on('connection', (conn) => {
            this.setupConnectionHandlers(conn);
        });

        // Handle errors (e.g., signaling server down, WebRTC failure)
        this.peer.on('error', (err) => {
            console.error('[PeerJS] Error:', err);
            // Implement robust error handling/retries here if needed
        });
    }

    // Mock function to simulate discovering peers on the same network
    // In production, this data comes from the Cloudflare Durable Object signaling server
    broadcastPresenceToNetwork() {
        console.log('[PeerJS] Broadcasting presence to local network...');
        // Simulate finding a peer after 2 seconds
        setTimeout(() => {
            const mockPeerId = 'SwiftShare-mock99';
            if (this.callbacks.onPeerDiscovered) {
                this.callbacks.onPeerDiscovered({
                    id: mockPeerId,
                    name: 'Desktop PC (Mock)',
                    avatar: 'https://ui-avatars.com/api/?name=Desktop&background=random'
                });
            }
        }, 2000);
    }

    // ==========================================
    // 2. CONNECTION MANAGEMENT
    // ==========================================

    /**
     * Initiate a WebRTC connection to a target peer
     * @param {string} targetPeerId 
     */
    connectToPeer(targetPeerId) {
        if (this.connections.has(targetPeerId)) {
            console.log(`[PeerJS] Already connected to ${targetPeerId}`);
            return;
        }

        console.log(`[PeerJS] Attempting to connect to ${targetPeerId}...`);
        
        // Create reliable data channel for chat and files
        const conn = this.peer.connect(targetPeerId, {
            reliable: true,
            // Serialization allows us to send JSON objects directly
            serialization: 'json' 
        });

        this.setupConnectionHandlers(conn);
    }

    /**
     * Attach event listeners to a DataConnection (both incoming and outgoing)
     */
    setupConnectionHandlers(conn) {
        conn.on('open', () => {
            console.log(`[PeerJS] Connection established with ${conn.peer}`);
            this.connections.set(conn.peer, conn);
        });

        // Handle incoming data (Text messages, File chunks, or Meta events)
        conn.on('data', (data) => {
            this.processIncomingData(conn.peer, data);
        });

        conn.on('close', () => {
            console.log(`[PeerJS] Connection closed by ${conn.peer}`);
            this.connections.delete(conn.peer);
            if (this.callbacks.onPeerLeft) {
                this.callbacks.onPeerLeft(conn.peer);
            }
        });

        conn.on('error', (err) => {
            console.error(`[PeerJS] Connection error with ${conn.peer}:`, err);
        });
    }

    // ==========================================
    // 3. DATA TRANSFER LOGIC (TEXT & FILES)
    // ==========================================

    /**
     * Send a simple text message
     */
    sendMessage(targetPeerId, text) {
        const conn = this.connections.get(targetPeerId);
        if (conn && conn.open) {
            conn.send({
                type: 'chat-message',
                text: text,
                timestamp: Date.now()
            });
        } else {
            console.warn(`[PeerJS] Cannot send message. Not connected to ${targetPeerId}`);
        }
    }

    /**
     * Send a file using chunking to prevent memory issues with large files
     */
    sendFile(targetPeerId, file) {
        const conn = this.connections.get(targetPeerId);
        if (!conn || !conn.open) return;

        const fileId = Math.random().toString(36).substring(2, 10);
        const chunkSize = 16 * 1024; // 16KB chunks (optimal for WebRTC)

        // 1. Send file metadata (Offer)
        conn.send({
            type: 'file-offer',
            fileMeta: {
                id: fileId,
                name: file.name,
                size: file.size,
                mimeType: file.type
            }
        });

        // 2. Read and send file in chunks
        let offset = 0;
        const reader = new FileReader();

        reader.onload = (e) => {
            conn.send({
                type: 'file-chunk',
                fileId: fileId,
                data: e.target.result // ArrayBuffer
            });

            offset += e.target.result.byteLength;

            // Report progress to UI
            if (this.callbacks.onTransferProgress) {
                const percent = Math.round((offset / file.size) * 100);
                this.callbacks.onTransferProgress({ fileId, percent, type: 'upload' });
            }

            // Read next chunk if file is not finished
            if (offset < file.size) {
                readSlice(offset);
            } else {
                // File transfer complete
                conn.send({ type: 'file-complete', fileId: fileId });
                console.log(`[PeerJS] Finished sending file ${file.name}`);
            }
        };

        const readSlice = (o) => {
            const slice = file.slice(o, o + chunkSize);
            reader.readAsArrayBuffer(slice);
        };

        readSlice(0); // Start reading
    }

    // ==========================================
    // 4. INCOMING DATA PROCESSING
    // ==========================================

    processIncomingData(senderId, payload) {
        switch (payload.type) {
            case 'chat-message':
                if (this.callbacks.onMessageReceived) {
                    this.callbacks.onMessageReceived(senderId, payload.text);
                }
                break;

            case 'file-offer':
                // Store metadata and ask user to accept/decline
                this.pendingFiles.set(payload.fileMeta.id, payload.fileMeta);
                if (this.callbacks.onFileOffer) {
                    this.callbacks.onFileOffer(senderId, payload.fileMeta);
                }
                break;

            case 'file-chunk':
                // Append chunk to buffer
                if (!this.fileReceiveBuffers.has(payload.fileId)) {
                    this.fileReceiveBuffers.set(payload.fileId, []);
                }
                this.fileReceiveBuffers.get(payload.fileId).push(payload.data);
                
                // Calculate progress
                const meta = this.pendingFiles.get(payload.fileId);
                if (meta && this.callbacks.onTransferProgress) {
                    const currentSize = this.fileReceiveBuffers.get(payload.fileId).reduce((acc, chunk) => acc + chunk.byteLength, 0);
                    const percent = Math.round((currentSize / meta.size) * 100);
                    this.callbacks.onTransferProgress({ fileId: payload.fileId, percent, type: 'download' });
                }
                break;

            case 'file-complete':
                // Reconstruct the file and trigger download
                this.reconstructAndDownloadFile(payload.fileId);
                break;
                
            default:
                console.log('[PeerJS] Unknown payload type:', payload.type);
        }
    }

    // ==========================================
    // 5. FILE ACCEPT/DECLINE LOGIC
    // ==========================================

    acceptFile(senderId, fileId) {
        console.log(`[PeerJS] Accepted file ${fileId} from ${senderId}`);
        // In a real app, you might send a 'transfer-accepted' message back 
        // to the sender to start the chunking process.
    }

    declineFile(senderId, fileId) {
        console.log(`[PeerJS] Declined file ${fileId} from ${senderId}`);
        this.pendingFiles.delete(fileId);
        this.fileReceiveBuffers.delete(fileId);
        // Notify sender that it was declined
    }

    reconstructAndDownloadFile(fileId) {
        const chunks = this.fileReceiveBuffers.get(fileId);
        const meta = this.pendingFiles.get(fileId);

        if (!chunks || !meta) return;

        // Combine ArrayBuffers into a single Blob
        const blob = new Blob(chunks, { type: meta.mimeType || 'application/octet-stream' });
        
        // Create an invisible link to trigger the download
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = meta.name;
        document.body.appendChild(a);
        a.click();
        
        // Cleanup memory
        setTimeout(() => {
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }, 100);

        this.fileReceiveBuffers.delete(fileId);
        this.pendingFiles.delete(fileId);
        console.log(`[PeerJS] File ${meta.name} downloaded successfully.`);
    }
}