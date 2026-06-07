/**
 * SwiftShare - UI Controller
 * File: frontend/js/ui.js
 * Description: Handles all DOM manipulations, event listeners for the interface,
 * rendering chat messages, peer lists, and toast notifications.
 */

export const UIController = (() => {
    // ==========================================
    // 1. DOM ELEMENT CACHE
    // ==========================================
    const DOM = {
        themeToggleBtn: document.getElementById('themeToggleBtn'),
        myPeerIdStatus: document.getElementById('myPeerIdStatus'),
        contactList: document.getElementById('contactList'),
        
        idleChatView: document.getElementById('idleChatView'),
        activeChatView: document.getElementById('activeChatView'),
        peerName: document.getElementById('peerName'),
        peerAvatar: document.getElementById('peerAvatar'),
        messagesBoard: document.getElementById('messagesBoard'),
        
        messageTextBox: document.getElementById('messageTextBox'),
        sendMsgBtn: document.getElementById('sendMsgBtn'),
        fileInput: document.getElementById('fileInput'),
        
        transferProgressArea: document.getElementById('transferProgressArea'),
        progressFilename: document.getElementById('progressFilename'),
        progressPercent: document.getElementById('progressPercent'),
        progressBarFill: document.getElementById('progressBarFill'),
        
        receiveToast: document.getElementById('receiveToast'),
        toastTitle: document.getElementById('toastTitle'),
        toastFileName: document.getElementById('toastFileName'),
        acceptTransferBtn: document.getElementById('acceptTransferBtn'),
        declineTransferBtn: document.getElementById('declineTransferBtn')
    };

    // ==========================================
    // 2. INITIALIZATION & THEME
    // ==========================================
    const init = () => {
        // Initialize Theme from LocalStorage
        const savedTheme = localStorage.getItem('swiftshare-theme') || 'dark';
        document.documentElement.setAttribute('data-theme', savedTheme);

        // Theme Toggle Listener
        DOM.themeToggleBtn.addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', newTheme);
            localStorage.setItem('swiftshare-theme', newTheme);
        });

        // Auto-resize text area
        DOM.messageTextBox.addEventListener('input', function() {
            this.style.height = 'auto';
            this.style.height = (this.scrollHeight) + 'px';
            scrollToBottom();
        });
    };

    // ==========================================
    // 3. SIDEBAR (PEER LIST) MANAGEMENT
    // ==========================================
    const updateMyStatus = (text) => {
        DOM.myPeerIdStatus.textContent = text;
        DOM.myPeerIdStatus.style.color = 'var(--success)';
    };

    const addPeerToList = (peerInfo, onClickCallback) => {
        // Remove empty state if it exists
        const emptyState = DOM.contactList.querySelector('.empty-state-list');
        if (emptyState) emptyState.remove();

        const peerEl = document.createElement('div');
        peerEl.className = 'chat-item';
        peerEl.id = `peer-${peerInfo.id}`;
        
        peerEl.innerHTML = `
            <img src="${peerInfo.avatar}" alt="${peerInfo.name}" class="avatar">
            <div class="chat-item-info">
                <div class="chat-item-header">
                    <span class="chat-item-name">${peerInfo.name}</span>
                </div>
                <div style="font-size: 12px; color: var(--text-muted);">Available on network</div>
            </div>
        `;

        peerEl.addEventListener('click', () => {
            // Highlight selected peer
            document.querySelectorAll('.chat-item').forEach(el => el.classList.remove('active-chat-item'));
            peerEl.classList.add('active-chat-item');
            
            // Trigger callback to connect
            onClickCallback(peerInfo.id);
        });

        DOM.contactList.appendChild(peerEl);
    };

    const removePeerFromList = (peerId) => {
        const peerEl = document.getElementById(`peer-${peerId}`);
        if (peerEl) peerEl.remove();

        // Show empty state if list is empty
        if (DOM.contactList.children.length === 0) {
            DOM.contactList.innerHTML = `
                <div class="empty-state-list">
                    <div class="radar-spinner"></div>
                    <p>Waiting for devices on your network...</p>
                </div>
            `;
        }
    };

    // ==========================================
    // 4. CHAT VIEW MANAGEMENT
    // ==========================================
    const showIdleView = () => {
        DOM.idleChatView.classList.remove('hidden');
        DOM.activeChatView.classList.add('hidden');
    };

    const openChatBox = (peerInfo) => {
        DOM.idleChatView.classList.add('hidden');
        DOM.activeChatView.classList.remove('hidden');
        
        DOM.peerName.textContent = peerInfo.name;
        DOM.peerAvatar.src = peerInfo.avatar;
        DOM.messagesBoard.innerHTML = ''; // Clear previous messages
        
        // Ensure input is focused
        DOM.messageTextBox.focus();
    };

    const displayMessage = (msgData, direction = 'outgoing') => {
        const wrapper = document.createElement('div');
        wrapper.className = `msg-wrapper ${direction}`;
        
        let contentHTML = '';
        if (msgData.type === 'file') {
            contentHTML = `
                <div class="msg-bubble file-bubble">
                    <div class="file-icon">
                        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"></path><polyline points="13 2 13 9 20 9"></polyline></svg>
                    </div>
                    <div class="file-details">
                        <span class="file-name">${msgData.filename}</span>
                        <span class="file-size">${msgData.size}</span>
                    </div>
                </div>`;
        } else {
            contentHTML = `<div class="msg-bubble">${escapeHTML(msgData.text)}</div>`;
        }
        
        const timeStr = msgData.time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        wrapper.innerHTML = `${contentHTML}<span class="msg-time">${timeStr}</span>`;
        
        DOM.messagesBoard.appendChild(wrapper);
        scrollToBottom();
    };

    // ==========================================
    // 5. INPUT ACTIONS (BINDING TO MAIN.JS)
    // ==========================================
    const bindSendMessage = (callback) => {
        // Send Button Click
        DOM.sendMsgBtn.addEventListener('click', () => {
            callback(DOM.messageTextBox.value);
            clearInput();
        });

        // Enter Key Press
        DOM.messageTextBox.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                callback(DOM.messageTextBox.value);
                clearInput();
            }
        });
    };

    const bindSendFile = (callback) => {
        DOM.fileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                callback(e.target.files[0]);
                DOM.fileInput.value = ''; // Reset input
            }
        });
    };

    // ==========================================
    // 6. PROGRESS & TOAST NOTIFICATIONS
    // ==========================================
    const showTransferProgress = (filename, isUpload = true) => {
        DOM.transferProgressArea.classList.remove('hidden');
        DOM.progressFilename.textContent = `${isUpload ? 'Sending' : 'Receiving'} ${filename}...`;
        DOM.progressPercent.textContent = '0%';
        DOM.progressBarFill.style.width = '0%';
    };

    const updateTransferProgress = ({ percent }) => {
        DOM.progressPercent.textContent = `${percent}%`;
        DOM.progressBarFill.style.width = `${percent}%`;

        if (percent >= 100) {
            setTimeout(() => {
                DOM.transferProgressArea.classList.add('hidden');
            }, 1500);
        }
    };

    const showReceiveToast = (fileMeta, senderId, callbacks) => {
        DOM.receiveToast.classList.remove('hidden');
        DOM.toastFileName.textContent = fileMeta.name;
        
        // Remove old listeners to prevent memory leaks or double triggers
        const newAcceptBtn = DOM.acceptTransferBtn.cloneNode(true);
        const newDeclineBtn = DOM.declineTransferBtn.cloneNode(true);
        DOM.acceptTransferBtn.replaceWith(newAcceptBtn);
        DOM.declineTransferBtn.replaceWith(newDeclineBtn);

        // Re-assign fresh elements
        DOM.acceptTransferBtn = newAcceptBtn;
        DOM.declineTransferBtn = newDeclineBtn;

        DOM.acceptTransferBtn.addEventListener('click', () => {
            DOM.receiveToast.classList.add('hidden');
            showTransferProgress(fileMeta.name, false);
            callbacks.onAccept();
        });

        DOM.declineTransferBtn.addEventListener('click', () => {
            DOM.receiveToast.classList.add('hidden');
            callbacks.onDecline();
        });
    };

    const showToastNotification = (text) => {
        // Simple temporary native alert or custom toast implementation
        console.log(`[Notification]: ${text}`);
    };

    // ==========================================
    // 7. UTILITIES
    // ==========================================
    const scrollToBottom = () => {
        DOM.messagesBoard.scrollTop = DOM.messagesBoard.scrollHeight;
    };

    const clearInput = () => {
        DOM.messageTextBox.value = '';
        DOM.messageTextBox.style.height = 'auto';
    };

    const escapeHTML = (str) => {
        return str.replace(/[&<>'"]/g, tag => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
        }[tag] || tag));
    };

    // Expose public methods
    return {
        init,
        updateMyStatus,
        addPeerToList,
        removePeerFromList,
        showIdleView,
        openChatBox,
        displayMessage,
        bindSendMessage,
        bindSendFile,
        showTransferProgress,
        updateTransferProgress,
        showReceiveToast,
        showToastNotification
    };
})();