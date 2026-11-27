# Update Aggregator Pipeline — Frontend UI

Production-ready dashboard interface for the **Update Aggregator Pipeline (Document 2: Frontend Architecture)** built with **Next.js**, **React**, and **Tailwind CSS**.

---

## ⚡ Core Screens Implemented

1. **Screen A: Login (`/login`)**
   - Single sign-on authentication form (`POST /api/auth/login`).
   - Token securely stored in memory; automatic `GET /api/auth/me` on load.
   - Strictly no self-signup.

2. **Screen B: Settings Panel (`/settings` — Admin Only)**
   - Category toggles & source list with status (✅ healthy, ⚠️ stale, ❌ broken, ⏸️ parked).
   - Adjustable polling interval per connector.
   - Publish Mode toggle: `Manual Approval` vs `Auto-Publish`.
   - Add Source Plug-in form with live preview check (`POST /api/sources/:id/preview`).

3. **Screen C: User Management (`/users` — Admin Only)**
   - Operator accounts table with role chips and login timestamps.
   - Create User form (`POST /api/users`).
   - Soft-delete account deactivation (`DELETE /api/users/:id`), with self-deactivation prevention.

4. **Screen D: Review Queue (`/review` — Core Screen)**
   - Candidate updates awaiting moderation.
   - Multi-channel post preview tabs:
     - `WhatsApp (Short)`
     - `Telegram (Markdown)`
     - `Community (Detailed)`
   - Inline text editing (`PUT /api/posts/:id`).
   - Keyboard shortcuts (`A` = Approve, `R` = Reject, `S` = Snooze).
   - Bulk approval (`POST /api/posts/bulk-approve`).

5. **Screen E: Manual Submission Form (`/manual-entry`)**
   - Standardized opportunity submission matching automated schema (`POST /api/manual-entries`).

6. **Screen F: Publish Log / History (`/publish-log`)**
   - Auditable dispatch log with channel chips, search, and platform filters.

7. **Screen G: Source Health Dashboard (`/health` — Admin Only)**
   - Real-time connector telemetry (latency, 24h count, parse errors).
   - Trace viewer for broken connectors.

---

## 🚀 Quickstart

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 3. Build for Production
```bash
npm run build
npm run start
```
Ready for zero-cost deployment on Vercel or Netlify free tier.

---

## 🎨 Interactive Prototype
An offline, zero-dependency HTML prototype is available at `public/prototype.html` or in your artifacts directory.
