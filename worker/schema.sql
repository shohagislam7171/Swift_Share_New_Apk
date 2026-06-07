-- ==========================================================================
-- SwiftShare - D1 Database Schema
-- File: worker/schema.sql
-- Description: Initializes the SQLite database on Cloudflare D1 for storing 
-- persistent user profiles and settings across local network sessions.
-- ==========================================================================

-- Enable foreign keys to maintain relational integrity (if we add more tables later)
PRAGMA foreign_keys = ON;

-- --------------------------------------------------------------------------
-- 1. USERS TABLE
-- Stores basic profile information. Since this is a local P2P app, 
-- we don't strictly need passwords or complex auth, but we need a consistent ID.
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS Users (
    id TEXT PRIMARY KEY,                           -- Unique Peer ID (e.g., SwiftShare-abcd12)
    name TEXT NOT NULL,                            -- User's Display Name (e.g., "Shohag's PC")
    profile_pic TEXT DEFAULT 'default_avatar.jpg', -- Base64 image string or URL
    theme_preference TEXT DEFAULT 'dark',          -- User's saved theme (dark/light)
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP, -- When the profile was first created
    last_seen DATETIME DEFAULT CURRENT_TIMESTAMP   -- Last time the user connected to the signaling server
);

-- Index to quickly find a user's profile by their Peer ID
CREATE INDEX IF NOT EXISTS idx_users_id ON Users(id);

-- --------------------------------------------------------------------------
-- 2. OFFLINE_MESSAGES TABLE (Optional/Future Feature)
-- If we want to allow users to send a message even if the target is offline,
-- the signaling server can temporarily store it here until they reconnect.
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS Offline_Messages (
    id TEXT PRIMARY KEY,
    sender_id TEXT NOT NULL,
    receiver_id TEXT NOT NULL,
    message_content TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (sender_id) REFERENCES Users(id) ON DELETE CASCADE,
    FOREIGN KEY (receiver_id) REFERENCES Users(id) ON DELETE CASCADE
);

-- Index to quickly load pending messages for a specific receiver
CREATE INDEX IF NOT EXISTS idx_offline_messages_receiver ON Offline_Messages(receiver_id);