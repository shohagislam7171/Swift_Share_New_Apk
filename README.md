# 🚀 SwiftShare - P2P Local Chat & File Share

SwiftShare is a high-performance, real-time peer-to-peer (P2P) web application. It allows users connected to the same Wi-Fi network to chat and share files directly browser-to-browser without storing the data on any central server.

![SwiftShare Preview](https://via.placeholder.com/800x400.png?text=SwiftShare+UI+Preview) ## ✨ Features
* **⚡ Blazing Fast P2P Transfers:** Direct browser-to-browser file sharing using WebRTC (PeerJS).
* **🔒 Secure & Private:** Files and messages do not pass through a central database.
* **🌐 Local Network Discovery:** Automatically finds other devices on the same Wi-Fi using Cloudflare Durable Objects.
* **🎨 Premium UI/UX:** WhatsApp-inspired glassmorphism interface with Dark/Light theme toggles.
* **📁 Large File Support:** Files are sent in 16KB chunks to prevent memory crashes during large transfers.

## 🛠️ Technology Stack
* **Frontend:** HTML, CSS, Vanilla JavaScript (ES Modules), Vite.
* **Backend (Signaling):** Cloudflare Workers, Cloudflare Durable Objects.
* **Database:** Cloudflare D1 (SQLite) for persistent user profiles.
* **P2P Engine:** PeerJS (WebRTC abstraction).

## 📂 Project Structure
\`\`\`text
SwiftShare/
├── frontend/                  # Vite Frontend Application
│   ├── index.html             # Main Application UI
│   ├── style.css              # Glassmorphism & Themes
│   └── js/                    
│       ├── main.js            # Core UI controller
│       ├── peer.js            # WebRTC & File chunking engine
│       └── ui.js              # DOM manipulations & events
├── worker/                    # Cloudflare Backend
│   ├── src/
│   │   ├── index.js           # Worker Router & CORS
│   │   └── signaling.js       # Durable Object for Local Peer Discovery
│   ├── schema.sql             # SQLite Database Schema
│   └── wrangler.toml          # Cloudflare Configuration
├── package.json               # Project scripts & dependencies
└── README.md                  # Project Documentation
\`\`\`

## 🚀 Installation & Setup

### Prerequisites
1. [Node.js](https://nodejs.org/) installed on your machine.
2. A [Cloudflare](https://dash.cloudflare.com/) account.
3. Wrangler CLI installed globally (`npm install -g wrangler`).

### 1. Clone & Install Dependencies
\`\`\`bash
git clone https://github.com/your-username/SwiftShare.git
cd SwiftShare
npm install
\`\`\`

### 2. Setup Cloudflare D1 Database
Create a new database and update the `wrangler.toml` file with your new `database_id`:
\`\`\`bash
npx wrangler d1 create swiftshare-local-db
\`\`\`
Then, apply the database schema:
\`\`\`bash
npm run db:remote
\`\`\`

### 3. Deploy the Signaling Server
Deploy the Cloudflare Worker and Durable Objects:
\`\`\`bash
npm run worker:deploy
\`\`\`
*(Make sure to update the `API_BASE_URL` in your frontend `main.js` or `peer.js` if necessary after deployment).*

### 4. Run the Frontend Locally
Start the Vite development server. It will expose your local IP so you can test it across different devices on the same Wi-Fi.
\`\`\`bash
npm run dev
\`\`\`

## 👨‍💻 Author
Developed with ❤️ by **Md Shohag Islam**