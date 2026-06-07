/**
 * SwiftShare - Core Application Controller
 * File: frontend/js/main.js
 * Description: Acts as the central orchestrator. It imports the UI and WebRTC 
 * modules, holds the application state, and wires events between them.
 */

import { UIController } from './ui.js';
import { PeerManager } from './peer.js';

// ==========================================
// 1. APPLICATION STATE
// ==========================================
const AppState = {
    myPeerId: null,
    activePeerId: null,
    discoveredPeers: new Map() // Store peers available on the local network
};

// ==========================================
// 2. INITIALIZATION
// ==========================================
document.addEventListener('DOMContentLoaded', async () => {
    
    // Initialize the User Interface (Theme, generic listeners)
    UIController.init();

    // Initialize WebRTC & Signaling Logic
    const peerManager = new PeerManager({
        // Callback when connection to local signaling server is successful
        onReady: (id) => {
            AppState.myPeerId = id;
            UIController.updateMyStatus(`ID: ${id}`);
        },

        // Callback when a new device is found on the same Wi-Fi
        onPeerDiscovered: (peerInfo) => {
            if (!AppState.discoveredPeers.has(peerInfo.id)) {
                AppState.discoveredPeers.set(peerInfo.id, peerInfo);
                UIController.addPeerToList(peerInfo, handlePeerSelection);
            }
        },

        // Callback when a device disconnects
        onPeerLeft: (peerId) => {
            AppState.discoveredPeers.delete(peerId);
            UIController.removePeerFromList(peerId);
            
            // If we were chatting with the disconnected peer, reset the view
            if (AppState.activePeerId === peerId) {
                UIController.showIdleView();
                AppState.activePeerId = null;
            }
        },

        // Callback for incoming text messages
        onMessageReceived: (senderId, text) => {
            if (AppState.activePeerId === senderId) {
                UIController.displayMessage({ text, type: 'text', time: new Date() }, 'incoming');
            } else {
                // Show a small UI notification if chatting with someone else
                UIController.showToastNotification(`New message from ${senderId}`);
            }
        },

        // Callback for incoming file transfers
        onFileOffer: (senderId, fileMeta) => {
            UIController.showReceiveToast(fileMeta, senderId, {
                onAccept: () => peerManager.acceptFile(senderId, fileMeta.id),
                onDecline: () => peerManager.declineFile(senderId, fileMeta.id)
            });
        },

        // Callback for file transfer progress
        onTransferProgress: (progressData) => {
            UIController.updateTransferProgress(progressData);
        }
    });

    // ==========================================
    // 3. UI EVENT BINDING TO NETWORK ACTIONS
    // ==========================================
    
    // When the user clicks the "Send" button in the chat UI
    UIController.bindSendMessage((text) => {
        if (AppState.activePeerId && text.trim() !== '') {
            // Send over WebRTC
            peerManager.sendMessage(AppState.activePeerId, text);
            // Update local UI immediately
            UIController.displayMessage({ text, type: 'text', time: new Date() }, 'outgoing');
        }
    });

    // When the user attaches a file
    UIController.bindSendFile((file) => {
        if (AppState.activePeerId && file) {
            UIController.showTransferProgress(file.name, true);
            peerManager.sendFile(AppState.activePeerId, file);
        }
    });

    // ==========================================
    // 4. HELPER FUNCTIONS
    // ==========================================
    
    // Triggered when a user clicks a device from the sidebar list
    function handlePeerSelection(peerId) {
        AppState.activePeerId = peerId;
        const peerInfo = AppState.discoveredPeers.get(peerId);
        
        // Switch UI from Idle to Active Chat
        UIController.openChatBox(peerInfo);
        
        // Initiate WebRTC DataChannel connection
        peerManager.connectToPeer(peerId);
    }
});