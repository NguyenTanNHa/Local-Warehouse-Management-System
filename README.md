# Local WMS 📦

[![Vite](https://img.shields.io/badge/Vite-5.3.1-646CFF?logo=vite)](https://vitejs.dev/)
[![React](https://img.shields.io/badge/React-18.3.1-61DAFB?logo=react)](https://react.dev/)
[![Electron](https://img.shields.io/badge/Electron-31.0.2-47848F?logo=electron)](https://www.electronjs.org/)
[![Prisma](https://img.shields.io/badge/Prisma-5.18.0-2D3748?logo=prisma)](https://www.prisma.io/)
[![SQLite](https://img.shields.io/badge/SQLite-3-003B57?logo=sqlite)](https://www.sqlite.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5.2-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-MIT-green)](LICENSE)

An enterprise-grade, privacy-first Standalone Warehouse Management System (WMS) built as a hybrid desktop client. Optimized for local deployments that require 100% offline uptime, lot-based inventory tracking, real-time threshold notifications, dynamic barcode labeling, and low-latency operation.

---

## 🌟 Introduction

Modern logistics environments require fast, resilient, and network-independent software. **Local WMS** is designed for physical warehouses, dark stores, and retail depots where internet dropouts are unacceptable. By running natively on desktop hardware and coupling a local **SQLite** database with **Prisma ORM**, the system guarantees sub-millisecond query responses and absolute data sovereignty—no inventory statistics, customer logs, or supplier details ever leave your local machine.

---

## 🚀 Key Features

*   **🔒 Secure Role-Based Access Control**: Clean role partitioning (`Admin`, `Warehouse Manager`, `Staff`). Admin-restricted configuration panels. Local hashing of user credentials using SHA-256.
*   **📈 Dashboard & Expiry Alerts (FIFO)**: Real-time status visualizations of incoming and outgoing transaction counts. Prominent expiry widgets flagging batches nearing critical margins (30, 60, or 90 days), supporting First-In-First-Out processing.
*   **📦 Lot-Based Inventory Tracking**: Maintain exact oversight of item batches (Lot Numbers) mapped across multiple storage warehouses.
*   **📑 Full Document Ledger**: Handle receipts (Inbound), issues (Outbound), stock takes (Kiểm kê), and internal warehouse transfers (Điều chuyển). Every action operates inside transactional database logs to secure count integrity.
*   **📋 Auto-Reorder Suggestions**: Automatic scanners scanning products currently below their threshold levels (`minStock`) and generating automated pre-filled acquisition receipt sheets to restore safe stock limits (`maxStock`).
*   **🏷️ Barcode Printing Suite**: Direct Code-128 generator rendering SKU barcodes onto print-preview template layout configurations. Media-query optimized pages print flawless adhesive sheets for thermal roll label printers.
*   **💾 One-Click Hot Database Backup**: Hot-backup system database to external backup storage disks using native Electron Save/Open OS dialog channels. Zero database corruption, powered by programmatic Prisma disconnection prior to disk writes.

---

## 🏗️ System Architecture

Local WMS runs on a dual-process architecture separating system concerns from UI responsiveness.

```mermaid
graph TD
    subgraph "Renderer Process (Chromium View Engine)"
        A[React UI Pages] -->|Zustand Stores / Tailwind CSS| B[State Management Engine]
        B -->|IPC API Invocation| C(window.api Bridge)
    end

    subgraph "Main Process (Node.js Sandbox)"
        C -->|Secure IPC Handlers| D[Main Electron Engine]
        D -->|System File I/O| E[OS Save/Open Native Dialogs]
        D -->|Query Operations| F[Prisma Client ORM]
        F -->|Database Write/Read| G[(Local SQLite Database)]
    end
```

### Inbound Stock Transaction Flow
The diagram below illustrates the sequence of actions occurring during a Prisma transaction when a stock keeper posts a completed Goods Receipt:

```mermaid
sequenceDiagram
    participant User as Store Keeper
    participant UI as React UI (Renderer)
    participant IPC as Preload Bridge
    participant Main as Main Process (Prisma)
    participant DB as SQLite Database

    User->>UI: Complete Goods Receipt (COMPLETED)
    UI->>IPC: window.api.createReceipt(payload)
    IPC->>Main: ipcMain.handle('receipts-create')
    Main->>DB: Open Prisma Transaction
    Main->>DB: Write GoodsReceipt & Items
    Main->>DB: Check/Increment StockBalance (Warehouse & Lot)
    Main->>DB: Log StockTransaction (Type: IN, Ref: RECEIPT)
    Main->>DB: Commit Transaction
    DB-->>Main: Transaction Success
    Main-->>UI: Return Created Receipt Details
    UI->>User: Display Success Toast & Render PDF Print layout
```

---

## 📦 Folder Structure

The project code is structured as follows:

```text
.
├── prisma/                         # Database schema definition and migration
│   ├── dev.db                      # SQLite database file (Local environment)
│   ├── schema.prisma               # Prisma data models definition
│   └── seed.js                     # Seed script populating default users, roles, and materials
├── src/
│   ├── main/                       # Electron Main Process
│   │   └── index.ts                # Application lifecycle, Prisma client boot, and IPC handlers
│   ├── preload/                    # Electron Preload Scripts
│   │   └── index.ts                # Context Isolation channel definition (window.api)
│   └── renderer/                   # Electron Renderer Process (React client app)
│       └── src/
│           ├── layouts/            # Master layout wrapper and custom @media print setups
│           ├── lib/                # Shared Zustand stores, CSV utilities, and helper functions
│           ├── pages/              # WMS Pages (Dashboard, Products, Partners, Users, etc.)
│           ├── App.tsx             # Client routes configurations
│           ├── env.d.ts            # Window interface type definitions
│           └── index.css           # Styling directives containing custom print definitions
```

---

## 🛠️ Installation

### Prerequisites
*   [Node.js](https://nodejs.org/) (Version v18.0.0 or higher)
*   [npm](https://www.npmjs.com/) (Version v9.0.0 or higher)

### Setup Steps
1.  **Clone the Repository**:
    ```bash
    git clone https://github.com/your-organization/local-wms.git
    cd local-wms
    ```

2.  **Install Node Dependencies**:
    ```bash
    npm install
    ```

3.  **Generate Prisma Client**:
    ```bash
    npm run prisma:generate
    ```

4.  **Run Database Migrations**:
    This generates the SQLite structure from the Prisma schemas file.
    ```bash
    npm run prisma:migrate
    ```

---

## ⚡ Running the Project

### Running in Development Mode
To launch the Hot Reload developer environment with Electron client windows, run:
```bash
npm run dev
```

### Typechecking Verification
Ensure typescript schemas align across both backend and UI layers:
```bash
npm run typecheck
```

### Bundling Production Executables
Compile and package the desktop binary for Windows distributions:
```bash
npm run build:win
```
The packaged installers will be saved in the `dist/` directory.

---

## ⚙️ Environment Configuration

Because the application is structured to run locally on desktop setups, environment vars configure local database target paths.

*   **Development Path**: The database file is located directly within the project path at `prisma/dev.db` for easy schema changes.
*   **Production App Path**: On compiled client runs, the application dynamically updates Prisma's connection URL to target the host OS user settings directory:
    *   **Windows**: `%APPDATA%/local-warehouse-management-system/database.db`
    *   **macOS**: `~/Library/Application Support/local-warehouse-management-system/database.db`
    *   **Linux**: `~/.config/local-warehouse-management-system/database.db`

*Note: Upon initial installation launch, the application checks if a database is present in the OS data directory. If missing, it clones the database templates from the build package.*

---

## 🌐 Web App (Vercel / GitHub Pages) & Android APK Deployments

Thanks to the **HTML5 LocalStorage Fallback Database Engine**, you can build and host the application as a standalone web app or wrap it inside an Android APK:

### 1. Deploying to Vercel
You can host a live web version of **WareGo** on Vercel. Since the Electron main process is not active in standard browsers, the app will seamlessly run in "Web Simulator" mode, storing all inventory tables in `localStorage` seeded with default accounts.
*   **Vercel Build Command**: `npm run build`
*   **Vercel Output Directory**: `out/renderer` (Vite compiles static assets here)
*   **Framework Preset**: Other / Vite

### 2. Deploying to GitHub Pages
Configure your GitHub Actions workflow to build Vite assets and deploy the static contents of the `out/renderer` directory directly to GitHub Pages.

### 3. Building an Android APK (using Capacitor)
To build an Android package file (`.apk`) that runs on smartphones/tablets:
1.  Initialize Capacitor in the project root:
    ```bash
    npm install @capacitor/core @capacitor/cli
    npx cap init WareGo com.warego.app --web-dir=out/renderer
    ```
2.  Add Android platform:
    ```bash
    npm install @capacitor/android
    npx cap add android
    ```
3.  Build client assets and sync to android folder:
    ```bash
    npm run build
    npx cap sync
    ```
4.  Open Android Studio to compile the signed debug/release APK:
    ```bash
    npx cap open android
    ```

---

## 🤝 Contribution Guidelines

We welcome contributions to Local WMS. To submit patches:

1.  **Create a Feature Branch**:
    ```bash
    git checkout -b feature/your-awesome-feature
    ```
2.  **Maintain Standards**:
    *   Run `npm run lint` to confirm standard ESLint formatting guidelines.
    *   Run `npm run typecheck` to verify no typescript validation bugs exist.
3.  **Submit Pull Requests**: Explain the reasoning behind your modifications and outline the verification steps taken.

---

## 🗺️ Roadmap

- [x] Lot-level and Multiple Warehouse location tracking.
- [x] Native Print Templates for invoices, transfer requests, and stock count logs.
- [x] Native Code-128 Adhesive Barcode sheets rendering and preview modal.
- [x] Auto-acquisition suggestions for stock points below safety stock minimums (`minStock`).
- [x] Dynamic batch expiry date notification widgets on the primary dashboard.
- [x] SQLite database local hot backups and restores via native OS Save/Open dialogs.
- [ ] Integration support for physical handheld RFID receivers and barcode scanners.
- [ ] Lightweight synchronization module for syncing inventory states with centralized cloud databases.

---

## 📄 License

Distributed under the MIT License. See [LICENSE](LICENSE) for more details.
